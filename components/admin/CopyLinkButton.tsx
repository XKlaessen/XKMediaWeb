'use client';

import { useEffect, useRef, useState } from 'react';

interface CopyLinkButtonProps {
    slug: string;
    accessKey: string;
    className?: string; // vervangt de standaardklassen van de knop
}

interface Result {
    copied: boolean;
    local: boolean;
    link: string;
}

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

// Kopieert de volledige link waarmee een klant een privéalbum opent
export default function CopyLinkButton({
    slug,
    accessKey,
    className = 'text-xs bg-neutral-800 hover:bg-neutral-700 text-neutral-200 px-3 py-1.5 rounded transition-colors',
}: CopyLinkButtonProps) {
    const [result, setResult] = useState<Result | null>(null);
    const fieldRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (!result) return;
        if (!result.copied) {
            // Klaar om met Ctrl+C te kopiëren; het veld blijft staan tot een volgende poging
            fieldRef.current?.focus();
            fieldRef.current?.select();
            return;
        }
        // De waarschuwing is langer en blijft daarom langer staan
        const timer = setTimeout(() => setResult(null), result.local ? 10000 : 3000);
        return () => clearTimeout(timer);
    }, [result]);

    const handleCopy = async () => {
        const { origin, hostname } = window.location;
        const link = `${origin}/albums/${encodeURIComponent(slug)}?key=${encodeURIComponent(accessKey)}`;
        const local = LOCAL_HOSTS.includes(hostname);

        setResult(null); // Zo wordt een herhaalde melding opnieuw voorgelezen
        try {
            // Bestaat niet zonder https en kan door de browser geweigerd worden
            await navigator.clipboard.writeText(link);
            setResult({ copied: true, local, link });
        } catch {
            setResult({ copied: false, local, link });
        }
    };

    return (
        <div className="text-xs">
            <button type="button" onClick={handleCopy} className={className}>
                Kopieer klantenlink
            </button>
            <div role="status" className="max-w-40">
                {result && (
                    <p className="mt-2 text-neutral-300">
                        {result.copied ? 'Klantenlink gekopieerd.' : 'Kopiëren lukte niet. Kopieer de link hieronder zelf.'}
                        {result.local && ' Let op: deze link werkt alleen op deze computer. Kopieer hem voor de klant vanaf de live website.'}
                    </p>
                )}
            </div>
            {result && !result.copied && (
                <input
                    ref={fieldRef}
                    type="text"
                    readOnly
                    value={result.link}
                    onFocus={(e) => e.target.select()}
                    aria-label="Klantenlink"
                    className="mt-2 w-40 bg-neutral-950 border border-neutral-800 rounded px-2 py-1 text-white focus:outline-none focus:border-neutral-600"
                />
            )}
        </div>
    );
}
