import type { MetadataRoute } from 'next';
import { connection } from 'next/server';
import { siteTexts } from '@/lib/load-site-texts';
import { privacyComplete } from '@/lib/privacy';
import { supabase } from '@/lib/supabase';

const SITE = 'https://xkmedia.be';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    // Bij elk verzoek ophalen, zodat een album dat privé wordt hier meteen verdwijnt
    await connection();

    // Client zonder klantsleutel of login, dus een privéalbum kan hier nooit in staan
    const [albums, services, texts] = await Promise.all([
        supabase.from('albums').select('slug').eq('is_public', true).order('created_at', { ascending: false }),
        supabase.from('services').select('id').limit(1),
        siteTexts(),
    ]);
    // Lukt het laden niet, dan blijven de vaste pagina's over
    if (albums.error) console.error('Fout bij ophalen albums voor sitemap:', albums.error.message);
    if (services.error) console.error('Fout bij ophalen diensten voor sitemap:', services.error.message);

    const paths = [
        '/',
        '/over',
        '/contact',
        ...(services.data?.length ? ['/diensten'] : []),
        ...(privacyComplete(texts) ? ['/privacy'] : []),
        ...(albums.data?.length ? ['/albums'] : []),
        ...(albums.data ?? []).map(({ slug }) => `/albums/${encodeURIComponent(slug)}`),
    ];
    return paths.map((path) => ({ url: `${SITE}${path}` }));
}
