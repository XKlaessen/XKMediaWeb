// Nagemaakte database, login en fotoopslag voor de demo. Alles staat in het geheugen: er gaat niets
// naar Supabase of R2, en na een herstart is alles weer zoals in het begin.
import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import sharp from 'sharp';
import { createContent } from './content.mjs';

const SIZES = { original: 2400, web: 2000, thumb: 1200 };
const USER = { id: randomUUID(), aud: 'authenticated', role: 'authenticated', email: 'demo@example.com', app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() };
const DEFAULTS = {
    albums: () => ({ id: randomUUID(), access_key: randomUUID(), is_public: false, expires_at: null, favorites_enabled: false, intro_text: '', welcome_text: '', last_viewed_at: null, favorites_done_at: null }),
    photos: () => ({ id: randomUUID(), image_url: null, storage_key: null, is_cover: false, position: null, width: null, height: null, description: '', file_number: null }),
    portfolio_photos: () => ({ id: randomUUID(), featured: false, position: null, description: '', file_number: null }),
    portfolio_texts: () => ({ id: randomUUID(), title: '', position: null }),
    about_photos: () => ({ id: randomUUID(), position: null, description: '', file_number: null }),
    site_texts: () => ({}),
    services: () => ({ id: randomUUID(), price: '', is_extra: false, position: null }),
    reviews: () => ({ id: randomUUID(), detail: '', position: null }),
    photo_favorites: () => ({}),
};

const base64 = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');

function newSession() {
    const seconds = Math.floor(Date.now() / 1000);
    const week = 7 * 24 * 60 * 60;
    const claims = { sub: USER.id, role: 'authenticated', aud: 'authenticated', iat: seconds, exp: seconds + week, demo: true };
    return {
        access_token: `${base64({ alg: 'HS256', typ: 'JWT' })}.${base64(claims)}.${Buffer.from('demo').toString('base64url')}`,
        token_type: 'bearer',
        expires_in: week,
        expires_at: seconds + week,
        refresh_token: randomUUID(),
        user: USER,
    };
}

export async function startServer(port) {
    const { tables, pictureByKey } = await createContent();
    const files = new Map(); // Gemaakte en zelf geüploade bestanden

    // Dezelfde regels als in de echte database
    function visibleRows(request) {
        const admin = (request.headers.authorization ?? '').split('.').length === 3;
        if (admin) return { admin, ...tables };

        const key = request.headers['x-album-key'];
        const byKey = (album) => album.access_key === key && (!album.expires_at || Date.parse(album.expires_at) > Date.now());
        const albums = tables.albums.filter((album) => album.is_public || byKey(album));
        const ids = new Set(albums.map((album) => album.id));
        const photos = tables.photos.filter((photo) => ids.has(photo.album_id));
        const clientAlbum = tables.albums.find(byKey);
        const own = new Set(photos.filter((photo) => clientAlbum?.favorites_enabled && photo.album_id === clientAlbum.id).map((p) => p.id));
        return {
            admin,
            albums,
            photos,
            photo_favorites: tables.photo_favorites.filter((row) => own.has(row.photo_id)),
            portfolio_photos: tables.portfolio_photos,
            portfolio_texts: tables.portfolio_texts,
            about_photos: tables.about_photos,
            site_texts: tables.site_texts,
            services: tables.services,
            reviews: tables.reviews,
            own,
            clientAlbum,
        };
    }

    const albumOf = (row) => tables.albums.find((album) => album.id === row.album_id);
    const inOrder = (a, b) =>
        (a.position ?? 0) - (b.position ?? 0) || b.created_at.localeCompare(a.created_at);

    function matches(row, column, filter) {
        let value = row[column];
        if (column === 'photos.album_id') value = tables.photos.find((photo) => photo.id === row.photo_id)?.album_id;
        if (column === 'albums.is_public') value = albumOf(row)?.is_public;
        if (filter.startsWith('eq.')) return String(value) === filter.slice(3);
        if (filter.startsWith('in.')) return filter.slice(4, -1).split(',').map((v) => v.replace(/^"|"$/g, '')).includes(String(value));
        throw new Error(`De demo kent dit filter niet: ${column}=${filter}`);
    }

    function compare(order) {
        const parts = order.split(',').map((part) => part.split('.'));
        return (a, b) => {
            for (const [column, ...flags] of parts) {
                const [x, y] = [a[column] ?? null, b[column] ?? null];
                if (x === y) continue;
                const descending = flags.includes('desc');
                if (x === null || y === null) return (x === null) === (flags.includes('nullsfirst') || (descending && !flags.includes('nullslast'))) ? -1 : 1;
                return (x < y ? -1 : 1) * (descending ? -1 : 1);
            }
            return 0;
        };
    }

    function callFunction(name, body, view) {
        if (name === 'is_admin') return view.admin;
        if (name === 'public_album_covers') {
            return tables.albums.filter((album) => album.is_public).flatMap((album) => {
                const photos = tables.photos.filter((photo) => photo.album_id === album.id).sort(inOrder);
                const cover = photos.find((photo) => photo.is_cover) ?? photos[0];
                return cover ? [{ album_id: album.id, id: cover.id, image_url: null, storage_key: cover.storage_key }] : [];
            });
        }
        if (name === 'client_album') {
            const { id, welcome_text, favorites_enabled } = view.clientAlbum ?? {};
            return id ? [{ id, welcome_text, favorites_enabled }] : [];
        }
        if (name === 'record_album_view') {
            if (view.clientAlbum) view.clientAlbum.last_viewed_at = new Date().toISOString();
            return null;
        }
        if (name === 'allow_contact_message') return true;
        if (name === 'finish_favorites') {
            const album = view.clientAlbum;
            const count = view.photo_favorites.filter((row) => view.own?.has(row.photo_id)).length;
            if (!album?.favorites_enabled || count === 0) return null;
            const notify = !(Date.parse(album.favorites_done_at) > Date.now() - 10 * 60 * 1000);
            if (notify) album.favorites_done_at = new Date().toISOString();
            return { count, notify };
        }
        if (!view.admin) return undefined;
        if (name === 'set_album_cover') {
            for (const photo of tables.photos) if (photo.album_id === body.p_album_id) photo.is_cover = photo.id === body.p_photo_id;
            return null;
        }
        const rows = {
            set_photo_order: tables.photos,
            set_portfolio_order: [...tables.portfolio_photos, ...tables.portfolio_texts],
            set_about_order: tables.about_photos,
            set_service_order: tables.services,
            set_review_order: tables.reviews,
        }[name];
        if (!rows) return undefined;
        const ids = body.p_ids ?? body.p_photo_ids;
        const changed = rows.filter((row) => ids.includes(row.id));
        for (const row of changed) row.position = ids.indexOf(row.id) + 1;
        return changed.length;
    }

    function handleTable(table, url, request, body) {
        const view = visibleRows(request);
        const { method } = request;
        const mayWrite = view.admin || table === 'photo_favorites';
        if (method !== 'GET' && !mayWrite) return [403, { code: '42501', message: 'geen toegang' }];

        // Bezoekers mogen niet alle kolommen van een album lezen
        const columns = (url.searchParams.get('select') ?? '*').replace(/\w+\([^)]*\)/g, '').split(',').filter(Boolean);
        if (table === 'albums' && !view.admin && [...columns, ...url.searchParams.keys()].some((name) => /^(\*|access_key|expires_at|favorites_enabled|welcome_text|last_viewed_at|favorites_done_at)$/.test(name))) {
            return [401, { code: '42501', message: 'permission denied for table albums' }];
        }

        if (method === 'POST') {
            const added = [];
            for (const values of [body].flat()) {
                const row = { ...DEFAULTS[table](), created_at: new Date().toISOString(), ...values };
                if (table === 'photo_favorites') {
                    if (!view.admin && !view.own.has(row.photo_id)) return [403, { code: '42501', message: 'geen toegang' }];
                    if (tables.photo_favorites.some((other) => other.photo_id === row.photo_id)) return [409, { code: '23505', message: 'bestaat al' }];
                }
                if (table === 'albums' && tables.albums.some((album) => album.slug === row.slug)) return [409, { code: '23505', message: 'slug bestaat al' }];
                // Een tekst met dezelfde key wordt vervangen, zoals bij upsert
                if (table === 'site_texts') tables.site_texts = tables.site_texts.filter((other) => other.key !== row.key);
                tables[table].push(row);
                added.push(row);
            }
            if (!request.headers.prefer?.includes('return=representation')) return [201, null];
            return [201, request.headers.accept?.includes('vnd.pgrst.object') ? added[0] : added];
        }

        let rows = view[table];
        for (const [name, value] of url.searchParams) {
            if (!/^(select|columns|(photos\.)?(order|limit))$/.test(name)) rows = rows.filter((row) => matches(row, name, value));
        }
        if (method === 'PATCH') for (const row of rows) Object.assign(row, body);
        if (method === 'DELETE') {
            const gone = new Set(rows);
            tables[table] = tables[table].filter((row) => !gone.has(row));
            tables.photos = tables.photos.filter((photo) => albumOf(photo));
            const photoIds = new Set(tables.photos.map((photo) => photo.id));
            tables.photo_favorites = tables.photo_favorites.filter((row) => photoIds.has(row.photo_id));
        }

        const order = url.searchParams.get('order');
        if (order) rows = [...rows].sort(compare(order));
        const limit = url.searchParams.get('limit');
        if (limit) rows = rows.slice(0, Number(limit));
        if (url.searchParams.get('select')?.includes('photos(count)')) {
            rows = rows.map((album) => ({ ...album, photos: [{ count: tables.photos.filter((p) => p.album_id === album.id).length }] }));
        }
        if (url.searchParams.get('select')?.includes('photos(id')) {
            // Alleen de omslag van elk album
            rows = rows.map((album) => {
                const photos = tables.photos.filter((p) => p.album_id === album.id).sort(inOrder);
                return { ...album, photos: [photos.find((p) => p.is_cover) ?? photos[0]].filter(Boolean) };
            });
        }
        if (request.headers.accept?.includes('vnd.pgrst.object')) {
            return rows.length === 1 ? [200, rows[0]] : [406, { code: 'PGRST116', message: 'geen of meer dan één rij', details: `The result contains ${rows.length} rows` }];
        }
        return [200, rows];
    }

    function handleAuth(path, url, request) {
        if (path === 'token' && url.searchParams.get('grant_type') !== 'pkce') return [200, newSession()]; // Elke login is goed
        if (path === 'user') return visibleRows(request).admin ? [200, USER] : [401, { code: 'no_authorization', message: 'niet ingelogd' }];
        if (path === 'logout') return [204, null];
        if (path === 'recover') return [200, {}];
        return [400, { code: 'demo', message: 'niet beschikbaar in de demo' }];
    }

    async function getFile(variant, key) {
        const name = `${variant}/${key}`;
        if (!files.has(name)) {
            const picture = pictureByKey.get(key);
            if (!picture || !SIZES[variant]) return null;
            const { width, height } = picture.area;
            const longest = SIZES[variant];
            files.set(
                name,
                sharp(picture.path)
                    .autoOrient()
                    .extract(picture.area)
                    .resize(width >= height ? { width: longest, withoutEnlargement: true } : { height: longest, withoutEnlargement: true })
                    .jpeg({ quality: 85 })
                    .toBuffer(),
            );
        }
        return files.get(name);
    }

    async function handleFile(path, url, request, raw) {
        if (request.method === 'POST') {
            for (const [, name] of raw.toString().matchAll(/<Key>(.*?)<\/Key>/g)) files.set(name, null);
            return [200, '<DeleteResult/>', { 'Content-Type': 'application/xml' }];
        }
        if (request.method === 'PUT') {
            files.set(path, raw);
            return [200, null];
        }
        const [variant, ...key] = path.split('/');
        const file = await getFile(variant, key.join('/'));
        if (!file) return [404, null];
        const disposition = url.searchParams.get('response-content-disposition');
        return [200, file, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'no-cache', ...(disposition && { 'Content-Disposition': disposition }) }];
    }

    async function handle(request) {
        const url = new URL(request.url, 'http://localhost');
        const chunks = [];
        for await (const chunk of request) chunks.push(chunk);
        const raw = Buffer.concat(chunks);

        const [, area, ...rest] = decodeURIComponent(url.pathname).split('/');
        if (area === 'files') return handleFile(rest.join('/'), url, request, raw);

        const body = raw.length > 0 ? JSON.parse(raw) : {};
        const [, name, fn] = rest; // Zonder "v1"
        if (area === 'auth') return handleAuth(name, url, request);
        if (area === 'rest' && name === 'rpc') {
            const result = callFunction(fn, body, visibleRows(request));
            return result === undefined ? [403, { code: '42501', message: 'geen toegang' }] : [200, result];
        }
        if (area === 'rest' && Object.hasOwn(DEFAULTS, name)) return handleTable(name, url, request, body);
        return [404, { code: 'demo', message: 'niet beschikbaar in de demo' }];
    }

    const server = createServer(async (request, response) => {
        const cors = {
            'Access-Control-Allow-Origin': request.headers.origin ?? '*',
            'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE',
            'Access-Control-Allow-Headers': request.headers['access-control-request-headers'] ?? '*',
        };
        let result;
        try {
            result = request.method === 'OPTIONS' ? [204, null] : await handle(request);
        } catch (error) {
            console.error('Demo:', error);
            result = [500, { code: 'demo', message: error.message }];
        }
        const [status, content, headers = { 'Content-Type': 'application/json' }] = result;
        response.writeHead(status, { ...cors, ...headers });
        const isJson = headers['Content-Type'] === 'application/json';
        // Een lege uitkomst van een databasefunctie is "null", andere lege antwoorden hebben geen inhoud
        if (isJson && content !== null) response.end(JSON.stringify(content));
        else response.end(content ?? undefined);
    });
    // Alleen bereikbaar vanaf deze computer
    await new Promise((resolve, reject) => server.once('error', reject).listen(port, '127.0.0.1', resolve));
    return tables.albums;
}
