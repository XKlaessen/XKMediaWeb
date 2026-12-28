// Bestandsbeheer voor de beheerder. De geheime sleutels van de opslag blijven op de server.
import type { SupabaseClient } from '@supabase/supabase-js';
import type { NextRequest } from 'next/server';
import { photoLinks } from '@/lib/photo-links';
import { isSitePhotoFolder, SITE_PHOTOS } from '@/lib/portfolio';
import { deleteFiles, isStorageKey, uploadUrls } from '@/lib/r2';
import { supabaseForUser } from '@/lib/supabase-server';

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const EXTENSIONS = ['jpg', 'png', 'webp', 'avif'];
const MAX_KEYS = 300;

const reply = (body: object, status = 200) =>
    Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const refuse = (error: string, status: number) => reply({ error }, status);

async function adminClient() {
    const supabase = await supabaseForUser();
    const { data } = await supabase.rpc('is_admin');
    return data === true ? supabase : null;
}

// Per album-id een link naar de omslag: de gekozen foto, of anders de eerste
async function covers(supabase: SupabaseClient) {
    const { data, error } = await supabase
        .from('albums')
        .select('id, photos(id, image_url, storage_key)')
        .order('is_cover', { referencedTable: 'photos', ascending: false })
        .order('position', { referencedTable: 'photos', ascending: true, nullsFirst: true })
        .order('created_at', { referencedTable: 'photos', ascending: false })
        .limit(1, { referencedTable: 'photos' });
    if (error) return refuse(error.message, 500);

    const links = await photoLinks(supabase, data.flatMap((album) => album.photos));
    const byId = new Map(links.map(({ id, thumb, resized }) => [id, { thumb, resized }]));
    return reply({
        covers: Object.fromEntries(
            data.flatMap(({ id, photos }) => {
                const link = photos[0] && byId.get(photos[0].id);
                return link ? [[id, link]] : [];
            }),
        ),
    });
}

// Links om de foto's van een album, het portfolio of Over mij te tonen, of met ?covers alle omslagen
export async function GET(request: NextRequest) {
    const supabase = await adminClient();
    if (!supabase) return refuse('geen toegang', 403);

    if (request.nextUrl.searchParams.has('covers')) return covers(supabase);

    const album = request.nextUrl.searchParams.get('album') ?? '';
    if (isSitePhotoFolder(album)) {
        const { data, error } = await supabase.from(SITE_PHOTOS[album]).select('id, storage_key');
        if (error) return refuse(error.message, 500);
        return reply({ photos: await photoLinks(supabase, data.map((row) => ({ ...row, image_url: null }))) });
    }
    if (!UUID.test(album)) return refuse('ongeldig album', 400);

    const { data, error } = await supabase
        .from('photos')
        .select('id, image_url, storage_key')
        .eq('album_id', album);
    if (error) return refuse(error.message, 500);
    return reply({ photos: await photoLinks(supabase, data) });
}

// Links om één foto te uploaden
export async function POST(request: NextRequest) {
    if (!(await adminClient())) return refuse('geen toegang', 403);

    const body = await request.json().catch(() => null);
    if ((!isSitePhotoFolder(body?.albumId) && !UUID.test(body?.albumId)) || !EXTENSIONS.includes(body?.extension)) {
        return refuse('ongeldige aanvraag', 400);
    }
    const key = `${body.albumId}/${crypto.randomUUID()}.${body.extension}`;
    return reply({ key, urls: await uploadUrls(key) });
}

export async function DELETE(request: NextRequest) {
    if (!(await adminClient())) return refuse('geen toegang', 403);

    const body = await request.json().catch(() => null);
    const keys: unknown = body?.keys;
    if (!Array.isArray(keys) || keys.length === 0 || keys.length > MAX_KEYS || !keys.every(isStorageKey)) {
        return refuse('ongeldige aanvraag', 400);
    }
    try {
        await deleteFiles(keys);
    } catch (error) {
        console.error(error);
        return refuse('bestanden verwijderen is mislukt', 502);
    }
    return reply({ deleted: keys.length });
}
