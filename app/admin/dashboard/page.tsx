// src/app/admin/dashboard/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase-browser';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import PhotoUpload from '@/components/PhotoUpload';
import CopyLinkButton from '@/components/admin/CopyLinkButton';

// Onderdelen van de site die niet bij een album horen
const SECTIONS = [
    { title: 'Teksten van de site', href: '/admin/texts' },
    { title: 'Over mij', href: '/admin/about' },
    { title: "Portfoliofoto's en teksten", href: '/admin/portfolio' },
    { title: 'Diensten', href: '/admin/services' },
    { title: 'Reviews', href: '/admin/reviews' },
];

interface Album {
    id: string;
    title: string;
    slug: string;
    access_key: string;
    is_public: boolean;
    created_at: string;
    expires_at: string | null;
    link_expired: boolean; // berekend bij het laden, geen kolom
    photos: { count: number }[];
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

export default function AdminDashboard() {
    const [albums, setAlbums] = useState<Album[]>([]);
    const [title, setTitle] = useState('');
    const [isPublic, setIsPublic] = useState(false);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const router = useRouter();

    // Haal bestaande albums op wanneer het dashboard laadt
    useEffect(() => {
        loadAlbums().then((data) => data && setAlbums(data));
    }, []);

    const refreshAlbums = async () => {
        const data = await loadAlbums();
        if (data) setAlbums(data);
    };

    // Hulpfunctie om een nette slug te genereren van de titel (bijv. "Mijn Bruiloft" -> "mijn-bruiloft")
    const generateSlug = (text: string) => {
        return text
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)+/g, '');
    };

    // Functie om een nieuw album aan te maken
    const handleCreateAlbum = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setMessage('');

        const slug = generateSlug(title);
        // Genereer automatisch een unieke UUID als access_key voor de klant
        const access_key = crypto.randomUUID();

        const { error } = await supabase.from('albums').insert([
            {
                title,
                slug,
                access_key,
                is_public: isPublic,
            },
        ]);

        setLoading(false);

        if (error) {
            setMessage(`Fout bij aanmaken: ${error.message}`);
        } else {
            setMessage('Album succesvol aangemaakt!');
            setTitle('');
            setIsPublic(false);
            await refreshAlbums();
        }
    };

    // Uitloggen functie
    const handleLogout = async () => {
        await supabase.auth.signOut();
        router.push('/admin/login');
    };

    return (
        <div className="min-h-screen bg-neutral-950 text-neutral-100 p-8">
            <div className="max-w-4xl mx-auto">
                {/* Header */}
                <div className="flex justify-between items-center mb-10 border-b border-neutral-800 pb-6">
                    <h1 className="text-3xl font-bold text-white">Admin Dashboard</h1>
                    <div className="flex items-center gap-4">
                        <Link href="/admin/password" className="text-sm text-neutral-400 hover:text-white transition-colors">
                            Wachtwoord wijzigen
                        </Link>
                        <button
                            onClick={handleLogout}
                            className="bg-neutral-900 hover:bg-neutral-800 text-neutral-300 px-4 py-2 rounded border border-neutral-800 text-sm transition-colors"
                        >
                            Uitloggen
                        </button>
                    </div>
                </div>

                {message && (
                    <div className="mb-6 p-4 rounded bg-neutral-900 border border-neutral-800 text-sm">
                        {message}
                    </div>
                )}

                {/* Formulier om een album toe te voegen */}
                <div className="bg-neutral-900 p-6 rounded-xl border border-neutral-800 mb-12">
                    <h2 className="text-xl font-semibold mb-4 text-white">Nieuw Album Aanmaken</h2>
                    <form onSubmit={handleCreateAlbum} className="space-y-4">
                        <div>
                            <label className="block text-sm text-neutral-400 mb-2">Album Titel</label>
                            <input
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="Bijv. Feest Lente 2026 of Openbaar Portfolio"
                                className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-white focus:outline-none focus:border-neutral-600"
                                required
                            />
                        </div>

                        <div className="flex items-center gap-3">
                            <input
                                type="checkbox"
                                id="isPublic"
                                checked={isPublic}
                                onChange={(e) => setIsPublic(e.target.checked)}
                                className="w-4 h-4 bg-neutral-950 border-neutral-800 rounded text-white focus:ring-0"
                            />
                            <label htmlFor="isPublic" className="text-sm text-neutral-300">
                                Maak dit een <strong>openbaar</strong> album (zichtbaar op de homepagina)
                            </label>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="bg-white text-neutral-950 font-semibold px-4 py-2 rounded hover:bg-neutral-200 transition-colors disabled:opacity-50"
                        >
                            {loading ? 'Bezig...' : 'Album Aanmaken'}
                        </button>
                    </form>
                </div>

                {SECTIONS.map(({ title, href }) => (
                    <div
                        key={href}
                        className="bg-neutral-900 p-6 rounded-xl border border-neutral-800 mb-12 flex flex-wrap justify-between items-center gap-4"
                    >
                        <h2 className="text-xl font-semibold text-white">{title}</h2>
                        <Link
                            href={href}
                            aria-label={`${title} beheren`}
                            className="text-xs bg-neutral-800 hover:bg-neutral-700 text-neutral-200 px-3 py-1.5 rounded transition-colors"
                        >
                            Beheren
                        </Link>
                    </div>
                ))}

                {/* Overzicht van bestaande albums */}
                <div className="bg-neutral-900 p-6 rounded-xl border border-neutral-800">
                    <h2 className="text-xl font-semibold mb-4 text-white">Bestaande Albums</h2>
                    {albums.length > 0 ? (
                        <div className="space-y-4">
                            {albums.map((album) => (
                                <div
                                    key={album.id}
                                    className="p-4 bg-neutral-950 rounded border border-neutral-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
                                >
                                    <div>
                                        <h3 className="font-semibold text-white text-lg">{album.title}</h3>
                                        <p className="text-xs text-neutral-400 font-mono mt-1">
                                            Slug: {album.slug} | Type: {album.is_public ? 'Openbaar' : 'Privé'} | Foto&apos;s: {album.photos[0]?.count ?? 0}
                                        </p>
                                        {!album.is_public && (
                                            <p className="text-xs text-neutral-500 font-mono mt-1 break-all">
                                                Klant URL-sleutel: {album.access_key}
                                            </p>
                                        )}
                                        {!album.is_public && album.link_expired && (
                                            <p className="text-xs text-amber-300 mt-1">Klantenlink verlopen</p>
                                        )}
                                    </div>
                                    <div className="flex flex-wrap items-start gap-2 shrink-0">
                                        <PhotoUpload albumId={album.id} onUploaded={refreshAlbums} />
                                        <Link
                                            href={`/admin/albums/${album.id}`}
                                            className="text-xs bg-neutral-800 hover:bg-neutral-700 text-neutral-200 px-3 py-1.5 rounded transition-colors"
                                        >
                                            Beheren
                                        </Link>
                                        <a
                                            href={`/albums/${album.slug}${album.is_public ? '' : `?key=${album.access_key}`}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-xs bg-neutral-800 hover:bg-neutral-700 text-neutral-200 px-3 py-1.5 rounded transition-colors"
                                        >
                                            Bekijk album
                                        </a>
                                        {!album.is_public && (
                                            <CopyLinkButton slug={album.slug} accessKey={album.access_key} />
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-neutral-500 text-sm">Nog geen albums gevonden.</p>
                    )}
                </div>
            </div>
        </div>
    );
}