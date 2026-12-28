import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

// Client met de sessie van de ingelogde gebruiker, voor routes onder /admin.
// proxy.ts vernieuwt de sessie al, dus hier hoeven geen cookies te worden opgeslagen.
export async function supabaseForUser() {
    const store = await cookies();
    return createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        { cookies: { getAll: () => store.getAll(), setAll: () => {} } },
    );
}
