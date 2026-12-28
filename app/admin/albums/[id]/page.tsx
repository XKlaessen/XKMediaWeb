'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import CopyLinkButton from '@/components/admin/CopyLinkButton';
import CoverButton from '@/components/admin/CoverButton';
import ExpirySetting from '@/components/admin/ExpirySetting';
import FavoriteList from '@/components/admin/FavoriteList';
import PhotoDescription from '@/components/admin/PhotoDescription';
import PhotoOrder from '@/components/admin/PhotoOrder';
import WelcomeText from '@/components/admin/WelcomeText';
import ConfirmButton from '@/components/ConfirmButton';
import PhotoUpload from '@/components/PhotoUpload';
import { formatMoment } from '@/lib/moment';
import { deleteAlbum, deletePhotos, isPublicFile } from '@/lib/photos';
import { supabase } from '@/lib/supabase-browser';
import { removeStoredFiles } from '@/lib/upload';

interface Album {
    id: string;
    title: string;
    slug: string;
    access_key: string;
    is_public: boolean;
    expires_at: string | null;
    favorites_enabled: boolean;
    welcome_text: string;
    last_viewed_at: string | null; // Laatst geopend via de klantenlink
    favorites_done_at: string | null; // De klant gaf door klaar te zijn met kiezen
}

interface Photo {
    id: string;
    image_url: string | null;
    storage_key: string | null;
    thumb: string | null; // null als het bestand ontbreekt
    resized: boolean;
    is_cover: boolean;
    favorite: boolean;
    description: string;
    created_at: string;
    file_number: number | null;
}

async function loadAlbum(id: string): Promise<{ album: Album; photos: Photo[] } | null> {
    const [{ data: album }, { data: rows }, { data: favorites }, links] = await Promise.all([
        supabase
            .from('albums')
            .select('id, title, slug, access_key, is_public, expires_at, favorites_enabled, welcome_text, last_viewed_at, favorites_done_at')
            .eq('id', id)
            .maybeSingle(),
        supabase
            .from('photos')
            .select('id, image_url, storage_key, is_cover, description, created_at, file_number')
            .eq('album_id', id)
            .order('position', { ascending: true, nullsFirst: true })
            .order('created_at', { ascending: false }),
        supabase.from('photo_favorites').select('photo_id, photos!inner(album_id)').eq('photos.album_id', id),
        fetch(`/admin/files?album=${id}`)
            .then((response) => (response.ok ? response.json() : null))
            .catch(() => null),
    ]);
    if (!album || !rows || !favorites) return null;

    const byId = new Map<string, Pick<Photo, 'thumb' | 'resized'>>(
        (links?.photos ?? []).map((link: Photo) => [link.id, { thumb: link.thumb, resized: link.resized }]),
    );
    const favoriteIds = new Set(favorites.map((favorite) => favorite.photo_id));
    return {
        album,
        photos: rows.map((row) => ({
            ...row,
            ...(byId.get(row.id) ?? { thumb: null, resized: false }),
            favorite: favoriteIds.has(row.id),
        })),
    };
}

const errorText = (error: unknown) =>
    error && typeof error === 'object' && 'message' in error ? String(error.message) : 'onbekende fout';

export default function ManageAlbumPage() {
    const { id } = useParams<{ id: string }>();
    const router = useRouter();
    const [album, setAlbum] = useState<Album | null>(null);
    const [photos, setPhotos] = useState<Photo[]>([]);
    const [title, setTitle] = useState('');
    const [status, setStatus] = useState<'loading' | 'ready' | 'missing'>('loading');
    const [order, setOrder] = useState<string[] | null>(null); // Niet null als de volgorde open staat
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState('');

    useEffect(() => {
        loadAlbum(id).then((result) => {
            if (result) {
                setAlbum(result.album);
                setPhotos(result.photos);
                setTitle(result.album.title);
            }
            setStatus(result ? 'ready' : 'missing');
        });
    }, [id]);

    const refresh = async () => {
        const result = await loadAlbum(id);
        if (result) {
            setAlbum(result.album);
            setPhotos(result.photos);
        }
    };

    // Voert een actie uit en toont daarna het resultaat
    const run = async (action: () => Promise<void>, success: string) => {
        setBusy(true);
        setMessage('');
        try {
            await action();
            setMessage(success);
        } catch (error) {
            setMessage(`Niet gelukt: ${errorText(error)}`);
        }
        await refresh();
        setBusy(false);
    };

    const updateAlbum = async (changes: Partial<Album>) => {
        const { data, error } = await supabase.from('albums').update(changes).eq('id', id).select('id');
        if (error) throw error;
        if (data.length === 0) throw new Error('album niet gevonden of geen toegang');
    };

    const handleRename = (e: React.FormEvent) => {
        e.preventDefault();
        run(() => updateAlbum({ title: title.trim() }), 'Titel opgeslagen.');
    };

    // Zolang een album openbaar is, kan iedereen de sleutel opvragen. Daarom krijgt het
    // een nieuwe sleutel zodra het privé wordt. De oude verloopdatum en wat de klant met de oude link
    // deed, gelden niet voor die nieuwe link.
    const handleVisibility = () =>
        album?.is_public
            ? run(
                  () =>
                      updateAlbum({
                          is_public: false,
                          access_key: crypto.randomUUID(),
                          expires_at: null,
                          last_viewed_at: null,
                          favorites_done_at: null,
                      }),
                  'Het album is nu privé en heeft een nieuwe klantenlink.',
              )
            : run(
                  // Van een openbaar album kan iedereen alle gegevens opvragen, dus wat voor de klant was gaat weg
                  () =>
                      updateAlbum({
                          is_public: true,
                          welcome_text: '',
                          last_viewed_at: null,
                          favorites_done_at: null,
                      }),
                  'Het album is nu openbaar.',
              );

    const handleDeleteAlbum = async () => {
        setBusy(true);
        setMessage('');
        try {
            await deleteAlbum(supabase, id, removeStoredFiles);
            router.push('/admin/dashboard');
        } catch (error) {
            setMessage(`Niet gelukt: ${errorText(error)}`);
            await refresh();
            setBusy(false);
        }
    };

    if (status !== 'ready' || !album) {
        return (
            <div className="min-h-screen bg-neutral-950 text-neutral-400 p-8">
                <div className="max-w-4xl mx-auto space-y-4">
                    <p>{status === 'loading' ? 'Album laden...' : 'Dit album kon niet worden geladen.'}</p>
                    <Link href="/admin/dashboard" className="text-sm underline hover:text-white">
                        Terug naar dashboard
                    </Link>
                </div>
            </div>
        );
    }

    const exposedFiles = album.is_public ? 0 : photos.filter((photo) => isPublicFile(photo.image_url)).length;

    // Dezelfde nummers als in het album en het zipbestand; foto's zonder bestand krijgen er geen
    const numbers = new Map(photos.filter((photo) => photo.thumb).map((photo, index) => [photo.id, index + 1]));

    return (
        <div className="min-h-screen bg-neutral-950 text-neutral-100 p-8">
            <div className="max-w-4xl mx-auto space-y-8">
                <header className="border-b border-neutral-800 pb-6">
                    <Link href="/admin/dashboard" className="text-sm text-neutral-400 hover:text-white transition-colors">
                        &larr; Terug naar dashboard
                    </Link>
                    <h1 className="text-3xl font-bold text-white mt-4 break-words">{album.title}</h1>
                    <p className="text-sm text-neutral-400 mt-1">{album.is_public ? 'Openbaar album' : 'Privéalbum'}</p>
                    <div className="flex flex-wrap items-start gap-2 mt-4">
                        <a
                            href={`/albums/${album.slug}${album.is_public ? '' : `?key=${album.access_key}`}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs bg-neutral-800 hover:bg-neutral-700 text-neutral-200 px-3 py-1.5 rounded transition-colors"
                        >
                            Bekijk album
                        </a>
                        {!album.is_public && <CopyLinkButton slug={album.slug} accessKey={album.access_key} />}
                    </div>
                </header>

                {/* Vast in beeld, want de pagina wordt lang */}
                <div role="status" className="fixed inset-x-4 bottom-4 z-20 flex justify-center pointer-events-none">
                    {message && (
                        <p className="p-4 rounded bg-neutral-900 border border-neutral-700 text-sm shadow-lg">{message}</p>
                    )}
                </div>

                <section className="bg-neutral-900 p-6 rounded-xl border border-neutral-800 space-y-6">
                    <div className="flex flex-wrap justify-between items-start gap-4">
                        <h2 className="text-xl font-semibold text-white">Foto&apos;s ({photos.length})</h2>
                        <PhotoUpload
                            albumId={album.id}
                            onUploaded={refresh}
                        />
                    </div>

                    <PhotoOrder albumId={album.id} photos={photos} disabled={busy} onSaved={refresh} onOrder={setOrder} />

                    {photos.length > 0 ? (
                        // Verborgen tijdens het ordenen: dan staan de foto's hierboven. Getypte beschrijvingen blijven zo staan.
                        <ul className={order ? 'hidden' : 'grid grid-cols-2 md:grid-cols-4 gap-4'}>
                            {photos.map((photo, index) => (
                                <li key={photo.id} className="space-y-2">
                                    <div className="relative aspect-square rounded overflow-hidden bg-neutral-950 border border-neutral-800">
                                        {photo.thumb ? (
                                            <Image
                                                src={photo.thumb}
                                                unoptimized={photo.resized}
                                                alt={`Foto ${index + 1}`}
                                                fill
                                                sizes="(min-width: 768px) 200px, 50vw"
                                                className="object-cover"
                                            />
                                        ) : (
                                            <p className="p-3 text-xs text-neutral-500">Bestand niet gevonden</p>
                                        )}
                                    </div>
                                    <PhotoDescription
                                        table="photos"
                                        photoId={photo.id}
                                        number={index + 1}
                                        description={photo.description}
                                    />
                                    <div className="flex flex-wrap items-start gap-2">
                                        <CoverButton
                                            albumId={album.id}
                                            photoId={photo.id}
                                            isCover={photo.is_cover}
                                            disabled={busy}
                                            onChanged={async () => {
                                                await refresh();
                                                setMessage('Keuze voor de omslagfoto opgeslagen.');
                                            }}
                                            onError={setMessage}
                                        />
                                        <ConfirmButton
                                            label="Verwijderen"
                                            question="Deze foto definitief verwijderen?"
                                            confirmLabel="Ja, verwijderen"
                                            disabled={busy}
                                            onConfirm={() => run(() => deletePhotos(supabase, [photo], removeStoredFiles), 'Foto verwijderd.')}
                                        />
                                    </div>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-sm text-neutral-500">Dit album bevat nog geen foto&apos;s.</p>
                    )}
                </section>

                {!album.is_public && (
                    <FavoriteList
                        photos={photos.map((photo) => ({ ...photo, number: numbers.get(photo.id) ?? 0 }))}
                        doneAt={album.favorites_done_at}
                        enabled={album.favorites_enabled}
                        disabled={busy}
                        onToggle={(favorites_enabled) =>
                            run(
                                () => updateAlbum({ favorites_enabled }),
                                favorites_enabled ? 'Favorieten staan aan.' : 'Favorieten staan uit.',
                            )
                        }
                    />
                )}

                <section className="bg-neutral-900 p-6 rounded-xl border border-neutral-800 space-y-6">
                    <h2 className="text-xl font-semibold text-white">Gegevens</h2>

                    <form onSubmit={handleRename}>
                        <label htmlFor="title" className="block text-sm text-neutral-400 mb-2">
                            Titel (de link van het album blijft hetzelfde)
                        </label>
                        <div className="flex gap-2">
                            <input
                                id="title"
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                className="flex-1 min-w-0 bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-white focus:outline-none focus:border-neutral-600"
                                required
                            />
                            <button
                                type="submit"
                                disabled={busy || !title.trim() || title.trim() === album.title}
                                className="bg-white text-neutral-950 font-semibold px-4 py-2 rounded hover:bg-neutral-200 transition-colors disabled:opacity-50"
                            >
                                Opslaan
                            </button>
                        </div>
                    </form>

                    <div className="space-y-2">
                        <p className="text-sm text-neutral-300">
                            {album.is_public
                                ? 'Iedereen ziet dit album op de homepagina. Maak je het privé, dan krijgt het een nieuwe klantenlink en werkt een eerdere klantenlink niet meer.'
                                : 'Alleen wie de klantenlink heeft, ziet dit album. Maak je het openbaar, dan komt het op de homepagina.'}
                            {album.welcome_text && ' De welkomsttekst wordt dan gewist.'}
                        </p>
                        {exposedFiles > 0 && (
                            <p className="text-sm text-amber-300">
                                Let op: {exposedFiles} {exposedFiles === 1 ? 'foto staat' : "foto's staan"} in de openbare
                                opslag en {exposedFiles === 1 ? 'blijft' : 'blijven'} bereikbaar voor wie het directe adres
                                kent. Upload ze hier opnieuw en verwijder de oude om ze echt privé te maken.
                            </p>
                        )}
                        <div className="flex flex-wrap items-start gap-2">
                            <button
                                type="button"
                                disabled={busy}
                                onClick={handleVisibility}
                                className="text-xs bg-neutral-800 hover:bg-neutral-700 text-neutral-200 px-3 py-1.5 rounded transition-colors disabled:opacity-50"
                            >
                                {album.is_public ? 'Privé maken' : 'Openbaar maken'}
                            </button>
                        </div>
                        {!album.is_public && (
                            <p className="text-sm text-neutral-300">
                                {album.last_viewed_at
                                    ? `Laatst bekeken door de klant op ${formatMoment(album.last_viewed_at)}.`
                                    : 'Nog niet bekeken door de klant.'}
                            </p>
                        )}
                    </div>

                    {!album.is_public && (
                        <ExpirySetting
                            expiresAt={album.expires_at}
                            disabled={busy}
                            onSave={(expires_at) =>
                                run(
                                    () => updateAlbum({ expires_at }),
                                    expires_at ? 'Verloopdatum opgeslagen.' : 'Verloopdatum verwijderd.',
                                )
                            }
                        />
                    )}

                    {!album.is_public && (
                        <WelcomeText
                            text={album.welcome_text}
                            disabled={busy}
                            onSave={(welcome_text) =>
                                run(
                                    () => updateAlbum({ welcome_text }),
                                    welcome_text ? 'Welkomsttekst opgeslagen.' : 'Welkomsttekst verwijderd.',
                                )
                            }
                        />
                    )}
                </section>

                <section className="p-6 rounded-xl border border-red-950 space-y-4">
                    <h2 className="text-xl font-semibold text-white">Album verwijderen</h2>
                    <p className="text-sm text-neutral-400">
                        Verwijdert het album met alle foto&apos;s en bestanden. Dit kun je niet ongedaan maken.
                    </p>
                    <ConfirmButton
                        label="Album verwijderen"
                        question={`"${album.title}" en ${photos.length} ${photos.length === 1 ? 'foto' : "foto's"} definitief verwijderen?`}
                        confirmLabel="Ja, alles verwijderen"
                        disabled={busy}
                        onConfirm={handleDeleteAlbum}
                    />
                </section>
            </div>
        </div>
    );
}
