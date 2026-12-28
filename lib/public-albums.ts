import 'server-only';
import { photoLinks, type PhotoLinks } from '@/lib/photo-links';
import { supabase } from '@/lib/supabase';

export interface PublicAlbum {
    id: string;
    title: string;
    slug: string;
    count: number;
    cover?: PhotoLinks;
}

// Omslagfoto per album-id. Lukt dit niet, dan toont de site gewoon de tegels zonder foto.
async function albumCovers(): Promise<Map<string, PhotoLinks>> {
    try {
        const { data, error } = await supabase.rpc('public_album_covers');
        if (error) throw error;

        const rows: { album_id: string; id: string; image_url: string | null; storage_key: string | null }[] = data;
        const links = new Map((await photoLinks(supabase, rows)).map((link) => [link.id, link]));
        return new Map(
            rows.flatMap(({ album_id, id }) => {
                const link = links.get(id);
                return link ? [[album_id, link] as const] : [];
            }),
        );
    } catch (error) {
        const reason = error && typeof error === 'object' && 'message' in error ? error.message : 'onbekende fout';
        console.error("Fout bij ophalen omslagfoto's:", reason);
        return new Map();
    }
}

// Alle openbare albums, nieuwste eerst. Bij een storing null.
export async function publicAlbums(): Promise<PublicAlbum[] | null> {
    const [{ data, error }, covers] = await Promise.all([
        supabase
            .from('albums')
            .select('id, title, slug, photos(count)')
            .eq('is_public', true)
            .order('created_at', { ascending: false }),
        albumCovers(),
    ]);
    if (error) {
        console.error('Fout bij ophalen openbare albums:', error.message);
        return null;
    }
    return data.map(({ id, title, slug, photos }) => ({
        id,
        title,
        slug,
        count: photos[0]?.count ?? 0,
        cover: covers.get(id),
    }));
}
