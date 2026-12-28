'use client';

import { useEffect, useRef, useState } from 'react';
import { downloadZip } from 'client-zip';

interface AlbumDownloadProps {
    name: string; // Naam van het zipbestand en de foto's erin
    hrefs: string[]; // Downloadlinks, in de volgorde van het album
}

type Status =
    | { type: 'idle' }
    | { type: 'busy'; done: number }
    | { type: 'finished'; missing: number }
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

// Het zipbestand wordt in de browser gemaakt, zodat de server geen hele albums hoeft te verwerken
export default function AlbumDownload({ name, hrefs }: AlbumDownloadProps) {
    const [status, setStatus] = useState<Status>({ type: 'idle' });
    const controller = useRef<AbortController | null>(null);

    // Stop met downloaden als de klant de pagina verlaat
    useEffect(() => () => controller.current?.abort(), []);

    const handleDownload = async () => {
        const current = new AbortController();
        controller.current = current;
        setStatus({ type: 'busy', done: 0 });

        let missing = 0;
        const digits = Math.max(3, String(hrefs.length).length);

        async function* files() {
            for (const [index, href] of hrefs.entries()) {
                const photo = await fetchPhoto(href, current.signal);
                current.signal.throwIfAborted();
                if (photo) {
                    const number = String(index + 1).padStart(digits, '0');
                    yield { name: `${name}-${number}${photo.extension}`, input: photo.blob };
                } else {
                    missing++;
                }
                setStatus({ type: 'busy', done: index + 1 });
            }
        }

        try {
            const zip = await downloadZip(files()).blob();
            current.signal.throwIfAborted();
            if (missing === hrefs.length) {
                setStatus({ type: 'error' });
                return;
            }
            saveFile(zip, `${name}.zip`);
            setStatus({ type: 'finished', missing });
        } catch (error) {
            if (current.signal.aborted) return;
            console.error('Fout bij downloaden van album:', error);
            setStatus({ type: 'error' });
        }
    };

    const handleCancel = () => {
        controller.current?.abort();
        setStatus({ type: 'idle' });
    };

    const busy = status.type === 'busy';

    return (
        <div className="mt-6 flex flex-col items-center gap-3">
            <button
                type="button"
                onClick={busy ? handleCancel : handleDownload}
                className="rounded-full bg-white px-6 py-3 text-sm font-medium text-neutral-950 hover:bg-neutral-200 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
                {busy ? 'Annuleren' : `Download hele album (${hrefs.length})`}
            </button>
            <p role="status" className="min-h-5 text-sm text-neutral-400">
                {status.type === 'busy' &&
                    `${status.done} van ${hrefs.length} opgehaald. Laat deze pagina open.`}
                {status.type === 'finished' &&
                    (status.missing === 0
                        ? 'Klaar. Het zipbestand staat bij je downloads.'
                        : `Het zipbestand is opgeslagen, maar ${status.missing} van ${hrefs.length} foto's konden niet worden opgehaald. Probeer het later opnieuw.`)}
                {status.type === 'error' &&
                    'Het downloaden is niet gelukt. Vernieuw de pagina en probeer het opnieuw.'}
            </p>
        </div>
    );
}
