// Bestanden in Cloudflare R2. De bucket is privé: alles loopt via tijdelijke links van de server.
import 'server-only';
import { createHash } from 'node:crypto';
import { AwsClient } from 'aws4fetch';

export type Variant = 'original' | 'web' | 'thumb';

const KEY = /^(?:[0-9a-f-]{36}|portfolio|about)\/[0-9a-f-]{36}\.(jpg|png|webp|avif)$/;
export const isStorageKey = (value: unknown): value is string => typeof value === 'string' && KEY.test(value);

function setting(name: string) {
    const value = process.env[name];
    if (!value) throw new Error(`Instelling ${name} ontbreekt`);
    return value;
}

let client: AwsClient | undefined;
const r2 = () =>
    (client ??= new AwsClient({
        accessKeyId: setting('R2_ACCESS_KEY_ID'),
        secretAccessKey: setting('R2_SECRET_ACCESS_KEY'),
        service: 's3',
        region: 'auto',
    }));

// R2_ENDPOINT wordt alleen door de demo gebruikt (zie docs/demo.md)
const bucketUrl = () =>
    `${process.env.R2_ENDPOINT ?? `https://${setting('R2_ACCOUNT_ID')}.eu.r2.cloudflarestorage.com`}/${setting('R2_BUCKET')}`;

// De kleinere versies zijn altijd JPG
const objectName = (key: string, variant: Variant) =>
    variant === 'original' ? `original/${key}` : `${variant}/${key.replace(/\.\w+$/, '.jpg')}`;

async function signedUrl(
    method: 'GET' | 'PUT',
    name: string,
    seconds: number,
    options: { from?: number; params?: Record<string, string> } = {},
) {
    const url = new URL(`${bucketUrl()}/${name}`);
    url.searchParams.set('X-Amz-Expires', String(seconds));
    for (const [param, value] of Object.entries(options.params ?? {})) url.searchParams.set(param, value);

    const datetime = new Date(options.from ?? Date.now()).toISOString().replace(/[:-]|\.\d{3}/g, '');
    const request = await r2().sign(url, { method, aws: { signQuery: true, datetime } });
    return request.url;
}

// Link om een foto te tonen. Binnen hetzelfde tijdvak blijft de link gelijk, zodat de
// browser de foto kan bewaren; de link werkt daarna nog minstens één tijdvak.
export function viewUrl(key: string, variant: 'web' | 'thumb', windowSeconds: number) {
    const windowMs = windowSeconds * 1000;
    return signedUrl('GET', objectName(key, variant), windowSeconds * 2, {
        from: Math.floor(Date.now() / windowMs) * windowMs,
        params: { 'response-cache-control': `private, max-age=${windowSeconds}` },
    });
}

export function originalUrl(key: string, name: string) {
    const filename = `${name}${key.match(/\.\w+$/)![0]}`;
    return signedUrl('GET', objectName(key, 'original'), 5 * 60, {
        params: { 'response-content-disposition': `attachment; filename="${filename.replace(/[^\w.-]/g, '_')}"` },
    });
}

export async function uploadUrls(key: string): Promise<Record<Variant, string>> {
    const [original, web, thumb] = await Promise.all(
        (['original', 'web', 'thumb'] as const).map((variant) =>
            signedUrl('PUT', objectName(key, variant), 60 * 60),
        ),
    );
    return { original, web, thumb };
}

// Verwijdert alle versies van maximaal 300 foto's. Een bestand dat al weg is, geeft geen fout.
export async function deleteFiles(keys: string[]) {
    const objects = keys.flatMap((key) =>
        (['original', 'web', 'thumb'] as const).map(
            (variant) => `<Object><Key>${objectName(key, variant)}</Key></Object>`,
        ),
    );
    const body = `<Delete><Quiet>true</Quiet>${objects.join('')}</Delete>`;
    const response = await r2().fetch(`${bucketUrl()}?delete=`, {
        method: 'POST',
        body,
        headers: {
            'Content-Type': 'application/xml',
            'Content-MD5': createHash('md5').update(body).digest('base64'),
        },
    });
    const text = await response.text();
    if (!response.ok || text.includes('<Error>')) {
        throw new Error(`Verwijderen uit R2 mislukt (${response.status}): ${text.match(/<Code>(.*?)</)?.[1] ?? ''}`);
    }
}
