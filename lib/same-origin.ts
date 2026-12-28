import 'server-only';
import type { NextRequest } from 'next/server';

// Browsers sturen Origin altijd mee bij een POST, dus zonder is het geen gewone bezoeker
export function sameOrigin(request: NextRequest) {
    const origin = request.headers.get('origin');
    const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
    return origin !== null && host !== null && URL.canParse(origin) && new URL(origin).host === host;
}
