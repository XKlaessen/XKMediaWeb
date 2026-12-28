import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import Footer from '@/components/Footer';
import Navbar from '@/components/Navbar';
import { siteTexts } from '@/lib/load-site-texts';
import { supabase } from '@/lib/supabase';

export async function generateMetadata(): Promise<Metadata> {
    const texts = await siteTexts();
    return {
        title: texts.services_title,
        description: texts.services_description,
        alternates: { canonical: '/diensten' },
    };
}

export default async function ServicesPage() {
    // Haal de diensten op bij elk bezoek, zodat wijzigingen meteen zichtbaar zijn
    await connection();

    const { data: services, error } = await supabase
        .from('services')
        .select('id, title, body, price')
        .order('position', { ascending: true, nullsFirst: true })
        .order('created_at', { ascending: false });

    // Bij een storing geen 404: de pagina bestaat dan misschien wel
    if (error) console.error('Fout bij ophalen diensten:', error.message);
    else if (services.length === 0) notFound();

    const texts = await siteTexts();

    return (
        <div className="min-h-screen bg-neutral-950 text-neutral-100">
            <Navbar />

            <main className="max-w-3xl mx-auto px-6 py-16">
                <h1 className="text-3xl font-bold text-white mb-6">{texts.services_title}</h1>
                {texts.services_intro && (
                    <p className="mb-10 text-neutral-400 leading-relaxed whitespace-pre-line break-words">{texts.services_intro}</p>
                )}

                {services ? (
                    <div className="space-y-10">
                        {services.map((service) => (
                            <section key={service.id} className="space-y-2 break-words">
                                <h2 className="text-xl font-semibold text-white">{service.title}</h2>
                                {service.price && <p className="text-neutral-300">{service.price}</p>}
                                <p className="text-neutral-400 leading-relaxed whitespace-pre-line">{service.body}</p>
                            </section>
                        ))}
                    </div>
                ) : (
                    <p className="text-neutral-400">De diensten konden niet worden geladen. Probeer het later opnieuw.</p>
                )}

                <div className="mt-10">
                    <Link
                        href="/contact"
                        className="inline-block px-5 py-3 bg-white text-neutral-950 font-semibold rounded-lg hover:bg-neutral-200 transition-colors"
                    >
                        {texts.button_contact}
                    </Link>
                </div>
            </main>

            <Footer />
        </div>
    );
}
