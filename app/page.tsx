// src/app/page.tsx
import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import AlbumPicks from '@/components/AlbumPicks';
import AlbumTiles from '@/components/AlbumTiles';
import Footer from '@/components/Footer';
import Navbar from '@/components/Navbar';
import PortfolioPhotos from '@/components/PortfolioPhotos';
import Reviews from '@/components/Reviews';
import { siteTexts } from '@/lib/load-site-texts';
import { publicAlbums } from '@/lib/public-albums';

export async function generateMetadata(): Promise<Metadata> {
    const texts = await siteTexts();
    return {
        title: { absolute: texts.home_tab },
        description: texts.home_description,
        alternates: { canonical: '/' },
    };
}

const MAX_ALBUMS = 6; // Zoveel albums staan op de homepagina. Een veelvoud van 3 geeft volle rijen.

export default async function Home() {
    // Haal de albums op bij elk bezoek, zodat wijzigingen meteen zichtbaar zijn op de live site
    await connection();

    const [allAlbums, texts] = await Promise.all([publicAlbums(), siteTexts()]);
    const albums = allAlbums ?? [];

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
                        <AlbumTiles albums={albums.slice(0, MAX_ALBUMS)} />
                        {albums.length > MAX_ALBUMS && (
                            <div className="mt-10 text-center">
                                <Link
                                    href="/albums"
                                    className="inline-block bg-white text-neutral-950 font-semibold px-6 py-3 rounded hover:bg-neutral-200 transition-colors"
                                >
                                    {texts.all_albums} ({albums.length})
                                </Link>
                            </div>
                        )}
                    </section>
                )}

                <AlbumPicks title={texts.picks_title} albums={albums} />

                <Reviews title={texts.reviews_title} />
            </main>

            <Footer />
        </div>
    );
}