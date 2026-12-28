// src/components/Navbar.tsx
import Link from 'next/link';
import { connection } from 'next/server';
import { siteTexts } from '@/lib/load-site-texts';
import { supabase } from '@/lib/supabase';

async function hasServices() {
    const { data, error } = await supabase
        .from('services')
        .select('id')
        .limit(1)
        // Het menu staat op elke pagina en mag die bij een storing niet lang ophouden
        .abortSignal(AbortSignal.timeout(2000));
    if (error) console.error('Fout bij controleren op diensten:', error.message);
    return Boolean(data?.length);
}

// Alleen te gebruiken in server components, want het menu kijkt zelf in de database
export default async function Navbar() {
    // Bij elk bezoek kijken, zodat de link meteen verschijnt of verdwijnt
    await connection();
    const [showServices, texts] = await Promise.all([hasServices(), siteTexts()]);

    return (
        <header className="sticky top-0 z-50 bg-neutral-950/80 backdrop-blur-md border-b border-neutral-800">
            {/* Met vier links past alles niet naast elkaar op een telefoon; het menu komt dan onder de naam */}
            <div
                className={`max-w-7xl mx-auto px-6 min-h-20 py-3 flex flex-wrap items-center justify-between gap-y-2 ${showServices ? 'gap-x-4' : ''}`}
            >
                {/* Logo / Naam */}
                <Link href="/" className="text-xl font-bold tracking-wider text-white">
                    XKMedia <span className="text-neutral-500"></span>
                </Link>

                {/* Menu links */}
                <nav className="flex flex-wrap items-center gap-x-4 gap-y-2 sm:gap-x-8 text-sm font-medium text-neutral-300">
                    <Link href="/" className="hover:text-white transition-colors">{texts.menu_portfolio}</Link>
                    {showServices && (
                        <Link href="/diensten" className="hover:text-white transition-colors">{texts.menu_services}</Link>
                    )}
                    <Link href="/over" className="hover:text-white transition-colors">{texts.menu_about}</Link>
                    <Link href="/contact" className="hover:text-white transition-colors">{texts.menu_contact}</Link>
                </nav>
            </div>
        </header>
    );
}
