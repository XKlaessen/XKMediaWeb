import Image from 'next/image';
import Link from 'next/link';
import { mosaic } from '@/lib/mosaic';
import { photoLinks } from '@/lib/photo-links';
import { supabase } from '@/lib/supabase';

const COUNT = 18; // Hoeveel foto's er staan. Meer foto's maken de pagina trager.
const LARGE = [3, 12]; // Rond deze plaatsen staat een liggende foto groot

interface Album {
    id: string;
    slug: string;
    title: string;
}

function shuffle<T>(items: T[]): T[] {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}

async function pickPhotos(albums: Album[]) {
    try {
        const query = supabase
            .from('photos')
            .select('id, album_id, image_url, storage_key, width, height, description, file_number')
            .in('album_id', albums.map((album) => album.id))
            .order('created_at', { ascending: false })
            .limit(1000);
        const [{ data, error }, { data: portfolio }] = await Promise.all([
            query,
            supabase.from('portfolio_photos').select('file_number, width, height'),
        ]);
        if (error) throw error;

        // Een foto die ook bij het portfolio staat, is hierboven al te zien. Beide zijn apart geüpload, dus
        // vergelijken we het nummer uit de bestandsnaam en de afmetingen.
        const sameFile = (row: { file_number: number | null; width: number | null; height: number | null }) =>
            `${row.file_number}-${row.width}x${row.height}`;
        const shown = new Set(portfolio?.filter((row) => row.file_number !== null).map(sameFile));
        const picked = shuffle(data.filter((row) => !shown.has(sameFile(row)))).slice(0, COUNT);
        const albumOf = new Map(picked.map((row) => [row.id, albums.find((album) => album.id === row.album_id)!]));
        const photos = (await photoLinks(supabase, picked)).map((link) => ({
            ...link,
            ratio: link.ratio ?? 1,
            album: albumOf.get(link.id)!,
            featured: false,
        }));
        for (const place of LARGE) {
            const photo = photos.slice(place, place + 5).find(({ ratio }) => ratio > 1.2);
            if (photo) photo.featured = true;
        }
        return photos;
    } catch (error) {
        const reason = error && typeof error === 'object' && 'message' in error ? error.message : 'onbekende fout';
        console.error('Fout bij ophalen willekeurige foto’s:', reason);
        return [];
    }
}

// Bij elk bezoek andere foto's uit de openbare albums. Elke foto opent het album waar ze in zit.
export default async function AlbumPicks({ title, albums }: { title: string; albums: Album[] }) {
    const photos = albums.length > 0 ? await pickPhotos(albums) : [];
    if (photos.length === 0) return null;

    // Op een telefoon twee naast elkaar, vanaf lg de indeling uit lib/mosaic.ts (--wide)
    const tile = (photo: (typeof photos)[number], wide: string) => (
        <div
            key={photo.id}
            role="listitem"
            style={{ '--flow': `${photo.ratio * 100} 1 calc(${photo.ratio} * 8rem)`, '--wide': wide } as React.CSSProperties}
            className="min-w-0 [flex:var(--flow)] lg:[flex:var(--wide)]"
        >
            <Link
                href={`/albums/${photo.album.slug}`}
                aria-label={`Bekijk album ${photo.album.title}${photo.description ? `: ${photo.description}` : ''}`}
                style={{ aspectRatio: photo.ratio }}
                className="frame frame-hover group relative block w-full rounded-xl overflow-hidden bg-neutral-900 border border-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
                <Image
                    src={photo.thumb}
                    unoptimized={photo.resized}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 40vw, 50vw"
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <span className="absolute inset-x-0 bottom-0 p-3 pt-10 bg-linear-to-t from-black/90 to-transparent text-sm font-semibold text-white opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity">
                    {photo.album.title} &rarr;
                </span>
            </Link>
        </div>
    );

    return (
        <section aria-label={title || 'Foto’s uit de albums'} className="mt-24">
            {title && <h2 className="text-3xl text-white mb-8 break-words">{title}</h2>}
            <div role="list" className="flex flex-wrap justify-center gap-4 md:gap-6 lg:[--gap:1.5rem]">
                {mosaic(photos).map((block) => {
                    const part = photos.slice(
                        block.start,
                        block.start + (block.type === 'row' ? block.ratios.length : block.count),
                    );
                    if (block.type === 'row') {
                        return (
                            <div
                                key={block.start}
                                style={{ '--width': `${block.width * 100}%` } as React.CSSProperties}
                                className="contents lg:flex lg:gap-(--gap) lg:basis-full lg:max-w-(--width)"
                            >
                                {part.map((photo) => tile(photo, `${photo.ratio * 100} 1 0%`))}
                            </div>
                        );
                    }
                    const star = tile((block.side === 'left' ? part.shift() : part.pop())!, '1 1 0%');
                    return (
                        <div key={block.start} className="contents lg:flex lg:gap-(--gap) lg:basis-full">
                            {block.side === 'left' && star}
                            <div
                                style={{ '--stack': block.stack } as React.CSSProperties}
                                className="contents lg:flex lg:flex-none lg:flex-col lg:gap-(--gap) lg:w-(--stack)"
                            >
                                {part.map((photo) => tile(photo, '0 0 auto'))}
                            </div>
                            {block.side === 'right' && star}
                        </div>
                    );
                })}
            </div>
        </section>
    );
}
