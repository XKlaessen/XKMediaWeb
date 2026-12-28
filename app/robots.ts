import type { MetadataRoute } from 'next';

// Privéalbums staan hier bewust niet: hun pagina's vragen zelf om niet in Google te komen (noindex),
// en dat kan een zoekmachine alleen lezen als ze de pagina mag openen.
export default function robots(): MetadataRoute.Robots {
    return {
        rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/auth'] },
        sitemap: 'https://xkmedia.be/sitemap.xml',
    };
}
