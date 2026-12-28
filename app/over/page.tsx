import type { Metadata } from 'next';
import Link from 'next/link';
import Footer from '@/components/Footer';
import Navbar from '@/components/Navbar';

export const metadata: Metadata = {
    title: 'Over mij',
    description: 'XK Media fotografeert landschappen, urban scènes en portretten.',
    alternates: { canonical: '/over' },
};

export default function AboutPage() {
    return (
        <div className="min-h-screen bg-neutral-950 text-neutral-100">
            <Navbar />

            <main className="max-w-3xl mx-auto px-6 py-16">
                <h1 className="text-3xl font-bold text-white mb-6">Over mij</h1>
                <div className="space-y-4 text-neutral-400 leading-relaxed">
                    <p>
                        Welkom bij XK Media. Ik fotografeer landschappen, urban scènes en portretten. In mijn portfolio
                        vind je een selectie van mijn openbare werk.
                    </p>
                    <p>
                        Heb je een shoot laten doen? Dan bekijk je jouw foto&apos;s in een eigen privéalbum, via de
                        persoonlijke link die je van mij krijgt.
                    </p>
                </div>

                <div className="mt-10 flex flex-wrap gap-4">
                    <Link
                        href="/contact"
                        className="px-5 py-3 bg-white text-neutral-950 font-semibold rounded-lg hover:bg-neutral-200 transition-colors"
                    >
                        Neem contact op
                    </Link>
                    <Link
                        href="/"
                        className="px-5 py-3 bg-neutral-900 border border-neutral-800 rounded-lg hover:bg-neutral-800 transition-colors"
                    >
                        Bekijk het portfolio
                    </Link>
                </div>
            </main>

            <Footer />
        </div>
    );
}
