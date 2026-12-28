import type { SupabaseClient } from '@supabase/supabase-js';

const PRIVATE_BUCKET = 'client-albums';
const PUBLIC_BUCKET = 'public-photos';
const PUBLIC_PATH = `/storage/v1/object/public/${PUBLIC_BUCKET}/`;
const SIGNED_URL_SECONDS = 60 * 60;
const BATCH_SIZE = 50; // Houdt de adressen van databaseverzoeken kort genoeg

interface PhotoRow {
    id: string;
    image_url: string | null;
    storage_key: string | null; // Foto in R2; oudere foto's hebben alleen image_url
}

const isUrl = (value: string) => /^https?:\/\//i.test(value);

// Staat dit bestand in de openbare opslag? Dan is het via zijn directe adres altijd bereikbaar.
export const isPublicFile = (imageUrl: string | null) => imageUrl !== null && isUrl(imageUrl);

// Bepaalt per foto het adres voor de browser. Een volledige URL (public-photos) blijft zoals ze is;
// een pad in client-albums krijgt een tijdelijke link. Foto's zonder toegang vallen weg.
export async function withPhotoSrc<T extends { image_url: string | null }>(
    client: SupabaseClient,
    photos: T[],
): Promise<(T & { src: string })[]> {
    const paths = photos.flatMap(({ image_url }) => (image_url && !isUrl(image_url) ? [image_url] : []));

    const signed = new Map<string, string>();
    if (paths.length > 0) {
        const { data, error } = await client.storage
            .from(PRIVATE_BUCKET)
            .createSignedUrls(paths, SIGNED_URL_SECONDS);
        if (error) console.error('Fout bij maken van fotolinks:', error.message);
        for (const item of data ?? []) {
            if (item.path && item.signedUrl) signed.set(item.path, item.signedUrl);
        }
    }

    return photos.flatMap((photo) => {
        if (!photo.image_url) return [];
        const src = isUrl(photo.image_url) ? photo.image_url : signed.get(photo.image_url);
        return src ? [{ ...photo, src }] : [];
    });
}

// Waar staat het bestand van deze foto? null als het niet in onze eigen opslag staat.
function fileLocation(imageUrl: string): { bucket: string; path: string } | null {
    if (!isUrl(imageUrl)) return { bucket: PRIVATE_BUCKET, path: imageUrl };

    const url = new URL(imageUrl);
    const ownHost = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).host;
    if (url.host !== ownHost || !url.pathname.startsWith(PUBLIC_PATH)) return null;
    return { bucket: PUBLIC_BUCKET, path: decodeURIComponent(url.pathname.slice(PUBLIC_PATH.length)) };
}

// Maakt een link waarmee de browser het originele bestand opslaat. null als dat niet kan.
export async function downloadUrl(client: SupabaseClient, imageUrl: string, name: string): Promise<string | null> {
    const location = fileLocation(imageUrl);
    if (!location) return null;

    const extension = location.path.match(/\.[a-z0-9]+$/i)?.[0].toLowerCase() ?? '';
    const options = { download: `${name}${extension}` };
    const bucket = client.storage.from(location.bucket);
    if (location.bucket === PUBLIC_BUCKET) return bucket.getPublicUrl(location.path, options).data.publicUrl;

    const { data, error } = await bucket.createSignedUrl(location.path, 60, options);
    if (error) console.error('Fout bij maken van downloadlink:', error.message);
    return data?.signedUrl ?? null;
}

type RemoveStored = (keys: string[]) => Promise<void>;

async function deleteBatch(client: SupabaseClient, photos: PhotoRow[], removeStored: RemoveStored) {
    const ids = photos.map((photo) => photo.id);
    const urls = photos.flatMap((photo) => (photo.image_url ? [photo.image_url] : []));

    // Een bestand dat ook bij een andere foto hoort, moet blijven staan
    const inUse = new Set<string>();
    if (urls.length > 0) {
        const { data, error } = await client.from('photos').select('id, image_url').in('image_url', urls);
        if (error) throw error;
        for (const row of data) if (!ids.includes(row.id)) inUse.add(row.image_url);
    }

    const byBucket = new Map<string, string[]>();
    for (const url of urls) {
        const location = inUse.has(url) ? null : fileLocation(url);
        if (location) byBucket.set(location.bucket, [...(byBucket.get(location.bucket) ?? []), location.path]);
    }

    // Eerst de bestanden: lukt dat niet, dan blijft de foto in het album staan en kun je het opnieuw proberen
    for (const [bucket, paths] of byBucket) {
        const { error } = await client.storage.from(bucket).remove(paths);
        if (error) throw error;
    }

    const keys = photos.flatMap((photo) => (photo.storage_key ? [photo.storage_key] : []));
    if (keys.length > 0) await removeStored(keys);

    const { data, error } = await client.from('photos').delete().in('id', ids).select('id');
    if (error) throw error;
    if (data.length !== ids.length) throw new Error("niet alle foto's konden worden verwijderd");
}

// Verwijdert foto's en hun bestanden definitief. Gooit een fout als dat niet lukt.
export async function deletePhotos(client: SupabaseClient, photos: PhotoRow[], removeStored: RemoveStored) {
    for (let i = 0; i < photos.length; i += BATCH_SIZE) {
        await deleteBatch(client, photos.slice(i, i + BATCH_SIZE), removeStored);
    }
}

// Verwijdert een album met alle foto's en bestanden definitief.
export async function deleteAlbum(client: SupabaseClient, albumId: string, removeStored: RemoveStored) {
    while (true) {
        const { data, error } = await client
            .from('photos')
            .select('id, image_url, storage_key')
            .eq('album_id', albumId)
            .limit(500);
        if (error) throw error;
        if (data.length === 0) break;
        await deletePhotos(client, data, removeStored);
    }

    const { data, error } = await client.from('albums').delete().eq('id', albumId).select('id');
    if (error) throw error;
    if (data.length === 0) throw new Error('album niet gevonden of geen toegang');
}
