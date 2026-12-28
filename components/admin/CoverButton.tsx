'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase-browser';

interface CoverButtonProps {
    albumId: string;
    photoId: string;
    isCover: boolean;
    disabled?: boolean;
    onChanged: () => Promise<void>;
    onError: (message: string) => void;
}

// Kiest deze foto als omslagfoto. Nog eens klikken maakt de keuze ongedaan: dan is de eerste foto de omslag.
export default function CoverButton({ albumId, photoId, isCover, disabled, onChanged, onError }: CoverButtonProps) {
    const [busy, setBusy] = useState(false);

    const handleClick = async () => {
        if (busy) return;
        setBusy(true);
        try {
            const { error } = await supabase.rpc('set_album_cover', {
                p_album_id: albumId,
                p_photo_id: isCover ? null : photoId,
            });
            if (error) onError(`Niet gelukt: ${error.message}`);
            else await onChanged();
        } finally {
            setBusy(false);
        }
    };

    // Tijdens het opslaan aria-disabled in plaats van disabled, zodat de toetsenbordfocus op de knop blijft
    return (
        <button
            type="button"
            aria-pressed={isCover}
            aria-disabled={busy}
            disabled={disabled}
            onClick={handleClick}
            className={`text-xs px-3 py-1.5 rounded transition-colors disabled:opacity-50 aria-disabled:opacity-50 ${
                isCover
                    ? 'bg-white text-neutral-950 hover:bg-neutral-200'
                    : 'bg-neutral-800 hover:bg-neutral-700 text-neutral-200'
            }`}
        >
            Omslagfoto
        </button>
    );
}
