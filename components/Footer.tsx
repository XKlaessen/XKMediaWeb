import Link from 'next/link';
import { connection } from 'next/server';
import { showPrivacyLink } from '@/lib/privacy';

export default async function Footer() {
    await connection(); // Anders blijft op vaste pagina's het jaar van de laatste publicatie staan

    return (
        <footer className="border-t border-neutral-900 mt-28 py-12 text-center text-sm text-neutral-500">
            <p>&copy; {new Date().getFullYear()} XK Media. Alle rechten voorbehouden.</p>
            {showPrivacyLink && (
                <p className="mt-2">
                    <Link href="/privacy" className="underline underline-offset-4 hover:text-white transition-colors">
                        Privacy
                    </Link>
                </p>
            )}
        </footer>
    );
}
