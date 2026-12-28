'use client';

import Image from 'next/image';
import PhotoDescription from '@/components/admin/PhotoDescription';
import ConfirmButton from '@/components/ConfirmButton';
import PhotoUpload from '@/components/PhotoUpload';
import { inPortfolioOrder, SITE_PHOTOS, type SitePhotoFolder } from '@/lib/portfolio';
import { supabase } from '@/lib/supabase-browser';
import { removeStoredFiles } from '@/lib/upload';

export interface SitePhoto {
    id: string;
    storage_key: string;
    description: string;
    position: number | null;
    created_at: string;
    file_number: number | null;
    width: number | null;
    height: number | null;
    thumb: string | null; // null als de link niet kon worden gemaakt
    resized: boolean;
}

// De foto's van het portfolio of van Over mij, in volgorde. Geeft null als het laden mislukt.
export async function loadSitePhotos(folder: SitePhotoFolder): Promise<SitePhoto[] | null> {
    const [{ data: rows }, links] = await Promise.all([
        supabase.from(SITE_PHOTOS[folder]).select('id, storage_key, description, position, created_at, file_number, width, height'),
        fetch(`/admin/files?album=${folder}`)
            .then((response) => (response.ok ? response.json() : null))
            .catch(() => null),
    ]);
    if (!rows) return null;

    const thumbs = new Map<string, string>((links?.photos ?? []).map((link: SitePhoto) => [link.id, link.thumb]));
    return inPortfolioOrder(rows).map((row) => ({ ...row, thumb: thumbs.get(row.id) ?? null, resized: true }));
}

interface SitePhotoListProps {
    folder: SitePhotoFolder;
    photos: SitePhoto[];
    disabled: boolean;
    empty: string;
    onUploaded: () => Promise<void>;
    options?: (photo: SitePhoto, number: number) => React.ReactNode; // Extra knoppen per foto
    run: (action: () => Promise<void>, success: string) => Promise<boolean>;
}

// Foto's toevoegen, beschrijven en verwijderen
export default function SitePhotoList({ folder, photos, disabled, empty, onUploaded, options, run }: SitePhotoListProps) {
    const handleDelete = async (photo: SitePhoto) => {
        await run(async () => {
            // Eerst de bestanden: lukt dat niet, dan blijft de foto staan en kun je het opnieuw proberen
            await removeStoredFiles([photo.storage_key]);
            const { data, error } = await supabase.from(SITE_PHOTOS[folder]).delete().eq('id', photo.id).select('id');
            if (error) throw error;
            if (data.length === 0) throw new Error('foto niet gevonden of geen toegang');
        }, 'Foto verwijderd.');
    };

    return (
        <section className="bg-neutral-900 p-6 rounded-xl border border-neutral-800 space-y-6">
            <div className="flex flex-wrap justify-between items-start gap-4">
                <h2 className="text-xl font-semibold text-white">Foto&apos;s ({photos.length})</h2>
                <PhotoUpload albumId={folder} onUploaded={onUploaded} />
            </div>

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
                            {options?.(photo, index + 1)}
                            <PhotoDescription
                                table={SITE_PHOTOS[folder]}
                                photoId={photo.id}
                                number={index + 1}
                                description={photo.description}
                            />
                            <ConfirmButton
                                label="Verwijderen"
                                question="Deze foto definitief verwijderen?"
                                confirmLabel="Ja, verwijderen"
                                disabled={disabled}
                                onConfirm={() => handleDelete(photo)}
                            />
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="text-sm text-neutral-500">{empty}</p>
            )}
        </section>
    );
}
