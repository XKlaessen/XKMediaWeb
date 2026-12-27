// src/app/albums/[slug]/page.tsx
import { withPhotoSrc } from '@/lib/photos';
import { supabaseForAlbumKey } from '@/lib/supabase';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import Navbar from '@/components/Navbar';

interface PageProps {
    params: Promise<{ slug: string }>;
    searchParams: Promise<{ key?: string | string[] }>;
}

export default async function AlbumDetailPage({ params, searchParams }: PageProps) {
    const { slug } = await params;
    const { key } = await searchParams;
    const supabase = supabaseForAlbumKey(key);

    // 1. Haal het album op uit de database op basis van de slug
    const { data: album, error: albumError } = await supabase
        .from('albums')
        .select('*')
        .eq('slug', slug)
        .single();

    if (albumError || !album) {
        return notFound();
    }

    // 2. De databaseregels geven een privéalbum alleen terug als de sleutel klopt.
    //    Zonder juiste sleutel is er dus geen album en tonen we hierboven al een 404.

    // 3. Haal alle foto's op via het album ID (aangepast van slug naar album_id)
    const { data: photoRows, error: photosError } = await supabase
        .from('photos')
        .select('*')
        .eq('album_id', album.id) // <--- Hier gebruiken we album.id i.p.v. slug
        .order('created_at', { ascending: false });

    if (photosError) {
        console.error("Fout bij ophalen foto's:", photosError.message);
    }

    const photos = await withPhotoSrc(supabase, photoRows ?? []);

    return (
        <div className="min-h-screen bg-neutral-950 text-neutral-100 selection:bg-neutral-800">
            <Navbar />

            <main className="max-w-7xl mx-auto px-6 py-16">
                {/* Album Titel */}
                <div className="mb-12 text-center">
                    <h1 className="text-3xl md:text-5xl font-bold tracking-tight text-white mb-4">
                        {album.title}
                    </h1>
                    <p className="text-neutral-400">
                        {album.is_public ? "Openbaar portfolio album" : "Exclusief klantenalbum"}
                    </p>
                </div>

                {/* Foto Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {photos.length > 0 ? (
                        photos.map((photo) => (
                            <div
                                key={photo.id}
                                className="relative aspect-square rounded-xl overflow-hidden bg-neutral-900 border border-neutral-800 shadow-lg"
                            >
                                <Image
                                    src={photo.src}
                                    alt={album.title}
                                    fill
                                    className="object-cover w-full h-full hover:scale-105 transition-transform duration-300"
                                />
                            </div>
                        ))
                    ) : (
                        <p className="text-neutral-500 col-span-3 text-center py-10">
                            Dit album bevat nog geen foto&apos;s.
                        </p>
                    )}
                </div>
            </main>

            {/* Footer */}
            <footer className="border-t border-neutral-900 mt-28 py-12 text-center text-sm text-neutral-500">
                <p>&copy; {new Date().getFullYear()} XK Media. Alle rechten voorbehouden.</p>
            </footer>
        </div>
    );
}