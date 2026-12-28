import Image from 'next/image';
import Link from 'next/link';
import type { PublicAlbum } from '@/lib/public-albums';

// Drie albums per rij. Komt dat niet uit, dan staan de laatste er met twee, zodat elke rij vol is.
function albumWidth(index: number, total: number) {
    if (total === 1) return 'md:col-span-6';
    const inPairs = total % 3 === 0 ? 0 : total % 3 === 2 ? 2 : 4;
    return index >= total - inPairs ? 'md:col-span-3' : 'md:col-span-2';
}

// titleTag: h3 onder een tussentitel, h2 direct onder de paginatitel
export default function AlbumTiles({
    albums,
    titleTag: Title = 'h3',
}: {
    albums: PublicAlbum[];
    titleTag?: 'h2' | 'h3';
}) {
    return (
        <div className="grid grid-cols-1 md:grid-cols-6 gap-6">
            {albums.map((album, index) => {
                const { cover, count } = album;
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
                            <Title className="text-2xl font-bold text-white break-words">{album.title}</Title>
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
    );
}
