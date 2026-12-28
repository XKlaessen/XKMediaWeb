'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import PhotoOrder from '@/components/admin/PhotoOrder';
import ConfirmButton from '@/components/ConfirmButton';
import PhotoUpload from '@/components/PhotoUpload';
import { PORTFOLIO } from '@/lib/portfolio';
import { supabase } from '@/lib/supabase-browser';
import { removeStoredFiles } from '@/lib/upload';

interface Photo {
    id: string;
    storage_key: string;
    thumb: string | null; // null als de link niet kon worden gemaakt
    resized: boolean;
}

async function loadPhotos(): Promise<Photo[] | null> {
    const [{ data: rows }, links] = await Promise.all([
        supabase
            .from('portfolio_photos')
            .select('id, storage_key')
            .order('position', { ascending: true, nullsFirst: true })
            .order('created_at', { ascending: false }),
        fetch(`/admin/files?album=${PORTFOLIO}`)
            .then((response) => (response.ok ? response.json() : null))
            .catch(() => null),
    ]);
    if (!rows) return null;

    const thumbs = new Map<string, string>((links?.photos ?? []).map((link: Photo) => [link.id, link.thumb]));
    return rows.map((row) => ({ ...row, thumb: thumbs.get(row.id) ?? null, resized: true }));
}

export default function PortfolioPage() {
    const [photos, setPhotos] = useState<Photo[]>([]);
    const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState('');

    useEffect(() => {
        let active = true;
        loadPhotos().then((result) => {
            if (!active) return;
            setPhotos(result ?? []);
            setStatus(result ? 'ready' : 'failed');
        });
        return () => {
            active = false;
        };
    }, []);

    const refresh = async () => {
        const result = await loadPhotos();
        if (result) setPhotos(result);
        else setMessage("De foto's konden niet opnieuw worden geladen. Vernieuw de pagina.");
    };

    const handleDelete = async (photo: Photo) => {
        setBusy(true);
        setMessage('');
        try {
            // Eerst de bestanden: lukt dat niet, dan blijft de foto staan en kun je het opnieuw proberen
            await removeStoredFiles([photo.storage_key]);
            const { data, error } = await supabase.from('portfolio_photos').delete().eq('id', photo.id).select('id');
            if (error) throw error;
            if (data.length === 0) throw new Error('foto niet gevonden of geen toegang');
            setMessage('Foto verwijderd.');
        } catch (error) {
            const reason = error && typeof error === 'object' && 'message' in error ? error.message : 'onbekende fout';
            setMessage(`Niet gelukt: ${reason}`);
        }
        await refresh();
        setBusy(false);
    };

    return (
        <div className="min-h-screen bg-neutral-950 text-neutral-100 p-8">
            <div className="max-w-4xl mx-auto space-y-8">
                <header className="border-b border-neutral-800 pb-6">
                    <Link href="/admin/dashboard" className="text-sm text-neutral-400 hover:text-white transition-colors">
                        &larr; Terug naar dashboard
                    </Link>
                    <h1 className="text-3xl font-bold text-white mt-4">Portfoliofoto&apos;s</h1>
                    <p className="text-sm text-neutral-400 mt-1">
                        Deze foto&apos;s staan op de homepagina, los van je albums. Wijzigingen zijn meteen zichtbaar.
                    </p>
                </header>

                <div role="status">
                    {message && (
                        <p className="p-4 rounded bg-neutral-900 border border-neutral-800 text-sm">{message}</p>
                    )}
                </div>

                {status === 'loading' && <p className="text-sm text-neutral-400">Laden...</p>}
                {status === 'failed' && (
                    <p className="text-sm text-neutral-400">De foto&apos;s konden niet worden geladen. Vernieuw de pagina.</p>
                )}
                {status === 'ready' && (
                    <section className="bg-neutral-900 p-6 rounded-xl border border-neutral-800 space-y-6">
                        <div className="flex flex-wrap justify-between items-start gap-4">
                            <h2 className="text-xl font-semibold text-white">Foto&apos;s ({photos.length})</h2>
                            <PhotoUpload albumId={PORTFOLIO} onUploaded={refresh} />
                        </div>

                        <PhotoOrder albumId={PORTFOLIO} photos={photos} disabled={busy} onSaved={refresh} />

                        {photos.length > 0 ? (
                            <ul className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                {photos.map((photo, index) => (
                                    <li key={photo.id} className="space-y-2">
                                        <div className="relative aspect-square rounded overflow-hidden bg-neutral-950 border border-neutral-800">
                                            {photo.thumb ? (
                                                <Image
                                                    src={photo.thumb}
                                                    unoptimized={photo.resized}
                                                    alt={`Foto ${index + 1}`}
                                                    fill
                                                    sizes="(min-width: 768px) 200px, 50vw"
                                                    className="object-cover"
                                                />
                                            ) : (
                                                <p className="p-3 text-xs text-neutral-500">Bestand niet gevonden</p>
                                            )}
                                        </div>
                                        <ConfirmButton
                                            label="Verwijderen"
                                            question="Deze foto definitief verwijderen?"
                                            confirmLabel="Ja, verwijderen"
                                            disabled={busy}
                                            onConfirm={() => handleDelete(photo)}
                                        />
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="text-sm text-neutral-500">Nog geen portfoliofoto&apos;s.</p>
                        )}
                    </section>
                )}
            </div>
        </div>
    );
}
