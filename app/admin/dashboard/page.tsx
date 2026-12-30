'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { formatMoment } from '@/lib/moment';
import { supabase } from '@/lib/supabase-browser';

// De rest van de site. Elke tekst en foto is op één plaats te wijzigen.
const SECTIONS = [
    { title: 'Homepagina', content: "Titel, portfoliofoto's en teksten", href: '/admin/portfolio' },
    { title: 'Over mij', content: "Tekst en foto's", href: '/admin/about' },
    { title: 'Diensten', content: 'Wat je aanbiedt', href: '/admin/services' },
    { title: 'Reviews', content: 'Reacties van klanten', href: '/admin/reviews' },
    { title: 'Overige teksten', content: 'Contact, menu, voettekst, albums en privacy', href: '/admin/texts' },
];

interface Album {
    id: string;
    title: string;
    is_public: boolean;
    expires_at: string | null;
    last_viewed_at: string | null;
    favorites_done_at: string | null;
    link_expired: boolean; // berekend bij het laden, geen kolom
    photos: { count: number }[];
}

interface Cover {
    thumb: string;
    resized: boolean;
}

const loadAlbums = async (): Promise<Album[] | null> => {
    const { data } = await supabase
        .from('albums')
        .select('*, photos(count)')
        .order('created_at', { ascending: false });
    if (!data) return null;

    // Hier en niet tijdens het renderen, want de huidige tijd verandert steeds
    const now = Date.now();
    return data.map((album) => ({
        ...album,
        link_expired: album.expires_at !== null && Date.parse(album.expires_at) <= now,
    }));
};

// Omslagfoto per album-id. Lukt dit niet, dan staan de albums er zonder foto.
const loadCovers = (): Promise<Record<string, Cover>> =>
    fetch('/admin/files?covers')
        .then((response) => (response.ok ? response.json() : null))
        .then((result) => result?.covers ?? {})
        .catch(() => ({}));

// "Mijn Bruiloft" -> "mijn-bruiloft"
const generateSlug = (text: string) =>
    text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '');

// Wat de klant met de klantenlink deed
function clientStatus(album: Album) {
    if (album.favorites_done_at) return `Klaar met kiezen op ${formatMoment(album.favorites_done_at)}`;
    if (album.last_viewed_at) return `Bekeken op ${formatMoment(album.last_viewed_at)}`;
    return 'Nog niet bekeken door de klant';
}

export default function AdminDashboard() {
    const [albums, setAlbums] = useState<Album[]>([]);
    const [covers, setCovers] = useState<Record<string, Cover>>({});
    const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
    const [title, setTitle] = useState('');
    const [isPublic, setIsPublic] = useState(false);
    const [creating, setCreating] = useState(false);
    const [message, setMessage] = useState('');
    const router = useRouter();

    useEffect(() => {
        loadAlbums().then((data) => {
            if (data) setAlbums(data);
            setStatus(data ? 'ready' : 'failed');
        });
        loadCovers().then(setCovers);
    }, []);

    // Maakt het album en opent het, zodat je er meteen foto's aan kunt toevoegen
    const handleCreateAlbum = async (e: React.FormEvent) => {
        e.preventDefault();
        setCreating(true);
        setMessage('');
        const { data, error } = await supabase
            .from('albums')
            .insert({
                title: title.trim(),
                slug: generateSlug(title),
                access_key: crypto.randomUUID(), // De sleutel in de klantenlink
                is_public: isPublic,
            })
            .select('id')
            .single();
        if (error) {
            setMessage(
                error.code === '23505'
                    ? 'Er bestaat al een album met deze titel. Kies een andere titel.'
                    : `Fout bij aanmaken: ${error.message}`,
            );
            setCreating(false);
            return;
        }
        router.push(`/admin/albums/${data.id}`);
    };

    const handleLogout = async () => {
        await supabase.auth.signOut();
        router.push('/admin/login');
    };

    return (
        <div className="min-h-screen bg-neutral-950 text-neutral-100 p-8">
            <div className="max-w-6xl mx-auto space-y-12">
                <header className="flex flex-wrap justify-between items-center gap-4 border-b border-neutral-800 pb-6">
                    <h1 className="text-3xl font-bold text-white">Albums</h1>
                    <div className="flex items-center gap-4">
                        <Link href="/admin/password" className="text-sm text-neutral-400 hover:text-white transition-colors">
                            Wachtwoord wijzigen
                        </Link>
                        <button
                            type="button"
                            onClick={handleLogout}
                            className="bg-neutral-900 hover:bg-neutral-800 text-neutral-300 px-4 py-2 rounded border border-neutral-800 text-sm transition-colors"
                        >
                            Uitloggen
                        </button>
                    </div>
                </header>

                <section aria-label="Albums" className="space-y-6">
                    <form
                        onSubmit={handleCreateAlbum}
                        className="bg-neutral-900 p-6 rounded-xl border border-neutral-800 space-y-4"
                    >
                        <label htmlFor="title" className="block text-xl font-semibold text-white">
                            Nieuw album
                        </label>
                        <div className="flex flex-wrap gap-2">
                            <input
                                id="title"
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="Titel, bijv. Feest Lente 2026"
                                className="flex-1 min-w-48 bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-white focus:outline-none focus:border-neutral-600"
                                required
                            />
                            <button
                                type="submit"
                                disabled={creating || !generateSlug(title)}
                                className="bg-white text-neutral-950 font-semibold px-4 py-2 rounded hover:bg-neutral-200 transition-colors disabled:opacity-50"
                            >
                                {creating ? 'Bezig...' : 'Album aanmaken'}
                            </button>
                        </div>
                        <label className="flex items-center gap-3 text-sm text-neutral-300">
                            <input
                                type="checkbox"
                                checked={isPublic}
                                onChange={(e) => setIsPublic(e.target.checked)}
                                className="w-4 h-4"
                            />
                            Openbaar: iedereen ziet dit album op de homepagina
                        </label>
                        <p role="status" className="text-sm text-neutral-300 empty:hidden">
                            {message}
                        </p>
                    </form>

                    {status === 'loading' && <p className="text-sm text-neutral-400">Laden...</p>}
                    {status === 'failed' && (
                        <p className="text-sm text-neutral-400">De albums konden niet worden geladen. Vernieuw de pagina.</p>
                    )}
                    {status === 'ready' && albums.length === 0 && (
                        <p className="text-sm text-neutral-500">Nog geen albums.</p>
                    )}
                    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {albums.map((album) => {
                            const cover = covers[album.id];
                            const count = album.photos[0]?.count ?? 0;
                            return (
                                <li key={album.id}>
                                    <Link
                                        href={`/admin/albums/${album.id}`}
                                        className="block h-full rounded-xl overflow-hidden bg-neutral-900 border border-neutral-800 hover:border-neutral-600 transition-colors"
                                    >
                                        <div className="relative aspect-[3/2] bg-neutral-950">
                                            {cover && (
                                                <Image
                                                    src={cover.thumb}
                                                    unoptimized={cover.resized}
                                                    alt=""
                                                    fill
                                                    sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw"
                                                    className="object-cover"
                                                />
                                            )}
                                        </div>
                                        <div className="p-4 space-y-1">
                                            <h2 className="text-lg font-semibold text-white break-words">{album.title}</h2>
                                            <p className="text-sm text-neutral-400">
                                                {album.is_public ? 'Openbaar' : 'Privé'} · {count}{' '}
                                                {count === 1 ? 'foto' : "foto's"}
                                            </p>
                                            {(!album.is_public || album.last_viewed_at) && (
                                                <p className="text-sm text-neutral-400">{clientStatus(album)}</p>
                                            )}
                                            {album.link_expired && (
                                                <p className="text-sm text-amber-300">Klantenlink verlopen</p>
                                            )}
                                        </div>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </section>

                <section aria-labelledby="site-title" className="space-y-4 border-t border-neutral-800 pt-8">
                    <h2 id="site-title" className="text-xl font-semibold text-white">
                        Rest van de site
                    </h2>
                    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {SECTIONS.map(({ title, content, href }) => (
                            <li key={href}>
                                <Link
                                    href={href}
                                    className="block h-full p-4 rounded border border-neutral-800 hover:border-neutral-600 transition-colors"
                                >
                                    <span className="block text-white">{title}</span>
                                    <span className="block text-sm text-neutral-400">{content}</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </section>
            </div>
        </div>
    );
}
