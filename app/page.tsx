// src/app/page.tsx
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { connection } from 'next/server';
import Footer from '@/components/Footer';
import AlbumPicks from '@/components/AlbumPicks';
import Navbar from '@/components/Navbar';
import PortfolioPhotos from '@/components/PortfolioPhotos';
import Reviews from '@/components/Reviews';
import { siteTexts } from '@/lib/load-site-texts';
import { photoLinks, type PhotoLinks } from '@/lib/photo-links';
import { supabase } from '@/lib/supabase';

export async function generateMetadata(): Promise<Metadata> {
    const texts = await siteTexts();
    return {
        title: { absolute: texts.home_tab },
        description: texts.home_description,
        alternates: { canonical: '/' },
    };
}

// Omslagfoto per album-id. Lukt dit niet, dan toont de homepagina gewoon de tegels zonder foto.
async function albumCovers(): Promise<Map<string, PhotoLinks>> {
    try {
        const { data, error } = await supabase.rpc('public_album_covers');
        if (error) throw error;

        const rows: { album_id: string; id: string; image_url: string | null; storage_key: string | null }[] = data;
        const links = new Map((await photoLinks(supabase, rows)).map((link) => [link.id, link]));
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

// Drie albums per rij. Komt dat niet uit, dan staan de laatste er met twee, zodat elke rij vol is.
function albumWidth(index: number, total: number) {
    if (total === 1) return 'md:col-span-6';
    const inPairs = total % 3 === 0 ? 0 : total % 3 === 2 ? 2 : 4;
    return index >= total - inPairs ? 'md:col-span-3' : 'md:col-span-2';
}

export default async function Home() {
    // Haal de albums op bij elk bezoek, zodat wijzigingen meteen zichtbaar zijn op de live site
    await connection();

    // Haal alleen de openbare albums op uit je database
    const [{ data: publicAlbums, error }, covers, texts] = await Promise.all([
        supabase
            .from('albums')
            .select('id, title, slug, photos(count)')
            .eq('is_public', true)
            .order('created_at', { ascending: false }),
        albumCovers(),
        siteTexts(),
    ]);

    if (error) {
        console.error('Fout bij ophalen openbare albums:', error.message);
    }

    const albums = publicAlbums ?? [];

    return (
        <div className="min-h-screen bg-neutral-950 text-neutral-100 selection:bg-neutral-800">
            <Navbar />

            <main className="max-w-7xl mx-auto px-6 py-16">
                {/* Hero Sectie */}
                <section className="mb-20 text-center max-w-2xl mx-auto">
                    <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-white mb-6 whitespace-pre-line break-words">
                        {texts.home_title}
                    </h1>
                    {texts.home_intro && (
                        <p className="text-neutral-200 text-xl leading-relaxed whitespace-pre-line break-words">
                            {texts.home_intro}
                        </p>
                    )}
                    {albums.length > 0 && (
                        <a
                            href="#albums"
                            className="inline-block mt-8 bg-white text-neutral-950 font-semibold px-6 py-3 rounded hover:bg-neutral-200 transition-colors"
                        >
                            {texts.button_albums}
                        </a>
                    )}
                </section>

                {/* Portfoliofoto's uit het dashboard, los van de albums */}
                <section aria-label="Portfolio">
                    <PortfolioPhotos
                        empty={
                            albums.length === 0 && (
                                <p className="text-neutral-500 text-center py-10">
                                    Nog geen openbare albums gevonden in de databank.
                                </p>
                            )
                        }
                    />
                </section>

                {albums.length > 0 && (
                    <section id="albums" aria-labelledby="albums-title" className="mt-24 scroll-mt-24">
                        <h2 id="albums-title" className="text-3xl font-bold text-white mb-8 break-words">
                            {texts.albums_title}
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-6 gap-6">
                            {albums.map((album, index) => {
                                const cover = covers.get(album.id);
                                const count = album.photos[0]?.count ?? 0;
                                return (
                                    <Link
                                        key={album.id}
                                        href={`/albums/${album.slug}`}
                                        className={`${albumWidth(index, albums.length)} group relative aspect-[3/2] rounded-xl overflow-hidden bg-neutral-800 border-2 border-neutral-700 hover:border-white transition-colors shadow-lg block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white`}
                                    >
                                        {cover && (
                                            <Image
                                                src={cover.thumb}
                                                unoptimized={cover.resized}
                                                alt=""
                                                fill
                                                sizes="(min-width: 1280px) 620px, (min-width: 768px) 50vw, 100vw"
                                                className="object-cover group-hover:scale-105 transition-transform duration-300"
                                            />
                                        )}
                                        {/* Dit verloop houdt de tekst leesbaar op een lichte foto: maak het niet lichter */}
                                        <div className="absolute inset-x-0 bottom-0 p-5 pt-24 bg-linear-to-t from-black via-black/75 to-transparent">
                                            <h3 className="text-2xl font-bold text-white break-words">{album.title}</h3>
                                            <p className="mt-3 flex flex-wrap items-center gap-3 text-white">
                                                <span className="bg-white text-neutral-950 font-semibold px-4 py-2 rounded group-hover:bg-neutral-200 transition-colors">
                                                    Bekijk album &rarr;
                                                </span>
                                                {count} {count === 1 ? 'foto' : "foto's"}
                                            </p>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    </section>
                )}

                <AlbumPicks title={texts.picks_title} albums={albums} />

                <Reviews title={texts.reviews_title} />
            </main>

            <Footer />
        </div>
    );
}