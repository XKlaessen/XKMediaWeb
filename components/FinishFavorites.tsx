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
        <div className="mt-12 space-y-3 text-neutral-300">
            <button
                type="button"
                disabled={sending}
                onClick={handleFinish}
                className="btn px-6 py-3 text-sm disabled:opacity-50"
            >
                Ik ben klaar met kiezen
            </button>
            <p role="status">{message}</p>
        </div>
    );
}
