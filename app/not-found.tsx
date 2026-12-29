import type { Metadata } from 'next';
import Link from 'next/link';
import Logo from '@/components/Logo';

export const metadata: Metadata = { title: 'Pagina niet gevonden' };

// Voor een verkeerd adres en voor een klantenlink die niet (meer) werkt. Bewust zonder menu en teksten uit de
// database: robots vragen vaak adressen op die niet bestaan, en zo kost dat de server geen werk.
export default function NotFound() {
    return (
        <div className="site min-h-screen bg-neutral-950 text-neutral-100">
            <main className="max-w-3xl mx-auto px-6 py-16">
                <Link href="/" className="inline-block">
                    <Logo className="h-16 w-auto" />
                </Link>
                <h1 className="mt-16 text-3xl md:text-4xl text-white">Deze pagina bestaat niet (meer)</h1>
                <p className="mt-6 text-lg text-neutral-200 leading-relaxed">
                    Heb je een link naar een privéalbum gekregen? Dan is die misschien verlopen of niet volledig gekopieerd.
                    Stuur me een bericht, dan bezorg ik je een nieuwe.
                </p>
                <div className="mt-10 flex flex-wrap gap-4">
                    <Link href="/contact" className="btn px-5 py-3">
                        Neem contact op
                    </Link>
                    <Link
                        href="/"
                        className="px-5 py-3 bg-neutral-900 border border-neutral-700 font-semibold hover:bg-neutral-800 transition-colors"
                    >
                        Naar de homepagina
                    </Link>
                </div>
            </main>
        </div>
    );
}
