// src/lib/supabase.ts
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

// Client voor een klantenlink (?key=...): stuurt de sleutel mee, zodat de databaseregels
// het bijbehorende privéalbum vrijgeven. Zonder geldige sleutel zie je alleen openbare albums.
export function supabaseForAlbumKey(key: string | string[] | undefined) {
    if (typeof key !== 'string' || !UUID.test(key)) return supabase;

    return createClient(supabaseUrl, supabaseAnonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
        global: { headers: { 'x-album-key': key.toLowerCase() } },
    });
}
