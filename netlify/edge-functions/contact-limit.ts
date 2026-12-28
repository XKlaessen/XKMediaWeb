// Netlify houdt hiermee bezoekers tegen die het contactformulier overspoelen, nog voor de aanvraag de
// site bereikt: hoogstens 5 per 3 minuten per IP-adres, daarna status 429. De functie zelf doet niets.
export default function contactLimit() {}

export const config = {
    path: '/contact/send',
    rateLimit: {
        windowLimit: 5,
        windowSize: 180, // seconden, het maximum bij Netlify
        aggregateBy: ['ip', 'domain'],
    },
};
