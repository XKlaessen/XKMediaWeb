'use client';

import { useEffect } from 'react';
import { supabaseForAlbumKey } from '@/lib/supabase';
import { supabase as browserSupabase } from '@/lib/supabase-browser';

// Onthoudt wanneer de klant het album het laatst opende. Dit gebeurt in de browser, omdat programma's
// die een linkvoorbeeld maken de pagina wel ophalen maar geen JavaScript uitvoeren.
export default function RecordView({ albumKey }: { albumKey: string }) {
    useEffect(() => {
        const record = async () => {
            const { data } = await browserSupabase.auth.getSession();
            if (data.session) return; // De beheerder bekijkt het album zelf
            await supabaseForAlbumKey(albumKey).rpc('record_album_view');
        };
        record().catch(() => {}); // De klant heeft hier niets aan, dus ook geen melding
    }, [albumKey]);

    return null;
}
