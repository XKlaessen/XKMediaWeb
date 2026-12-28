import type { NextRequest } from 'next/server';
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

    // De databaseregels geven een privéalbum alleen terug als de sleutel klopt
    const supabase = supabaseForAlbumKey(key);
    const { data: album } = await supabase
        .from('albums')
        .select('id, is_public')
        .eq('slug', slug)
        .maybeSingle();
    if (!album || album.is_public) return notFound(); // Openbare albums zijn alleen om te bekijken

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
