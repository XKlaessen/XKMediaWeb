'use client';

import { useId, useState } from 'react';

interface WelcomeTextProps {
    text: string; // Leeg = de klant ziet geen welkomsttekst
    disabled?: boolean;
    onSave: (text: string) => Promise<void>;
}

// Tekst die de klant onder de titel van een privéalbum ziet
export default function WelcomeText({ text, disabled, onSave }: WelcomeTextProps) {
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
                Welkomsttekst voor de klant (mag leeg blijven)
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
