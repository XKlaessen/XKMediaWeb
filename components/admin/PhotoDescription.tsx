'use client';

import { useId, useState } from 'react';
import { supabase } from '@/lib/supabase-browser';

interface PhotoDescriptionProps {
    table: 'photos' | 'portfolio_photos' | 'about_photos';
    photoId: string;
    number: number; // Nummer in de lijst, zodat elk veld een eigen naam heeft
    description: string;
}

// Beschrijving van één foto, voor zoekmachines en schermlezers. Geef het onderdeel in een lijst de foto
// als key: dan blijft getypte tekst staan als de lijst opnieuw wordt geladen.
export default function PhotoDescription({ table, photoId, number, description }: PhotoDescriptionProps) {
    const id = useId();
    const [text, setText] = useState(description);
    const [saved, setSaved] = useState(description);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');
    const blocked = saving || text.trim() === saved;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (blocked) return;
        const value = text.trim();
        setSaving(true);
        setMessage('');
        try {
            const { data, error } = await supabase
                .from(table)
                .update({ description: value })
                .eq('id', photoId)
                .select('id');
            if (error) throw error;
            if (data.length === 0) throw new Error('foto niet gevonden of geen toegang');
            setSaved(value);
            // Wie tijdens het opslaan verder typte, houdt die tekst
            setText((current) => (current === text ? value : current));
            setMessage('Beschrijving opgeslagen.');
        } catch (error) {
            const reason = error && typeof error === 'object' && 'message' in error ? error.message : 'onbekende fout';
            setMessage(`Niet gelukt: ${reason}`);
        }
        setSaving(false);
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-2 text-xs">
            <label htmlFor={id} className="block text-neutral-400">
                Beschrijving foto {number}
            </label>
            <input
                id={id}
                type="text"
                maxLength={200}
                value={text}
                onChange={(e) => {
                    setText(e.target.value);
                    setMessage('');
                }}
                className="w-full bg-neutral-950 border border-neutral-800 rounded px-2 py-1.5 text-white focus:outline-none focus:border-neutral-600"
            />
            {/* aria-disabled in plaats van disabled: zo blijft de toetsenbordfocus na het opslaan staan */}
            <button
                type="submit"
                aria-disabled={blocked}
                aria-label={`Beschrijving foto ${number} opslaan`}
                className="bg-neutral-800 hover:bg-neutral-700 text-neutral-200 px-3 py-1.5 rounded transition-colors aria-disabled:opacity-50"
            >
                Opslaan
            </button>
            <p role="status" className="text-neutral-300 break-words">
                {message}
            </p>
        </form>
    );
}
