// Start de website met voorbeeldinhoud op http://localhost:3001. Zie docs/demo.md.
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { startServer } from './server.mjs';

const SITE_PORT = 3001;
const DATA_PORT = 4010;
const data = `http://127.0.0.1:${DATA_PORT}`;

const albums = await startServer(DATA_PORT);

// Deze waarden gaan voor op .env.local, dus de demo bereikt de echte database en opslag niet
const env = {
    ...process.env,
    NEXT_PUBLIC_SUPABASE_URL: data,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: 'demo',
    R2_ENDPOINT: data,
    R2_BUCKET: 'files',
    R2_ACCOUNT_ID: 'demo',
    R2_ACCESS_KEY_ID: 'demo',
    R2_SECRET_ACCESS_KEY: 'demo',
    RESEND_API_KEY: '',
    CONTACT_FROM: '',
};

const site = `http://localhost:${SITE_PORT}`;
console.log(`\nDemo met voorbeeldinhoud: ${site}`);
for (const album of albums) {
    if (!album.is_public) console.log(`  ${album.title}: ${site}/albums/${album.slug}?key=${album.access_key}`);
}
console.log(`  Dashboard: ${site}/admin/login (elk e-mailadres en wachtwoord werkt)\n`);

const next = join(import.meta.dirname, '../node_modules/next/dist/bin/next');
const child = spawn(process.execPath, [next, 'dev', '-p', String(SITE_PORT)], { env, stdio: 'inherit' });
child.on('exit', (code) => process.exit(code ?? 0));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
