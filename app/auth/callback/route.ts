import { createServerClient } from '@supabase/ssr';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Bewust een relatief adres: achter de proxy van Netlify kan request.url een andere host
// bevatten. De bestemmingen staan vast en komen nooit uit de link zelf.
function redirectTo(path: '/admin/password' | '/admin/forgot-password?link=ongeldig') {
    return new NextResponse(null, {
        status: 303,
        headers: { Location: path, 'Cache-Control': 'private, no-store' },
    });
}

// De link uit de herstelmail komt hier uit. Dit is een route en geen pagina, zodat alleen
// de server de eenmalige code inwisselt en de browserclient dat niet ook probeert.
export async function GET(request: NextRequest) {
    const code = request.nextUrl.searchParams.get('code');
    if (!code) return redirectTo('/admin/forgot-password?link=ongeldig');

    const response = redirectTo('/admin/password');

    // Eigen client: die uit lib/supabase-server.ts kan geen sessie opslaan
    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll: () => request.cookies.getAll(),
                setAll(cookiesToSet, headers) {
                    cookiesToSet.forEach(({ name, value, options }) =>
                        response.cookies.set(name, value, options),
                    );
                    Object.entries(headers).forEach(([name, value]) =>
                        response.headers.set(name, value),
                    );
                },
            },
        },
    );

    // Lukt alleen met de cookie uit de browser waarin de mail is aangevraagd
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    return error ? redirectTo('/admin/forgot-password?link=ongeldig') : response;
}
