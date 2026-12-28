import { createServerClient } from '@supabase/ssr';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export async function proxy(request: NextRequest) {
    let response = NextResponse.next({ request });

    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll: () => request.cookies.getAll(),
                setAll(cookiesToSet, headers) {
                    // Geef een vernieuwde sessie door aan zowel de pagina als de browser
                    cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
                    response = NextResponse.next({ request });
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

    // getUser() laat Supabase het token controleren; een nagemaakte cookie werkt dus niet
    const { data: { user } } = await supabase.auth.getUser();

    // Wie zijn wachtwoord kwijt is, kan niet inloggen en moet dus ook hierbij kunnen
    const isPublicPage = ['/admin/login', '/admin/forgot-password'].includes(request.nextUrl.pathname);
    if (!user && !isPublicPage) {
        const redirect = NextResponse.redirect(new URL('/admin/login', request.url));
        // Neem cookiewijzigingen mee, zodat een verlopen sessie ook echt wordt gewist
        response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
        return redirect;
    }

    return response;
}

export const config = {
    matcher: '/admin/:path*',
};
