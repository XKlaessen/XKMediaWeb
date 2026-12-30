import type { NextRequest } from 'next/server';
import { clientAlbum } from '@/lib/client-album';
import { downloadUrl } from '@/lib/photos';
import { originalUrl } from '@/lib/r2';
import { supabaseForAlbumKey } from '@/lib/supabase';

const notFound = () =>
    new Response('Deze foto is niet gevonden.', {
        status: 404,
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
    });

// Stuurt een klant door naar het originele bestand. De link wordt pas bij het klikken gemaakt,
// zodat downloaden blijft werken als de pagina al lang openstaat.
export async function GET(request: NextRequest, ctx: RouteContext<'/albums/[slug]/download'>) {
    const { slug } = await ctx.params;
    const photoId = request.nextUrl.searchParams.get('photo');
    const key = request.nextUrl.searchParams.get('key') ?? undefined;
    if (!photoId) return notFound();

    // Downloaden kan alleen met de klantenlink van dit album, ook als het openbaar is
    const supabase = supabaseForAlbumKey(key);
    const [{ data: album }, client] = await Promise.all([
        supabase.from('albums').select('id').eq('slug', slug).maybeSingle(),
        clientAlbum(supabase),
    ]);
    if (!album || client?.id !== album.id) return notFound();

    const { data: photo } = await supabase
        .from('photos')
        .select('id, image_url, storage_key')
        .eq('id', photoId)
        .eq('album_id', album.id)
        .maybeSingle();
    if (!photo) return notFound();

    const name = `${slug}-${photo.id.slice(0, 8)}`;
    const url = photo.storage_key
        ? await originalUrl(photo.storage_key, name)
        : photo.image_url && (await downloadUrl(supabase, photo.image_url, name));
    if (!url) return notFound();

    return new Response(null, { status: 302, headers: { Location: url, 'Cache-Control': 'no-store' } });
}
