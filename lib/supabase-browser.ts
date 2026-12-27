// Supabase-client voor client components die een ingelogde gebruiker nodig hebben (admin).
// Bewaart de sessie in cookies, zodat proxy.ts die op de server kan controleren.
import { createBrowserClient } from '@supabase/ssr';

export const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
);
