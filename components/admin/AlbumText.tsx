'use client';

import { useId, useState } from 'react';

interface AlbumTextProps {
    label: string;
    text: string; // Leeg = er staat geen tekst
    disabled?: boolean;
    onSave: (text: string) => Promise<void>;
}

// Tekst onder de titel van een album
export default function AlbumText({ label, text, disabled, onSave }: AlbumTextProps) {
    const id = useId();
    const [value, setValue] = useState(text);

    // Neem een nieuwe opgeslagen tekst over in het veld
    const [previous, setPrevious] = useState(text);
    if (previous !== text) {
        setPrevious(text);
        setValue(text);
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(value.trim());
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-2">
            <label htmlFor={id} className="block text-sm text-neutral-400">
                {label}
            </label>
            <textarea
                id={id}
                rows={4}
                maxLength={2000}
                value={value}
                readOnly={disabled}
                onChange={(e) => setValue(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-white focus:outline-none focus:border-neutral-600"
            />
            <button
                type="submit"
                disabled={disabled || value.trim() === text}
                className="bg-white text-neutral-950 font-semibold px-4 py-2 rounded hover:bg-neutral-200 transition-colors disabled:opacity-50"
            >
                Tekst opslaan
            </button>
        </form>
    );
}
