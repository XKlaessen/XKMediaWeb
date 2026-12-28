'use client';

import { useEffect, useState } from 'react';

// Laadt de gegevens van een beheerpagina en voert wijzigingen uit. load moet buiten het onderdeel staan
// en geeft null als het laden mislukt.
export function useAdminData<T>(load: () => Promise<T | null>, empty: T) {
    const [data, setData] = useState(empty);
    const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState('');

    useEffect(() => {
        let active = true;
        load().then((result) => {
            if (!active) return;
            if (result) setData(result);
            setStatus(result ? 'ready' : 'failed');
        });
        return () => {
            active = false;
        };
    }, [load]);

    const refresh = async () => {
        const result = await load();
        if (result) setData(result);
        else setMessage('De gegevens konden niet opnieuw worden geladen. Vernieuw de pagina.');
    };

    // Voert een wijziging uit, toont de melding en laadt alles opnieuw. Geeft terug of het gelukt is.
    const run = async (action: () => Promise<void>, success: string) => {
        setBusy(true);
        setMessage('');
        let done = false;
        try {
            await action();
            setMessage(success);
            done = true;
        } catch (error) {
            const reason = error && typeof error === 'object' && 'message' in error ? error.message : 'onbekende fout';
            setMessage(`Niet gelukt: ${reason}`);
        }
        await refresh();
        setBusy(false);
        return done;
    };

    return { data, status, busy, message, refresh, run };
}
