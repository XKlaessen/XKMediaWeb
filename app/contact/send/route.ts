// Ontvangt het contactformulier en stuurt het bericht door als e-mail
import type { NextRequest } from 'next/server';
import { canSendEmail, sendContactMessage, singleLine } from '@/lib/email';

const MAX_BODY = 20_000;
const MAX_NAME = 100;
const MAX_EMAIL = 254;
const MAX_MESSAGE = 1500;
const EMAIL = /^[^\s@<>,;:"()[\]\\]+@[^\s@<>,;:"()[\]\\]+\.[^\s@<>,;:"()[\]\\]+$/;

const MIN_FILL_MS = 3000;
const LIMIT = 5;
const WINDOW_MS = 10 * 60 * 1000;

const reply = (body: object, status = 200) =>
    Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const refuse = (error: string, status: number) => reply({ error }, status);

// Alleen in het geheugen van deze server: een rem, geen waterdichte grens
const attempts = new Map<string, { count: number; until: number }>();

function tooMany(ip: string) {
    const now = Date.now();
    for (const [key, entry] of attempts) if (entry.until <= now) attempts.delete(key);

    const entry = attempts.get(ip) ?? { count: 0, until: now + WINDOW_MS };
    entry.count += 1;
    attempts.set(ip, entry);
    return entry.count > LIMIT;
}

// Netlify zet het eerste veld zelf; de bezoeker kan het niet vervalsen
const clientIp = (request: NextRequest) =>
    request.headers.get('x-nf-client-connection-ip') ??
    request.headers.get('x-forwarded-for')?.split(',')[0].trim() ??
    'onbekend';

// Browsers sturen Origin altijd mee bij een POST, dus zonder is het geen gewone bezoeker
function sameOrigin(request: NextRequest) {
    const origin = request.headers.get('origin');
    const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
    return origin !== null && host !== null && URL.canParse(origin) && new URL(origin).host === host;
}

export async function POST(request: NextRequest) {
    if (!sameOrigin(request)) return refuse('geen toegang', 403);
    if (!canSendEmail()) return refuse('niet beschikbaar', 503);

    const raw = await request.text().catch(() => '');
    if (raw.length > MAX_BODY) return refuse('ongeldige aanvraag', 413);

    let body;
    try {
        body = JSON.parse(raw);
    } catch {
        return refuse('ongeldige aanvraag', 400);
    }
    if (typeof body?.name !== 'string' || typeof body.email !== 'string' || typeof body.message !== 'string') {
        return refuse('ongeldige aanvraag', 400);
    }

    // Spam: het verborgen veld is ingevuld, of het formulier was sneller klaar dan een mens kan typen.
    // Geen valse bevestiging, zodat een echte bezoeker het merkt als dit onterecht is.
    if (body.website !== '' || typeof body.elapsed !== 'number' || body.elapsed < MIN_FILL_MS) {
        return refuse('geweigerd', 403);
    }

    const name = singleLine(body.name);
    const email = body.email.trim();
    const text = body.message.trim();
    if (
        !name || name.length > MAX_NAME ||
        email.length > MAX_EMAIL || !EMAIL.test(email) || singleLine(email) !== email ||
        !text || text.length > MAX_MESSAGE
    ) {
        return refuse('ongeldige gegevens', 422);
    }

    if (tooMany(clientIp(request))) return refuse('te veel berichten', 429);

    if (!(await sendContactMessage({ name, email, text }))) return refuse('versturen mislukt', 502);
    return reply({ sent: true });
}
