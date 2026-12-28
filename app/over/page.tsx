import type { Metadata } from 'next';
import Link from 'next/link';
import Footer from '@/components/Footer';
import Navbar from '@/components/Navbar';
import PhotoGallery from '@/components/PhotoGallery';
import { siteTexts } from '@/lib/load-site-texts';
import { photoLinks } from '@/lib/photo-links';
import { supabase } from '@/lib/supabase';

export async function generateMetadata(): Promise<Metadata> {
    const texts = await siteTexts();
    return {
        title: texts.about_title,
        description: texts.about_description,
        alternates: { canonical: '/over' },
    };
}

// De foto's uit het dashboard. Lukt het laden niet, dan toont de pagina alleen de tekst.
async function aboutPhotos() {
    try {
        const { data, error } = await supabase
            .from('about_photos')
            .select('id, storage_key, width, height, description')
            .order('position', { ascending: true, nullsFirst: true })
            .order('created_at', { ascending: false });
        if (error) throw error;
        return await photoLinks(supabase, data.map((row) => ({ ...row, image_url: null })));
    } catch (error) {
        const reason = error && typeof error === 'object' && 'message' in error ? error.message : 'onbekende fout';
        console.error("Fout bij ophalen foto's van Over mij:", reason);
        return [];
    }
}

export default async function AboutPage() {
    const texts = await siteTexts();
    const photos = await aboutPhotos();

    return (
        <div className="min-h-screen bg-neutral-950 text-neutral-100">
            <Navbar />

            <main className="max-w-3xl mx-auto px-6 py-16">
                <h1 className="text-3xl font-bold text-white mb-6">{texts.about_title}</h1>
                <div className="space-y-4 text-neutral-400 leading-relaxed">
                    {texts.about_text.split(/\n\s*\n/).map((paragraph, index) => (
                        <p key={index} className="whitespace-pre-line break-words">{paragraph}</p>
                    ))}
                </div>

                {photos.length > 0 && (
                    <div className="mt-10">
                        <PhotoGallery title={texts.about_title} photos={photos} narrow />
                    </div>
                )}

                <div className="mt-10 flex flex-wrap gap-4">
                    <Link
                        href="/contact"
                        className="px-5 py-3 bg-white text-neutral-950 font-semibold rounded-lg hover:bg-neutral-200 transition-colors"
                    >
                        {texts.button_contact}
                    </Link>
                    <Link
                        href="/"
                        className="px-5 py-3 bg-neutral-900 border border-neutral-800 rounded-lg hover:bg-neutral-800 transition-colors"
                    >
                        {texts.button_portfolio}
                    </Link>
                </div>
            </main>

            <Footer />
        </div>
    );
}
