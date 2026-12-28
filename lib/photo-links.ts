import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { withPhotoSrc } from '@/lib/photos';
import { isSitePhotoFolder } from '@/lib/portfolio';
import { viewUrl } from '@/lib/r2';

const HOUR = 60 * 60;

export interface PhotoLinks {
    id: string;
    src: string; // Voor volledig scherm
    thumb: string; // Voor het overzicht
    resized: boolean; // Al verkleind bij het uploaden, dus niet meer door de server te verkleinen
    ratio?: number; // Breedte gedeeld door hoogte, als de afmetingen bekend zijn
    description?: string;
}

interface PhotoRow {
    id: string;
    image_url: string | null;
    storage_key: string | null;
    // Alleen nodig waar de foto's volledig of met beschrijving worden getoond
    width?: number | null;
    height?: number | null;
    description?: string;
}

// Maakt de links om foto's te tonen, in dezelfde volgorde. Foto's zonder bestand vallen weg.
export async function photoLinks(client: SupabaseClient, photos: PhotoRow[]): Promise<PhotoLinks[]> {
    // Oudere foto's staan nog in Supabase
    const older = new Map(
        (await withPhotoSrc(client, photos.filter((photo) => !photo.storage_key))).map(({ id, src }) => [id, src]),
    );

    const links = await Promise.all(
        photos.map(async ({ id, storage_key, width, height, description }): Promise<PhotoLinks | null> => {
            const details = { ratio: width && height ? width / height : undefined, description };
            if (!storage_key) {
                const src = older.get(id);
                return src ? { id, src, thumb: src, resized: false, ...details } : null;
            }
            // Een album kan altijd privé worden, dus die links verlopen snel. Andere foto's zijn altijd openbaar.
            const window = isSitePhotoFolder(storage_key.split('/')[0]) ? 24 * HOUR : HOUR;
            const [src, thumb] = await Promise.all([
                viewUrl(storage_key, 'web', window),
                viewUrl(storage_key, 'thumb', window),
            ]);
            return { id, src, thumb, resized: true, ...details };
        }),
    );
    return links.filter((link) => link !== null);
}
