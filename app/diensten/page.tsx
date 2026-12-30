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

// Drie diensten per rij. Wat overblijft, vult samen de laatste rij.
function cardWidth(index: number, total: number) {
    const rest = total % 3;
    if (index < total - rest) return 'md:col-span-2';
    return rest === 1 ? 'md:col-span-6' : 'md:col-span-3';
}

export default async function ServicesPage() {
    // Haal de diensten op bij elk bezoek, zodat wijzigingen meteen zichtbaar zijn
    await connection();

    const { data: services, error } = await supabase
        .from('services')
        .select('id, title, body, price, is_extra')
        .order('position', { ascending: true, nullsFirst: true })
        .order('created_at', { ascending: false });

    // Bij een storing geen 404: de pagina bestaat dan misschien wel
    if (error) console.error('Fout bij ophalen diensten:', error.message);
    else if (services.length === 0) notFound();

    const texts = await siteTexts();
    // De eerste alinea staat boven de diensten, de rest (zoals verplaatsing) eronder
    const [intro, ...details] = texts.services_intro.split(/\n\s*\n/);

    return (
        <div className="site min-h-screen bg-neutral-950 text-neutral-100">
            <Navbar />

            <main className="max-w-7xl mx-auto px-6 py-16">
                <h1 className="text-3xl md:text-4xl text-white mb-8">{texts.services_title}</h1>
                {intro && (
                    <p className="max-w-3xl mb-12 text-lg text-neutral-200 leading-relaxed whitespace-pre-line break-words">{intro}</p>
                )}

                {services ? (
                    <div className="grid gap-6 md:grid-cols-6">
                        {services.map((service, index) => (
                            <section key={service.id} className={`${cardWidth(index, services.length)} ${service.is_extra ? '' : 'frame frame-hover group'} relative flex flex-col min-w-0 rounded-xl bg-neutral-900 border border-neutral-800 p-8 break-words`}>
                                <h2 className="text-xl text-white">{service.title}</h2>
                                {service.price && <p className="title-font mt-3 text-3xl">{service.price}</p>}
                                <p className="mt-5 text-neutral-200 leading-relaxed whitespace-pre-line">{service.body}</p>
                                {/* Een extra kies je in het formulier, bij een pakket */}
                                {!service.is_extra && (
                                    <div className="mt-auto pt-8">
                                        {/* De link vult het hele vak, zodat je overal kunt klikken */}
                                        <Link
                                            href={`/contact?${new URLSearchParams({ pakket: service.title })}`}
                                            aria-label={`${texts.button_service}: ${service.title}`}
                                            className="btn px-5 py-3 after:absolute after:inset-0"
                                        >
                                            {texts.button_service}
                                        </Link>
                                    </div>
                                )}
                            </section>
                        ))}
                    </div>
                ) : (
                    <p className="text-neutral-400">De diensten konden niet worden geladen. Probeer het later opnieuw.</p>
                )}

                {details.length > 0 && (
                    <div className="max-w-3xl mt-12 space-y-4 text-lg text-neutral-200 leading-relaxed">
                        {details.map((paragraph, index) => (
                            <p key={index} className="whitespace-pre-line break-words">{paragraph}</p>
                        ))}
                    </div>
                )}

                <div className="mt-10">
                    <Link
                        href="/contact"
                        className="btn px-5 py-3"
                    >
                        {texts.button_contact}
                    </Link>
                </div>
            </main>

            <Footer />
        </div>
    );
}
