// src/app/albums/[slug]/page.tsx
import type { Metadata } from 'next';
import { albumMetadata } from '@/lib/album-metadata';
import { clientAlbum } from '@/lib/client-album';
import { siteTexts } from '@/lib/load-site-texts';
import { photoLinks } from '@/lib/photo-links';
import { supabaseForAlbumKey } from '@/lib/supabase';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import AlbumDownload from '@/components/AlbumDownload';
import FinishFavorites from '@/components/FinishFavorites';
import Footer from '@/components/Footer';
import Navbar from '@/components/Navbar';
import NextStep from '@/components/NextStep';
import PhotoGallery from '@/components/PhotoGallery';
import RecordView from '@/components/RecordView';

interface PageProps {
    params: Promise<{ slug: string }>;
    searchParams: Promise<{ key?: string | string[] }>;
}

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
    const { slug } = await params;
    const { key } = await searchParams;
    return albumMetadata(slug, key);
}

export default async function AlbumDetailPage({ params, searchParams }: PageProps) {
    const { slug } = await params;
    const { key } = await searchParams;
    const supabase = supabaseForAlbumKey(key);

    // 1. Haal het album op uit de database op basis van de slug
    const { data: album, error: albumError } = await supabase
        .from('albums')
        .select('id, title, is_public, intro_text') // Andere kolommen mag een bezoeker niet lezen
        .eq('slug', slug)
        .single();

    if (albumError || !album) {
        return notFound();
    }

    // 2. De databaseregels geven een privéalbum alleen terug als de sleutel klopt.
    //    Zonder juiste sleutel is er dus geen album en tonen we hierboven al een 404.
    //    Een openbaar album ziet iedereen, maar alleen met de klantenlink zijn er extra functies.
    const link = await clientAlbum(supabase);
    const client = link?.id === album.id ? link : null;

    // 3. Haal alle foto's op via het album ID (aangepast van slug naar album_id)
    const { data: photoRows, error: photosError } = await supabase
        .from('photos')
        .select('*')
        .eq('album_id', album.id) // <--- Hier gebruiken we album.id i.p.v. slug
        .order('position', { ascending: true, nullsFirst: true })
        .order('created_at', { ascending: false });

    if (photosError) {
        console.error("Fout bij ophalen foto's:", photosError.message);
    }

    // Alleen wie de klantenlink heeft, kan de originele bestanden downloaden
    const photos = (await photoLinks(supabase, photoRows ?? [])).map((photo) => ({
        ...photo,
        downloadHref: client
            ? `/albums/${encodeURIComponent(slug)}/download?${new URLSearchParams({ photo: photo.id, key: String(key) })}`
            : undefined,
    }));
    const downloadHrefs = photos.flatMap(({ downloadHref }) => downloadHref ?? []);

    // 4. Favorieten horen alleen bij een klantenlink van een album waar ze aanstaan; de sleutel geeft precies die van dit album vrij
    const { data: favoriteRows, error: favoritesError } = client?.favorites_enabled
        ? await supabase.from('photo_favorites').select('photo_id')
        : { data: null, error: null };

    if (favoritesError) {
        console.error('Fout bij ophalen favorieten:', favoritesError.message);
    }

    const texts = await siteTexts();

    return (
        <div className="site min-h-screen bg-neutral-950 text-neutral-100 selection:bg-neutral-800">
            <Navbar />
            {client && <RecordView albumKey={String(key)} />}

            <main className="max-w-7xl mx-auto px-6 py-16">
                {/* Album Titel */}
                <div className="mb-12">
                    <h1 className="text-3xl md:text-5xl text-white mb-4">
                        {album.title}
                    </h1>
                    <p className="text-neutral-300 break-words">
                        {album.is_public ? texts.album_public : texts.album_private}
                    </p>
                    {[client?.welcome_text, album.is_public && album.intro_text].map(
                        (text, index) =>
                            text && (
                                <p key={index} className="mt-6 max-w-2xl text-neutral-200 leading-relaxed whitespace-pre-line break-words">
                                    {text}
                                </p>
                            ),
                    )}
                    {key !== undefined && !client && (
                        <p className="mt-6 max-w-2xl text-amber-200">
                            Downloaden werkt niet meer via deze link. Vraag me gerust een nieuwe.
                        </p>
                    )}
                    {downloadHrefs.length > 0 && <AlbumDownload name={slug} hrefs={downloadHrefs} />}
                </div>

                {/* Foto Grid */}
                {photos.length > 0 ? (
                    <>
                        {favoritesError && (
                            <p role="status" className="mb-6 text-sm text-neutral-400">
                                De favorieten konden niet worden geladen. Vernieuw de pagina.
                            </p>
                        )}
                        {favoriteRows && texts.favorites_intro && (
                            <p className="mb-6 text-neutral-300 whitespace-pre-line break-words">{texts.favorites_intro}</p>
                        )}
                        <PhotoGallery
                            title={album.title}
                            photos={photos}
                            downloadName={downloadHrefs.length > 0 ? slug : undefined}
                            favorites={
                                favoriteRows
                                    ? { albumKey: String(key), photoIds: favoriteRows.map((row) => row.photo_id) }
                                    : undefined
                            }
                        />
                        {favoriteRows && <FinishFavorites slug={slug} albumKey={String(key)} />}
                    </>
                ) : (
                    <p className="text-neutral-500 text-center py-10">
                        Dit album bevat nog geen foto&apos;s.
                    </p>
                )}

                {album.is_public && (
                    <NextStep>
                        <Link href="/albums" className="underline underline-offset-4 hover:text-neutral-300 transition-colors">
                            {texts.all_albums}
                        </Link>
                    </NextStep>
                )}
            </main>

            <Footer />
        </div>
    );
}