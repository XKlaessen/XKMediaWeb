// src/app/page.tsx
import Image from 'next/image';
import Link from 'next/link';
import { connection } from 'next/server';
import Navbar from '@/components/Navbar';
import PortfolioPhotos from '@/components/PortfolioPhotos';
import { photoLinks, type PhotoLinks } from '@/lib/photo-links';
import { supabase } from '@/lib/supabase';

// Omslagfoto per album-id. Lukt dit niet, dan toont de homepagina gewoon de tegels zonder foto.
async function albumCovers(): Promise<Map<string, PhotoLinks>> {
    try {
        const { data, error } = await supabase.rpc('public_album_covers');
        if (error) throw error;

        const rows: { album_id: string; id: string; image_url: string | null; storage_key: string | null }[] = data;
        const links = new Map((await photoLinks(supabase, rows, true)).map((link) => [link.id, link]));
        return new Map(
            rows.flatMap(({ album_id, id }) => {
                const link = links.get(id);
                return link ? [[album_id, link] as const] : [];
            }),
        );
    } catch (error) {
        const reason = error && typeof error === 'object' && 'message' in error ? error.message : 'onbekende fout';
        console.error("Fout bij ophalen omslagfoto's:", reason);
        return new Map();
    }
}

export default async function Home() {
    // Haal de albums op bij elk bezoek, zodat wijzigingen meteen zichtbaar zijn op de live site
    await connection();

    // Haal alleen de openbare albums op uit je database
    const [{ data: publicAlbums, error }, covers] = await Promise.all([
        supabase
            .from('albums')
            .select('*')
            .eq('is_public', true)
            .order('created_at', { ascending: false }),
        albumCovers(),
    ]);

    if (error) {
        console.error('Fout bij ophalen openbare albums:', error.message);
    }

    return (
        <div className="min-h-screen bg-neutral-950 text-neutral-100 selection:bg-neutral-800">
            <Navbar />

            <main className="max-w-7xl mx-auto px-6 py-16">
                {/* Hero Sectie */}
                <section className="mb-20 text-center max-w-2xl mx-auto">
                    <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-white mb-6">
                        Verhalen vastgelegd <br />in beeld.
                    </h1>
                    <p className="text-neutral-400 text-lg leading-relaxed">
                        Welkom op mijn portfolio. Een selectie van mijn beste openbare werk op het gebied van landschap, urban en portretfotografie.
                    </p>
                </section>

                {/* Overzicht van openbare albums / portfolio items */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {publicAlbums?.map((album) => {
                        const cover = covers.get(album.id);
                        return (
                            <Link
                                key={album.id}
                                href={`/albums/${album.slug}`}
                                className="group relative aspect-square rounded-xl overflow-hidden bg-neutral-900 border border-neutral-800 shadow-lg block"
                            >
                                {cover && (
                                    <Image
                                        src={cover.thumb}
                                        unoptimized={cover.resized}
                                        alt=""
                                        fill
                                        sizes="(min-width: 1280px) 400px, (min-width: 768px) 33vw, 100vw"
                                        className="object-cover"
                                    />
                                )}
                                {/* Deze laag houdt de titel leesbaar: maak ze niet lichter dan 60%, ook niet bij hover */}
                                <div className="absolute inset-0 flex items-center justify-center p-6 bg-neutral-900/80 group-hover:bg-neutral-900/60 transition-colors">
                                    <h2 className="text-xl font-semibold text-white text-center">{album.title}</h2>
                                </div>
                            </Link>
                        );
                    })}
                </div>

                {/* Portfoliofoto's uit het dashboard, los van de albums */}
                <section aria-label="Portfolio" className="mt-6 empty:hidden">
                    <PortfolioPhotos
                        empty={
                            !publicAlbums?.length && (
                                <p className="text-neutral-500 text-center py-10">
                                    Nog geen openbare albums gevonden in de databank.
                                </p>
                            )
                        }
                    />
                </section>
            </main>

            {/* Footer */}
            <footer className="border-t border-neutral-900 mt-28 py-12 text-center text-sm text-neutral-500">
                <p>&copy; {new Date().getFullYear()} XK Media. Alle rechten voorbehouden.</p>
            </footer>
        </div>
    );
}