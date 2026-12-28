import { isSitePhotoFolder, SITE_PHOTOS } from '@/lib/portfolio';
import { supabase } from '@/lib/supabase-browser';

// Alleen formaten die browsers kunnen tonen (dus geen HEIC of RAW)
export const EXTENSIONS: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/avif': 'avif',
};

// Het laatste getal in een bestandsnaam, bv. 12 bij "feest-012.jpg"; null als er geen in staat
export function fileNumber(name: string): number | null {
    const match = name.replace(/\.\w+$/, '').match(/(\d{1,15})\D*$/);
    return match ? Number(match[1]) : null;
}

// Sorteert op dat getal; bestanden zonder getal komen achteraan
export const byFileNumber = (a: number | null, b: number | null) =>
    a === b ? 0 : a === null ? 1 : b === null ? -1 : a - b;

const WEB_SIZE = 2000; // Langste zijde in pixels, voor volledig scherm
const THUMB_SIZE = 1200; // Voor het overzicht

// Verwijdert de bestanden van foto's uit de opslag
export async function removeStoredFiles(keys: string[]) {
    const response = await fetch('/admin/files', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keys }),
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || !result?.deleted) throw new Error(result?.error ?? 'bestanden verwijderen is mislukt');
}

// Maakt een kleinere JPG. Gegevens zoals de locatie en camera komen daar niet in.
async function resize(image: ImageBitmap, size: number): Promise<Blob> {
    const scale = Math.min(1, size / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));

    const context = canvas.getContext('2d');
    if (!context) throw new Error('de browser kan de foto niet verkleinen');
    context.fillStyle = '#fff'; // JPG kent geen doorzichtigheid
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.85));
    if (!blob) throw new Error('de browser kan de foto niet verkleinen');
    return blob;
}

async function put(url: string, file: Blob) {
    const response = await fetch(url, { method: 'PUT', body: file, headers: { 'Content-Type': file.type } });
    if (!response.ok) throw new Error(`de opslag weigerde het bestand (${response.status})`);
}

// Zet het origineel en twee kleinere versies in de opslag en koppelt de foto aan het album
// (of aan het portfolio of Over mij, met die naam als albumId). Gooit een fout als dat niet lukt.
export async function uploadPhoto(albumId: string, file: File) {
    const extension = EXTENSIONS[file.type];
    if (!extension) throw new Error('bestandstype niet ondersteund (gebruik JPG, PNG, WebP of AVIF)');

    const image = await createImageBitmap(file).catch(() => {
        throw new Error('dit bestand kan niet als foto worden gelezen');
    });
    const { width, height } = image;
    const details = { width, height, file_number: fileNumber(file.name) };
    let web: Blob, thumb: Blob;
    try {
        web = await resize(image, WEB_SIZE);
        thumb = await resize(image, THUMB_SIZE);
    } finally {
        image.close();
    }

    const response = await fetch('/admin/files', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ albumId, extension }),
    });
    const target = await response.json().catch(() => null);
    if (!response.ok || !target?.key) throw new Error(target?.error ?? 'uploaden kon niet worden gestart');

    try {
        await Promise.all([put(target.urls.original, file), put(target.urls.web, web), put(target.urls.thumb, thumb)]);
        const { error } =
            isSitePhotoFolder(albumId)
                ? await supabase.from(SITE_PHOTOS[albumId]).insert({ storage_key: target.key, ...details })
                : await supabase.from('photos').insert({ album_id: albumId, storage_key: target.key, ...details });
        if (error) throw error;
    } catch (error) {
        // Laat geen losse bestanden achter
        await removeStoredFiles([target.key]).catch(() => {});
        throw error;
    }
}
