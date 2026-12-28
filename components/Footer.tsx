import Link from 'next/link';
import { siteTexts } from '@/lib/load-site-texts';
import { showPrivacyLink } from '@/lib/privacy';

export default async function Footer() {
    const texts = await siteTexts();

    return (
        <footer className="border-t border-neutral-900 mt-28 py-12 text-center text-sm text-neutral-500">
            <p>&copy; {new Date().getFullYear()} {texts.footer_text}</p>
            {showPrivacyLink(texts) && (
                <p className="mt-2">
                    <Link href="/privacy" className="underline underline-offset-4 hover:text-white transition-colors">
                        Privacy
                    </Link>
                </p>
            )}
        </footer>
    );
}
