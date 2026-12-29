import Image from 'next/image';
import type { PhotoLinks } from '@/lib/photo-links';

interface OpeningProps {
    photo?: PhotoLinks; // Zonder foto staat de titel gewoon op de achtergrond
    title: string;
    intro: string;
    button?: string; // Naar de albums; ontbreekt als die er niet zijn
}

// De opening van de homepagina: één foto over de volle breedte, met de titel erop en de hoekjes uit het logo
export default function Opening({ photo, title, intro, button }: OpeningProps) {
    return (
        <section
            className={`opening frame relative flex items-end overflow-hidden ${photo ? 'min-h-[80svh] lg:min-h-[min(86svh,56rem)]' : ''}`}
        >
            {photo && (
                <>
                    <Image
                        src={photo.src}
                        unoptimized={photo.resized}
                        alt={photo.description ?? ''}
                        fill
                        preload
                        sizes="100vw"
                        className="object-cover"
                    />
                    <div aria-hidden="true" className="opening-shade absolute inset-0" />
                </>
            )}
            <div className="relative w-full max-w-7xl mx-auto px-12 min-[1400px]:px-6 pt-24 pb-16 md:pb-20">
                <h1 className="max-w-4xl text-4xl md:text-6xl lg:text-7xl text-white whitespace-pre-line break-words">
                    {title}
                </h1>
                {intro && (
                    <p className="mt-6 max-w-xl text-lg md:text-xl text-neutral-100 leading-relaxed whitespace-pre-line break-words">
                        {intro}
                    </p>
                )}
                {button && (
                    <a href="#albums" className="btn mt-8 px-6 py-3">
                        {button}
                    </a>
                )}
            </div>
        </section>
    );
}
