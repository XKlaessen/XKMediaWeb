'use client';

import { useState } from 'react';
import Image from 'next/image';
import { formatMoment } from '@/lib/moment';

export interface FavoriteListPhoto {
    id: string;
    thumb: string | null; // null als het bestand ontbreekt; zo'n foto ziet de klant niet
    resized: boolean;
    number: number; // Nummer in het zipbestand van het hele album
    favorite: boolean;
}

interface FavoriteListProps {
    photos: FavoriteListPhoto[]; // Alle foto's van het album, niet alleen de favorieten
    doneAt: string | null; // Wanneer de klant doorgaf klaar te zijn
    enabled: boolean; // Uit: de klant ziet geen hartjes, gemaakte keuzes blijven bewaard
    disabled?: boolean;
    onToggle: (enabled: boolean) => Promise<void>;
}

export default function FavoriteList({ photos, doneAt, enabled, disabled, onToggle }: FavoriteListProps) {
    const [message, setMessage] = useState('');

    const favorites = photos.filter((photo) => photo.favorite);
    const numbered = favorites.filter((photo) => photo.thumb);

    // Zelfde schrijfwijze als de bestandsnamen in het zipbestand (001, 002, ...)
    const highest = photos.reduce((max, photo) => Math.max(max, photo.number), 0);
    const digits = Math.max(3, String(highest).length);
    const label = (photo: FavoriteListPhoto) => String(photo.number).padStart(digits, '0');

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(numbered.map(label).join(', '));
            setMessage('Nummers gekopieerd.');
        } catch {
            setMessage('Kopiëren is niet gelukt.');
        }
    };

    return (
        <section className="bg-neutral-900 p-6 rounded-xl border border-neutral-800 space-y-6">
            <div className="flex flex-wrap justify-between items-start gap-4">
                <h2 className="text-xl font-semibold text-white">Favorieten van de klant ({favorites.length})</h2>
                {numbered.length > 0 && (
                    <button
                        type="button"
                        onClick={handleCopy}
                        className="text-xs bg-neutral-800 hover:bg-neutral-700 text-neutral-200 px-3 py-1.5 rounded transition-colors"
                    >
                        Nummers kopiëren
                    </button>
                )}
            </div>

            <label className="flex items-center gap-3 text-sm text-neutral-300">
                <input
                    type="checkbox"
                    checked={enabled}
                    disabled={disabled}
                    onChange={(e) => onToggle(e.target.checked)}
                    className="w-4 h-4"
                />
                De klant kan favorieten kiezen
            </label>

            {(doneAt || enabled) && (
                <p className="text-sm text-neutral-300">
                    {doneAt
                        ? `De klant gaf door klaar te zijn met kiezen op ${formatMoment(doneAt)}.`
                        : 'De klant gaf nog niet door klaar te zijn met kiezen.'}
                </p>
            )}

            <p role="status" className="text-sm text-neutral-400">
                {message}
            </p>

            {favorites.length > 0 ? (
                <ul className="grid grid-cols-3 md:grid-cols-6 gap-4">
                    {favorites.map((photo) => (
                        <li key={photo.id} className="space-y-2">
                            <div className="relative aspect-square rounded overflow-hidden bg-neutral-950 border border-neutral-800">
                                {photo.thumb ? (
                                    <Image
                                        src={photo.thumb}
                                        unoptimized={photo.resized}
                                        alt=""
                                        fill
                                        sizes="(min-width: 768px) 130px, 33vw"
                                        className="object-cover"
                                    />
                                ) : (
                                    <p className="p-3 text-xs text-neutral-500">Bestand niet gevonden</p>
                                )}
                            </div>
                            {photo.thumb && <p className="text-sm text-neutral-300">Foto {label(photo)}</p>}
                        </li>
                    ))}
                </ul>
            ) : (
                enabled && <p className="text-sm text-neutral-500">De klant heeft nog geen favorieten gekozen.</p>
            )}
        </section>
    );
}
