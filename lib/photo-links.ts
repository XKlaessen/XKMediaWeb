import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { withPhotoSrc } from '@/lib/photos';
import { viewUrl } from '@/lib/r2';

const HOUR = 60 * 60;

export interface PhotoLinks {
    id: string;
    src: string; // Voor volledig scherm
    thumb: string; // Voor het overzicht
    resized: boolean; // Al verkleind bij het uploaden, dus niet meer door de server te verkleinen
}

interface PhotoRow {
    id: string;
    image_url: string | null;
    storage_key: string | null;
}

// Maakt de links om foto's te tonen, in dezelfde volgorde. Foto's zonder bestand vallen weg.
export async function photoLinks(
    client: SupabaseClient,
    photos: PhotoRow[],
    isPublic: boolean,
): Promise<PhotoLinks[]> {
    // Links van privéfoto's verlopen sneller
    const window = isPublic ? 24 * HOUR : HOUR;

    // Oudere foto's staan nog in Supabase
    const older = new Map(
        (await withPhotoSrc(client, photos.filter((photo) => !photo.storage_key))).map(({ id, src }) => [id, src]),
    );

    const links = await Promise.all(
        photos.map(async ({ id, storage_key }): Promise<PhotoLinks | null> => {
            if (!storage_key) {
                const src = older.get(id);
                return src ? { id, src, thumb: src, resized: false } : null;
            }
            const [src, thumb] = await Promise.all([
                viewUrl(storage_key, 'web', window),
                viewUrl(storage_key, 'thumb', window),
            ]);
            return { id, src, thumb, resized: true };
        }),
    );
    return links.filter((link) => link !== null);
}
