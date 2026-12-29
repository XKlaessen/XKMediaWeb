import { useEffect, useRef, useState } from 'react';
import { downloadZip } from 'client-zip';

export interface ZipPhoto {
    href: string; // Downloadlink
    number: number; // Plaats in het album; komt in de bestandsnaam
}

type Status =
    | { type: 'idle' }
    | { type: 'busy'; done: number; total: number }
    | { type: 'finished'; missing: number; total: number }
    | { type: 'error' };

const ATTEMPTS = 2;

// Haalt het originele bestand op. null als dat na een nieuwe poging nog niet lukt.
async function fetchPhoto(href: string, signal: AbortSignal) {
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
        try {
            const response = await fetch(href, { signal });
            if (response.ok) {
                const extension = new URL(response.url).pathname.match(/\.[a-z0-9]+$/i)?.[0].toLowerCase() ?? '';
                return { blob: await response.blob(), extension };
            }
        } catch (error) {
            if (signal.aborted) throw error;
        }
    }
    return null;
}

function saveFile(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    // Pas later opruimen: de browser moet het bestand eerst nog opslaan
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

// Downloadt foto's samen als zipbestand. Dat wordt in de browser gemaakt, zodat de server geen hele
// albums hoeft te verwerken.
export function useZipDownload() {
    const [status, setStatus] = useState<Status>({ type: 'idle' });
    const controller = useRef<AbortController | null>(null);

    // Stop met downloaden als de klant de pagina verlaat
    useEffect(() => () => controller.current?.abort(), []);

    // name: naam van het zipbestand en van de foto's erin
    const start = async (name: string, photos: ZipPhoto[]) => {
        controller.current?.abort();
        const current = new AbortController();
        controller.current = current;
        const total = photos.length;
        setStatus({ type: 'busy', done: 0, total });

        let missing = 0;
        const digits = Math.max(3, ...photos.map(({ number }) => String(number).length));

        async function* files() {
            for (const [index, { href, number }] of photos.entries()) {
                const photo = await fetchPhoto(href, current.signal);
                current.signal.throwIfAborted();
                if (photo) {
                    yield { name: `${name}-${String(number).padStart(digits, '0')}${photo.extension}`, input: photo.blob };
                } else {
                    missing++;
                }
                setStatus({ type: 'busy', done: index + 1, total });
            }
        }

        try {
            const zip = await downloadZip(files()).blob();
            current.signal.throwIfAborted();
            if (missing === total) {
                setStatus({ type: 'error' });
                return;
            }
            saveFile(zip, `${name}.zip`);
            setStatus({ type: 'finished', missing, total });
        } catch (error) {
            if (current.signal.aborted) return;
            console.error("Fout bij downloaden van foto's:", error);
            setStatus({ type: 'error' });
        }
    };

    // Stopt een lopende download en wist de melding
    const reset = () => {
        controller.current?.abort();
        setStatus({ type: 'idle' });
    };

    let message = '';
    if (status.type === 'busy') message = `${status.done} van ${status.total} opgehaald. Laat deze pagina open.`;
    if (status.type === 'finished') {
        message =
            status.missing === 0
                ? 'Klaar. Het zipbestand staat bij je downloads.'
                : `Het zipbestand is opgeslagen, maar ${status.missing} van ${status.total} foto's konden niet worden opgehaald. Probeer het later opnieuw.`;
    }
    if (status.type === 'error') message = 'Het downloaden is niet gelukt. Vernieuw de pagina en probeer het opnieuw.';

    return { busy: status.type === 'busy', message, start, reset };
}
