'use client';

import { useState } from 'react';
import { useZipDownload, type ZipPhoto } from '@/lib/use-zip-download';

interface SelectionBarProps {
    name: string; // Naam van het zipbestand en de foto's erin
    selected: ZipPhoto[];
    total: number; // Aantal foto's dat nu te kiezen is
    onAll: () => void;
    onNone: () => void;
    onClose: () => void;
}

const quietClass =
    'min-h-11 border border-neutral-700 px-4 hover:bg-neutral-800 transition-colors aria-disabled:opacity-50';

// Balk onderaan tijdens het selecteren, altijd in beeld
export default function SelectionBar({ name, selected, total, onAll, onNone, onClose }: SelectionBarProps) {
    const { busy, message, start, reset } = useZipDownload();
    // De melding hoort bij de keuze die is gedownload; na een andere keuze telt het aantal weer
    const choice = selected.map(({ number }) => number).join();
    const [downloaded, setDownloaded] = useState('');
    const count = selected.length;
    const all = count === total;

    const handleDownload = () => {
        if (busy) return reset();
        if (count === 0) return;
        // Voor één foto is een zipbestand onhandig
        if (count === 1) {
            reset();
            window.location.assign(selected[0].href);
        } else {
            setDownloaded(choice);
            start(name, selected);
        }
    };

    return (
        <section
            aria-label="Geselecteerde foto's"
            className="fixed inset-x-0 bottom-0 z-20 bg-neutral-900 border-t border-neutral-700 text-sm"
        >
            <div className="max-w-7xl mx-auto px-6 py-3 flex flex-wrap items-center gap-x-4 gap-y-3">
                <p role="status" className="basis-full sm:basis-0 grow text-neutral-200">
                    {((busy || choice === downloaded) && message) ||
                        (count === 0 ? "Tik op de foto's die je wilt." : `${count} geselecteerd`)}
                </p>
                {!busy && (
                    <>
                        <button type="button" onClick={onClose} className={quietClass}>
                            Sluiten
                        </button>
                        <button type="button" onClick={all ? onNone : onAll} className={quietClass}>
                            {all ? 'Niets' : 'Alles'}
                        </button>
                    </>
                )}
                <button
                    type="button"
                    aria-disabled={!busy && count === 0} // Geen disabled: zo blijft de toetsenbordfocus staan
                    onClick={handleDownload}
                    className="btn min-h-11 px-5 aria-disabled:opacity-50"
                >
                    {busy ? 'Annuleren' : `Download (${count})`}
                </button>
            </div>
        </section>
    );
}
