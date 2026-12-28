// src/app/contact/page.tsx
import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import ContactForm from '@/components/ContactForm';
import Footer from '@/components/Footer';
import Navbar from '@/components/Navbar';
import { CONTACT_EMAIL, canSendEmail } from '@/lib/email';
import { showPrivacyLink } from '@/lib/privacy';

export const metadata: Metadata = {
    title: 'Contact',
    description: 'Stel je vraag over een shoot of een samenwerking aan XK Media.',
    alternates: { canonical: '/contact' },
};

export default async function ContactPage() {
    // Per bezoek bekijken of e-mail is ingesteld, niet eenmalig tijdens het bouwen
    await connection();

    return (
        <div className="min-h-screen bg-neutral-950 text-neutral-100">
            <Navbar />

            <main className="max-w-3xl mx-auto px-6 py-16">
                <h1 className="text-3xl font-bold text-white mb-4">Contact</h1>
                <p className="text-neutral-400 mb-8">
                    Heb je een vraag over een shoot of wil je samenwerken? Stuur gerust een bericht!
                </p>

                <ContactForm email={CONTACT_EMAIL} canSend={canSendEmail()} privacyLink={showPrivacyLink} />

                <p className="mt-6 text-sm text-neutral-400">
                    Liever rechtstreeks mailen?{' '}
                    <a href={`mailto:${CONTACT_EMAIL}`} className="text-white underline underline-offset-4">
                        {CONTACT_EMAIL}
                    </a>
                </p>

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