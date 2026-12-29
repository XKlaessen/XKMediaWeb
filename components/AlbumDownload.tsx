'use client';

import { useZipDownload } from '@/lib/use-zip-download';

interface AlbumDownloadProps {
    name: string; // Naam van het zipbestand en de foto's erin
    hrefs: string[]; // Downloadlinks, in de volgorde van het album
}

export default function AlbumDownload({ name, hrefs }: AlbumDownloadProps) {
    const { busy, message, start, reset } = useZipDownload();

    return (
        <div className="mt-6 flex flex-col items-start gap-3">
            <button
                type="button"
                onClick={() => (busy ? reset() : start(name, hrefs.map((href, index) => ({ href, number: index + 1 }))))}
                className="btn px-6 py-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
                {busy ? 'Annuleren' : `Download hele album (${hrefs.length})`}
            </button>
            <p role="status" className="min-h-5 text-sm text-neutral-400">
                {message}
            </p>
        </div>
    );
}
