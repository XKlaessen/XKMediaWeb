'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';

export interface GalleryPhoto {
    id: string;
    src: string;
    thumb: string;
    resized: boolean;
    downloadHref?: string; // Alleen bij privéalbums
}

interface PhotoGalleryProps {
    title: string;
    photos: GalleryPhoto[];
}

const SWIPE_DISTANCE = 50;

const controlClass =
    'rounded-full bg-neutral-900/80 border border-neutral-700 text-white hover:bg-neutral-800 transition-colors';

export default function PhotoGallery({ title, photos }: PhotoGalleryProps) {
    const [current, setCurrent] = useState<number | null>(null);
    const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
    const dialog = useRef<HTMLDialogElement>(null);
    const touchStart = useRef<{ x: number; y: number } | null>(null);
    const isOpen = current !== null;
    const photo = isOpen ? photos[current] : null;

    // Een echte <dialog> houdt de toetsenbordfocus binnen het venster en sluit met Escape
    useEffect(() => {
        if (!isOpen) return;
        if (!dialog.current?.open) dialog.current?.showModal();
        const overflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = overflow;
        };
    }, [isOpen]);

    const show = (index: number) => {
        setState('loading');
        setCurrent(index);
    };

    const step = (amount: number) => {
        if (current === null || photos.length < 2) return;
        show((current + amount + photos.length) % photos.length);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'ArrowLeft') step(-1);
        if (e.key === 'ArrowRight') step(1);
    };

    const handleTouchStart = (e: React.TouchEvent) => {
        // Met twee vingers zoomt de bezoeker in; dat is geen veegbeweging
        touchStart.current =
            e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
    };

    const handleTouchEnd = (e: React.TouchEvent) => {
        const start = touchStart.current;
        touchStart.current = null;
        if (!start) return;
        const dx = e.changedTouches[0].clientX - start.x;
        const dy = e.changedTouches[0].clientY - start.y;
        if (Math.abs(dx) > SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy)) step(dx > 0 ? -1 : 1);
    };

    return (
        <>
            <ul className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {photos.map((item, index) => (
                    <li key={item.id}>
                        <button
                            type="button"
                            onClick={() => show(index)}
                            aria-label={`Bekijk foto ${index + 1} van ${photos.length} op volledig scherm`}
                            className="group relative block w-full aspect-square rounded-xl overflow-hidden bg-neutral-900 border border-neutral-800 shadow-lg cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                        >
                            <Image
                                src={item.thumb}
                                unoptimized={item.resized}
                                alt=""
                                fill
                                sizes="(min-width: 1280px) 400px, (min-width: 768px) 33vw, 100vw"
                                className="object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                        </button>
                    </li>
                ))}
            </ul>

            {photo && current !== null && (
                <dialog
                    ref={dialog}
                    aria-label={`${title}, foto ${current + 1} van ${photos.length}`}
                    onClose={() => setCurrent(null)}
                    onKeyDown={handleKeyDown}
                    className="fixed inset-0 m-0 w-screen h-dvh max-w-none max-h-none bg-black text-white"
                >
                    <div className="flex flex-col h-full">
                        <div className="flex items-center justify-between gap-4 p-4">
                            <p className="text-sm text-neutral-300">
                                {current + 1} / {photos.length}
                            </p>
                            <div className="flex items-center gap-2">
                                {photo.downloadHref && (
                                    <a href={photo.downloadHref} className={`${controlClass} px-4 py-2 text-sm`}>
                                        Download origineel
                                    </a>
                                )}
                                <button
                                    type="button"
                                    onClick={() => setCurrent(null)}
                                    className={`${controlClass} px-4 py-2 text-sm`}
                                >
                                    Sluiten
                                </button>
                            </div>
                        </div>

                        <div
                            className="relative flex-1 min-h-0"
                            onTouchStart={handleTouchStart}
                            onTouchEnd={handleTouchEnd}
                        >
                            {state !== 'ready' && (
                                <p role="status" className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-neutral-400">
                                    {state === 'loading'
                                        ? 'Foto laden...'
                                        : 'Deze foto kon niet worden geladen. Vernieuw de pagina en probeer het opnieuw.'}
                                </p>
                            )}
                            <Image
                                key={photo.id}
                                src={photo.src}
                                unoptimized={photo.resized}
                                alt={`${title}, foto ${current + 1}`}
                                fill
                                sizes="100vw"
                                loading="eager"
                                onLoad={() => setState('ready')}
                                onError={() => setState('error')}
                                className={`object-contain ${state === 'ready' ? '' : 'opacity-0'}`}
                            />
                            {photos.length > 1 && (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => step(-1)}
                                        aria-label="Vorige foto"
                                        className={`${controlClass} absolute left-3 top-1/2 -translate-y-1/2 w-11 h-11 text-xl`}
                                    >
                                        &#8249;
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => step(1)}
                                        aria-label="Volgende foto"
                                        className={`${controlClass} absolute right-3 top-1/2 -translate-y-1/2 w-11 h-11 text-xl`}
                                    >
                                        &#8250;
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                </dialog>
            )}
        </>
    );
}
