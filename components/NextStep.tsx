import Link from 'next/link';
import { siteTexts } from '@/lib/load-site-texts';

// Einde van een pagina met foto's: van kijken naar boeken. children: een extra link naast de knop.
export default async function NextStep({ children }: { children?: React.ReactNode }) {
    const texts = await siteTexts();
    return (
        <section aria-label={texts.button_contact} className="mt-24">
            {texts.next_step && <h2 className="text-3xl text-white mb-6 break-words">{texts.next_step}</h2>}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
                <Link href="/contact" className="btn px-6 py-3">
                    {texts.button_contact}
                </Link>
                {children}
            </div>
        </section>
    );
}
