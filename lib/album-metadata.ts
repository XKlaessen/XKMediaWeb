import 'server-only';
import type { Metadata } from 'next';
import { photoLinks } from '@/lib/photo-links';
import { supabase, supabaseForAlbumKey } from '@/lib/supabase';

interface Cover {
    album_id: string;
    id: string;
    image_url: string | null;
    storage_key: string | null;
}

// Zo lang kan een voorbeeldfoto nog zichtbaar blijven nadat een album privé is gemaakt
const CACHE_SECONDS = 10 * 60;

// Next vervangt openGraph uit de layout in zijn geheel. Zonder images hier is er dus ook geen foto.
const OPEN_GRAPH = { type: 'website', siteName: 'XKMedia', locale: 'nl_BE' } as const;
const HIDDEN: Metadata = { robots: { index: false, follow: false }, openGraph: OPEN_GRAPH };

// Omslagfoto's van openbare albums. Oudere foto's vallen af: daarvan bestaat alleen het grote origineel.
async function publicCovers(): Promise<Cover[]> {
    const { data, error } = await supabase.rpc('public_album_covers');
    if (error) console.error("Fout bij ophalen omslagfoto's:", error.message);
    return ((data ?? []) as Cover[]).filter((cover) => cover.storage_key);
}

// Titel en voorbeeldfoto voor wie een albumlink deelt
export async function albumMetadata(slug: string, key: string | string[] | undefined): Promise<Metadata> {
    // De databaseregels geven een privéalbum alleen terug als de sleutel klopt
    const { data: album } = await supabaseForAlbumKey(key)
        .from('albums')
        .select('id, title, is_public, photos(count)')
        .eq('slug', slug)
        .maybeSingle();
    if (!album) return HIDDEN;
    if (!album.is_public) return { ...HIDDEN, title: album.title };

    // Bewust zonder ?key=, ook als het album met een oude klantenlink is geopend
    const path = `/albums/${encodeURIComponent(slug)}`;
    const hasCover = (await publicCovers()).some((cover) => cover.album_id === album.id);

    const count = album.photos[0]?.count ?? 0;
    const photos = count === 1 ? 'de foto' : `alle ${count} foto's`;

    return {
        title: album.title,
        description: count > 0 ? `Bekijk ${photos} van ${album.title}, gemaakt door XKMedia.` : undefined,
        alternates: { canonical: path },
        openGraph: {
            ...OPEN_GRAPH,
            url: path,
            images: hasCover ? [{ url: `${path}/preview`, type: 'image/jpeg', alt: album.title }] : undefined,
        },
    };
}

// Elk adres met andere tekens achter ? zou apart worden opgehaald en bewaard. Dat kost tegoed bij Netlify, dus
// zo'n adres verwijst enkel door. Geeft null als er niets achter het adres staat.
export function withoutQuery(request: Request): Response | null {
    const url = new URL(request.url);
    if (!url.search) return null;
    return new Response(null, { status: 308, headers: { Location: url.pathname, 'Cache-Control': 'public, max-age=86400' } });
}

const noImage = () => new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });

// De eerste foto van het portfolio, in dezelfde volgorde als op de homepagina
async function firstPortfolioPhoto() {
    const { data, error } = await supabase
        .from('portfolio_photos')
        .select('id, storage_key')
        .order('position', { ascending: true, nullsFirst: true })
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
    if (error) console.error('Fout bij ophalen portfoliofoto voor voorbeeldfoto:', error.message);
    return data ? { id: data.id, image_url: null, storage_key: data.storage_key } : undefined;
}

// Geeft de voorbeeldfoto van een openbaar album. Zonder slug is dat die van het nieuwste album met een
// omslagfoto, of anders de eerste portfoliofoto.
// We sturen het bestand zelf en geen doorverwijzing: niet elke app volgt die, en opslaglinks verlopen.
export async function previewResponse(slug?: string): Promise<Response> {
    // Zonder klantsleutel, dus een privéalbum kan hier nooit uitkomen
    const query = supabase.from('albums').select('id').eq('is_public', true);
    const [{ data: albums, error }, covers] = await Promise.all([
        slug === undefined ? query.order('created_at', { ascending: false }) : query.eq('slug', slug),
        publicCovers(),
    ]);
    if (error) console.error('Fout bij ophalen album voor voorbeeldfoto:', error.message);

    const byAlbum = new Map(covers.map((cover) => [cover.album_id, cover]));
    const cover = albums?.map(({ id }) => byAlbum.get(id)).find((found) => found !== undefined);
    const photo = cover ?? (slug === undefined ? await firstPortfolioPhoto() : undefined);
    if (!photo) return noImage();

    try {
        const [link] = await photoLinks(supabase, [photo]);
        const file = await fetch(link.thumb, { cache: 'no-store' });
        if (!file.ok) throw new Error(`opslag gaf status ${file.status}`);

        return new Response(await file.arrayBuffer(), {
            headers: {
                'Content-Type': 'image/jpeg',
                'Cache-Control': `public, max-age=${CACHE_SECONDS}`,
            },
        });
    } catch (error) {
        console.error('Fout bij ophalen voorbeeldfoto:', error instanceof Error ? error.message : 'onbekend');
        return noImage();
    }
}
