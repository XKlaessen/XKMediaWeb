'use client';

import { useState } from 'react';
import { favoritesSaved } from '@/lib/favorite-saves';

const FAILED = 'Doorgeven is niet gelukt. Vernieuw de pagina en probeer het opnieuw.';

// Laat de klant doorgeven dat de keuze van favorieten klaar is
export default function FinishFavorites({ slug, albumKey }: { slug: string; albumKey: string }) {
    const [sending, setSending] = useState(false);
    const [message, setMessage] = useState('');

    const handleFinish = async () => {
        setSending(true);
        setMessage('Bezig met doorgeven...');
        try {
            await favoritesSaved(); // De laatste klik op een hartje kan nog onderweg zijn
            const response = await fetch(`/albums/${encodeURIComponent(slug)}/finish`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ key: albumKey }),
            });
            if (response.ok) {
                const { count } = await response.json();
                setMessage(
                    `Doorgegeven: ${count} ${count === 1 ? 'favoriet' : 'favorieten'}. Je kunt je keuze nog aanpassen.`,
                );
            } else {
                setMessage(response.status === 409 ? "Kies eerst een of meer foto's met het hartje." : FAILED);
            }
        } catch {
            setMessage(FAILED);
        }
        setSending(false);
    };

    return (
        <div className="mb-6 space-y-3 text-center text-sm text-neutral-400">
            <p>Met de hartjes laat je weten welke foto&apos;s je favoriet zijn. Geef hier door wanneer je klaar bent.</p>
            <button
                type="button"
                disabled={sending}
                onClick={handleFinish}
                className="rounded-full bg-neutral-900/80 border border-neutral-700 text-white hover:bg-neutral-800 transition-colors px-4 py-2 disabled:opacity-50"
            >
                Ik ben klaar met kiezen
            </button>
            <p role="status">{message}</p>
        </div>
    );
}
