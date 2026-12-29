import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import AlbumTiles from '@/components/AlbumTiles';
import Footer from '@/components/Footer';
import Navbar from '@/components/Navbar';
import { siteTexts } from '@/lib/load-site-texts';
import { publicAlbums } from '@/lib/public-albums';

export async function generateMetadata(): Promise<Metadata> {
    const texts = await siteTexts();
    return {
        title: texts.all_albums,
        description: `Alle albums van XKMedia. ${texts.home_description}`,
        alternates: { canonical: '/albums' },
    };
}

// Alle openbare albums. De homepagina toont alleen de nieuwste.
export default async function AlbumsPage() {
    // Haal de albums op bij elk bezoek, zodat wijzigingen meteen zichtbaar zijn
    await connection();
    const [albums, texts] = await Promise.all([publicAlbums(), siteTexts()]);
    if (albums?.length === 0) redirect('/');

    return (
        <div className="site min-h-screen bg-neutral-950 text-neutral-100 selection:bg-neutral-800">
            <Navbar />

            <main className="max-w-7xl mx-auto px-6 py-16">
                <h1 className="section-title text-3xl md:text-4xl text-white mb-10 break-words">{texts.all_albums}</h1>
                {albums ? (
                    <AlbumTiles albums={albums} titleTag="h2" />
                ) : (
                    <p className="text-neutral-200">De albums konden niet worden geladen. Probeer het later opnieuw.</p>
                )}
            </main>

            <Footer />
        </div>
    );
}
