// De klant geeft door klaar te zijn met kiezen. De sleutel zit in de aanvraag zelf en niet in het adres,
// zodat hij niet in logboeken belandt.
import type { NextRequest } from 'next/server';
import { canSendEmail, sendFavoritesNotice } from '@/lib/email';
import { sameOrigin } from '@/lib/same-origin';
import { supabaseForAlbumKey } from '@/lib/supabase';

const MAX_BODY = 1000;

const reply = (body: object, status = 200) =>
    Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const refuse = (error: string, status: number) => reply({ error }, status);

export async function POST(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
    if (!sameOrigin(request)) return refuse('geen toegang', 403);

    const raw = await request.text().catch(() => '');
    if (raw.length > MAX_BODY) return refuse('ongeldige aanvraag', 413);

    let body;
    try {
        body = JSON.parse(raw);
    } catch {
        return refuse('ongeldige aanvraag', 400);
    }
    if (typeof body?.key !== 'string') return refuse('ongeldige aanvraag', 400);

    // De databaseregels geven alleen het privéalbum van deze sleutel terug. Vinden we het met de slug
    // uit het adres, dan horen sleutel en album dus bij elkaar.
    const { slug } = await params;
    const supabase = supabaseForAlbumKey(body.key);
    const { data: album, error: albumError } = await supabase
        .from('albums')
        .select('title, favorites_enabled')
        .eq('slug', slug)
        .eq('is_public', false)
        .maybeSingle();
    if (albumError) {
        console.error(`Klaar met kiezen: album niet opgehaald (${albumError.code})`);
        return refuse('niet gelukt', 502);
    }
    if (!album?.favorites_enabled) return refuse('niet gevonden', 404);

    const { data: result, error } = await supabase.rpc('finish_favorites');
    if (error) {
        console.error(`Klaar met kiezen: niet opgeslagen (${error.code})`);
        return refuse('niet gelukt', 502);
    }
    if (!result) return refuse('nog geen favorieten', 409);

    // Het signaal staat al in de database en is te zien in het dashboard. Een e-mail die niet
    // vertrekt, is voor de klant dus geen fout.
    if (result.notify && canSendEmail()) await sendFavoritesNotice(album.title, result.count);

    return reply({ count: result.count });
}
