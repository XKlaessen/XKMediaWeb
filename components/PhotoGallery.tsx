'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import FavoriteButton from '@/components/FavoriteButton';
import { trackFavoriteSave } from '@/lib/favorite-saves';
import { supabaseForAlbumKey } from '@/lib/supabase';

export interface GalleryPhoto {
    id: string;
    src: string;
    thumb: string;
    resized: boolean;
    downloadHref?: string; // Alleen bij privéalbums
    ratio?: number; // Breedte gedeeld door hoogte; zonder ratio is de foto in het overzicht vierkant bijgesneden
    description?: string; // Voor zoekmachines en schermlezers; mag leeg zijn
}

export interface GalleryText {
    id: string;
    title: string; // Mag leeg zijn
    body: string;
    after: number; // Aantal foto's dat ervoor komt
}

interface PhotoGalleryProps {
    title: string;
    photos: GalleryPhoto[];
    favorites?: { albumKey: string; photoIds: string[] }; // Alleen bij privéalbums
    narrow?: boolean; // Voor een smalle pagina: lagere rijen, zodat er twee liggende foto's naast elkaar passen
    texts?: GalleryText[]; // Tekst tussen de foto's
}

// De foto's vullen samen rijen over de volle breedte, elk in hun eigen vorm. --row is de
// hoogte waar een rij naar streeft: groter betekent minder foto's naast elkaar. gap is de tussenruimte.
// Het lege vak achteraan voorkomt dat een onvolledige laatste rij op grote schermen wordt uitgerekt.
const rowsClass =
    'flex flex-wrap items-center gap-4 md:gap-6 [--row:11rem] sm:[--row:12rem] sm:after:content-[""] sm:after:grow-[100000]';
// Een tekst neemt de plaats in van een liggende foto; op een telefoon de volle breedte
const textClass = 'basis-full sm:basis-[max(17rem,calc(1.3*var(--row)))] grow-[130] min-w-0 py-4 sm:px-4 space-y-3';

const SWIPE_DISTANCE = 50;

const controlClass =
    'rounded-full bg-neutral-900/80 border border-neutral-700 text-white hover:bg-neutral-800 transition-colors';

// Bewaart één keuze. Geeft false als dat niet lukt.
async function saveFavorite(client: ReturnType<typeof supabaseForAlbumKey>, photoId: string, favorite: boolean) {
    if (favorite) {
        const { error } = await client.from('photo_favorites').insert({ photo_id: photoId });
        // 23505: iemand anders met dezelfde link koos deze foto al
        return !error || error.code === '23505';
    }

    const { data, error } = await client
        .from('photo_favorites')
        .delete()
        .eq('photo_id', photoId)
        .select('photo_id');
    if (error) return false;
    if (data.length > 0) return true;

    // Niets verwijderd geeft geen fout. Dat is goed als iemand anders de favoriet al weghaalde,
    // maar niet als de klantenlink intussen niet meer werkt.
    const { data: photo } = await client
        .from('photos')
        .select('id, albums!inner(id)')
        .eq('id', photoId)
        .eq('albums.is_public', false)
        .maybeSingle();
    return photo !== null;
}

export default function PhotoGallery({ title, photos: allPhotos, favorites, narrow = false, texts = [] }: PhotoGalleryProps) {
    const [favoriteIds, setFavoriteIds] = useState(() => new Set(favorites?.photoIds));
    // De foto's die favoriet waren toen het filter aanging; null = alles tonen. Wie een favoriet
    // weghaalt, houdt de foto in beeld, zodat er niets verspringt en je je kunt bedenken.
    const [filter, setFilter] = useState<Set<string> | null>(null);
    const [message, setMessage] = useState('');
    // Laatste keuze per foto waarvan het opslaan nog loopt
    const pending = useRef(new Map<string, boolean>());
    const [current, setCurrent] = useState<number | null>(null);
    const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
    const dialog = useRef<HTMLDialogElement>(null);
    const touchStart = useRef<{ x: number; y: number } | null>(null);
    // Het nummer hoort bij het hele album en blijft dus gelijk als het filter aanstaat
    const numbered = allPhotos.map((item, index) => ({ ...item, number: index + 1, ratio: item.ratio ?? 1 }));
    const photos = filter ? numbered.filter((item) => filter.has(item.id)) : numbered;
    const favoriteCount = allPhotos.filter((item) => favoriteIds.has(item.id)).length;
    const isOpen = current !== null;
    const photo = isOpen ? photos[current] : null;

    // Een echte <dialog> houdt de toetsenbordfocus binnen het venster en sluit met Escape
    useEffect(() => {
        if (!isOpen) return;
        if (!dialog.current?.open) dialog.current?.showModal();
        const overflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = overflow;
        };
    }, [isOpen]);

    const markFavorite = (id: string, favorite: boolean) =>
        setFavoriteIds((ids) => {
            const next = new Set(ids);
            if (favorite) next.add(id);
            else next.delete(id);
            return next;
        });

    // Toont de keuze meteen. Per foto loopt er één verzoek tegelijk; wie snel klikt, past alleen
    // de laatste keuze aan, zodat scherm en database altijd op hetzelfde uitkomen.
    const toggleFavorite = async ({ id, number }: { id: string; number: number }) => {
        if (!favorites) return;
        const favorite = !favoriteIds.has(id);
        setMessage('');
        markFavorite(id, favorite);

        const isSaving = pending.current.has(id);
        pending.current.set(id, favorite);
        if (isSaving) return;

        const client = supabaseForAlbumKey(favorites.albumKey);
        let saved = !favorite;
        while (pending.current.get(id) !== saved) {
            const wanted = !saved;
            if (!(await saveFavorite(client, id, wanted))) {
                if (pending.current.get(id) !== saved) {
                    markFavorite(id, saved);
                    setMessage(`De favoriet voor foto ${number} is niet opgeslagen. Probeer het opnieuw.`);
                }
                break;
            }
            saved = wanted;
        }
        pending.current.delete(id);
    };

    const show = (index: number) => {
        setState('loading');
        setCurrent(index);
    };

    const step = (amount: number) => {
        if (current === null || photos.length < 2) return;
        show((current + amount + photos.length) % photos.length);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'ArrowLeft') step(-1);
        if (e.key === 'ArrowRight') step(1);
    };

    const handleTouchStart = (e: React.TouchEvent) => {
        // Met twee vingers zoomt de bezoeker in; dat is geen veegbeweging
        touchStart.current =
            e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
    };

    const handleTouchEnd = (e: React.TouchEvent) => {
        const start = touchStart.current;
        touchStart.current = null;
        if (!start) return;
        const dx = e.changedTouches[0].clientX - start.x;
        const dy = e.changedTouches[0].clientY - start.y;
        if (Math.abs(dx) > SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy)) step(dx > 0 ? -1 : 1);
    };

    // De teksten die na dit aantal foto's komen
    const textsAfter = (count: number) =>
        texts
            .filter(({ after }) => after === count)
            .map(({ id, title: heading, body }) => (
                <li key={id} className={textClass}>
                    {heading && <h2 className="text-xl font-semibold text-white">{heading}</h2>}
                    <p className="text-neutral-400 leading-relaxed whitespace-pre-line">{body}</p>
                </li>
            ));

    return (
        <>
            {favorites && (
                <div className="mb-6 flex justify-center">
                    <button
                        type="button"
                        aria-pressed={filter !== null}
                        disabled={!filter && favoriteCount === 0}
                        onClick={() => setFilter(filter ? null : new Set(favoriteIds))}
                        className={`${controlClass} px-4 py-2 text-sm aria-pressed:bg-neutral-700 disabled:opacity-50`}
                    >
                        Alleen favorieten ({favoriteCount})
                    </button>
                </div>
            )}

            <ul className={`${rowsClass} ${narrow ? 'lg:[--row:14rem]' : 'lg:[--row:18rem]'}`}>
                {textsAfter(0)}
                {photos.map((item, index) => (
                    <Fragment key={item.id}>
                        <li
                            className="relative"
                            // Maal 100, want met een totaal onder 1 vult een staande foto alleen de rij niet
                            style={{ flex: `${item.ratio * 100} 1 calc(${item.ratio} * var(--row))` }}
                        >
                            <button
                                type="button"
                                onClick={() => show(index)}
                                // Dit label vervangt voor schermlezers de alt-tekst, dus de beschrijving hoort er ook in
                                aria-label={`Bekijk foto ${item.number} van ${allPhotos.length} op volledig scherm${item.description ? `: ${item.description}` : ''}`}
                                style={{ aspectRatio: item.ratio }}
                                className="group relative block w-full rounded-xl overflow-hidden bg-neutral-900 border border-neutral-800 shadow-lg cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                            >
                                <Image
                                    src={item.thumb}
                                    unoptimized={item.resized}
                                    alt={item.description ?? ''}
                                    fill
                                    sizes="(min-width: 1280px) 620px, (min-width: 640px) 50vw, 100vw"
                                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                            </button>
                            {favorites && (
                                <FavoriteButton
                                    number={item.number}
                                    active={favoriteIds.has(item.id)}
                                    onToggle={() => trackFavoriteSave(toggleFavorite(item))}
                                    className={`${controlClass} absolute right-3 top-3 w-11 h-11 text-xl`}
                                />
                            )}
                        </li>
                        {textsAfter(index + 1)}
                    </Fragment>
                ))}
            </ul>

            {/* Vast in beeld, want de klant kan ver naar beneden zijn gescrold */}
            {favorites && (
                <div role="status" className="fixed inset-x-4 bottom-4 z-10 flex justify-center pointer-events-none">
                    {!isOpen && message && (
                        <p className="rounded bg-neutral-900 border border-neutral-700 px-4 py-2 text-sm">{message}</p>
                    )}
                </div>
            )}

            {photo && current !== null && (
                <dialog
                    ref={dialog}
                    aria-label={`${title}, foto ${photo.number} van ${allPhotos.length}`}
                    onClose={() => setCurrent(null)}
                    onKeyDown={handleKeyDown}
                    className="fixed inset-0 m-0 w-screen h-dvh max-w-none max-h-none bg-black text-white"
                >
                    <div className="flex flex-col h-full">
                        <div className="flex items-center justify-between gap-4 p-4">
                            <p className="shrink-0 text-sm text-neutral-300">
                                {photo.number} / {allPhotos.length}
                            </p>
                            <div className="flex flex-wrap items-center justify-end gap-2">
                                {photo.downloadHref && (
                                    <a href={photo.downloadHref} className={`${controlClass} px-4 py-2 text-sm`}>
                                        Download origineel
                                    </a>
                                )}
                                {favorites && (
                                    <FavoriteButton
                                        number={photo.number}
                                        active={favoriteIds.has(photo.id)}
                                        onToggle={() => trackFavoriteSave(toggleFavorite(photo))}
                                        className={`${controlClass} px-4 py-2 text-sm`}
                                    >
                                        {' '}
                                        Favoriet
                                    </FavoriteButton>
                                )}
                                <button
                                    type="button"
                                    onClick={() => dialog.current?.close()} // Geeft de focus terug aan de foto
                                    className={`${controlClass} px-4 py-2 text-sm`}
                                >
                                    Sluiten
                                </button>
                            </div>
                        </div>

                        {/* Een melding buiten het venster is niet te zien of te horen zolang het open is */}
                        {favorites && (
                            <p role="status" className="px-4 text-center text-sm text-neutral-300">
                                {message}
                            </p>
                        )}

                        <div
                            className="relative flex-1 min-h-0"
                            onTouchStart={handleTouchStart}
                            onTouchEnd={handleTouchEnd}
                        >
                            {state !== 'ready' && (
                                <p role="status" className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-neutral-400">
                                    {state === 'loading'
                                        ? 'Foto laden...'
                                        : 'Deze foto kon niet worden geladen. Vernieuw de pagina en probeer het opnieuw.'}
                                </p>
                            )}
                            <Image
                                key={photo.id}
                                src={photo.src}
                                unoptimized={photo.resized}
                                alt={photo.description || `${title}, foto ${photo.number}`}
                                fill
                                sizes="100vw"
                                loading="eager"
                                onLoad={() => setState('ready')}
                                onError={() => setState('error')}
                                className={`object-contain ${state === 'ready' ? '' : 'opacity-0'}`}
                            />
                            {photos.length > 1 && (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => step(-1)}
                                        aria-label="Vorige foto"
                                        className={`${controlClass} absolute left-3 top-1/2 -translate-y-1/2 w-11 h-11 text-xl`}
                                    >
                                        &#8249;
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => step(1)}
                                        aria-label="Volgende foto"
                                        className={`${controlClass} absolute right-3 top-1/2 -translate-y-1/2 w-11 h-11 text-xl`}
                                    >
                                        &#8250;
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                </dialog>
            )}
        </>
    );
}
