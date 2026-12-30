// src/app/contact/page.tsx
import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import ContactForm from '@/components/ContactForm';
import Footer from '@/components/Footer';
import Navbar from '@/components/Navbar';
import { CONTACT_EMAIL, canSendEmail } from '@/lib/email';
import { instagramProfile } from '@/lib/instagram';
import { siteTexts } from '@/lib/load-site-texts';
import { showPrivacyLink } from '@/lib/privacy';
import { supabase } from '@/lib/supabase';

export async function generateMetadata(): Promise<Metadata> {
    const texts = await siteTexts();
    return {
        title: texts.contact_title,
        description: texts.contact_description,
        alternates: { canonical: '/contact' },
    };
}

// De diensten om uit te kiezen. Lukt dat niet, dan werkt het formulier zonder die keuze.
async function loadServices() {
    const { data, error } = await supabase
        .from('services')
        .select('title, is_extra')
        .order('position', { ascending: true, nullsFirst: true })
        .order('created_at', { ascending: false });
    if (error) console.error('Fout bij ophalen diensten voor contact:', error.message);
    const titles = (extra: boolean) => data?.filter(({ is_extra }) => is_extra === extra).map(({ title }): string => title) ?? [];
    return { packages: titles(false), extras: titles(true) };
}

export default async function ContactPage({ searchParams }: PageProps<'/contact'>) {
    // Per bezoek bekijken of e-mail is ingesteld, niet eenmalig tijdens het bouwen
    await connection();
    const [texts, { packages, extras }, { pakket }] = await Promise.all([siteTexts(), loadServices(), searchParams]);
    const instagram = instagramProfile(texts.instagram);

    return (
        <div className="site min-h-screen bg-neutral-950 text-neutral-100">
            <Navbar />

            <main className="max-w-3xl mx-auto px-6 py-16">
                <h1 className="text-3xl md:text-4xl text-white mb-6">{texts.contact_title}</h1>
                {texts.contact_intro && (
                    <p className="text-lg text-neutral-200 mb-8 whitespace-pre-line break-words">{texts.contact_intro}</p>
                )}

                <ContactForm
                    email={CONTACT_EMAIL}
                    canSend={canSendEmail()}
                    privacyLink={showPrivacyLink(texts)}
                    packages={packages}
                    extras={extras}
                    // Alleen een pakket dat bestaat, zodat een link geen eigen tekst in het formulier kan zetten
                    chosenPackage={packages.find((title) => title === pakket)}
                />

                <p className="mt-6 text-sm text-neutral-400">
                    Liever rechtstreeks mailen?{' '}
                    <a href={`mailto:${CONTACT_EMAIL}`} className="text-white underline underline-offset-4">
                        {CONTACT_EMAIL}
                    </a>
                </p>

                {instagram && (
                    <p className="mt-2 text-sm text-neutral-400">
                        Of volg me op Instagram:{' '}
                        <a
                            href={instagram.url}
                            target="_blank"
                            rel="noopener"
                            className="text-white underline underline-offset-4"
                        >
                            @{instagram.name}
                        </a>
                    </p>
                )}

                {/* Hoe de link werkt: Terug naar home */}
                <div className="mt-8">
                    <Link
                        href="/"
                        className="text-sm text-neutral-400 hover:text-white transition-colors underline underline-offset-4"
                    >
                        &larr; Terug naar het portfolio
                    </Link>
                </div>
            </main>

            <Footer />
        </div>
    );
}