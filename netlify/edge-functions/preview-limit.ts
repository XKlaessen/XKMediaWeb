// Voorbeeldfoto's gaan via Netlify zelf en kosten dus tegoed. Wie ze telkens opnieuw opvraagt, krijgt na
// 30 keer in 3 minuten per IP-adres status 429. De functie zelf doet niets.
export default function previewLimit() {}

export const config = {
    path: ['/preview', '/albums/:slug/preview', '/_next/image'],
    rateLimit: {
        windowLimit: 30,
        windowSize: 180, // seconden, het maximum bij Netlify
        aggregateBy: ['ip', 'domain'],
    },
};
