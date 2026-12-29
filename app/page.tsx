// src/app/page.tsx
import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import AlbumPicks from '@/components/AlbumPicks';
import AlbumTiles from '@/components/AlbumTiles';
import Footer from '@/components/Footer';
import Navbar from '@/components/Navbar';
import NextStep from '@/components/NextStep';
import Opening from '@/components/Opening';
import PortfolioPhotos from '@/components/PortfolioPhotos';
import Reviews from '@/components/Reviews';
import { loadPortfolio } from '@/lib/load-portfolio';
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

    const [allAlbums, texts, { opening }] = await Promise.all([publicAlbums(), siteTexts(), loadPortfolio()]);
    const albums = allAlbums ?? [];

    return (
        <div className="site min-h-screen bg-neutral-950 text-neutral-100 selection:bg-neutral-800">
            <Navbar />

            <main>
                <Opening
                    photo={opening}
                    title={texts.home_title}
                    intro={texts.home_intro}
                    button={albums.length > 0 ? texts.button_albums : undefined}
                />

                <div className="max-w-7xl mx-auto px-6 py-16">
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
                            <h2 id="albums-title" className="text-3xl text-white mb-8 break-words">
                                {texts.albums_title}
                            </h2>
                            <AlbumTiles albums={albums.slice(0, MAX_ALBUMS)} />
                            {albums.length > MAX_ALBUMS && (
                                <div className="mt-10 text-center">
                                    <Link
                                        href="/albums"
                                        className="btn px-6 py-3"
                                    >
                                        {texts.all_albums} ({albums.length})
                                    </Link>
                                </div>
                            )}
                        </section>
                    )}

                    <AlbumPicks title={texts.picks_title} albums={albums} />

                    <Reviews title={texts.reviews_title} />

                    <NextStep />
                </div>
            </main>

            <Footer />
        </div>
    );
}