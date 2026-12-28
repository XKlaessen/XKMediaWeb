import { connection } from 'next/server';
import PhotoGallery from '@/components/PhotoGallery';
import { photoLinks } from '@/lib/photo-links';
import { PORTFOLIO_TEXTS } from '@/lib/portfolio-texts';
import { supabase } from '@/lib/supabase';

async function portfolioPhotos() {
    try {
        const { data, error } = await supabase
            .from('portfolio_photos')
            .select('id, storage_key, width, height')
            .order('position', { ascending: true, nullsFirst: true })
            .order('created_at', { ascending: false });
        if (error) throw error;

        const ratios = new Map(data.map((row) => [row.id, row.width / row.height]));
        const links = await photoLinks(supabase, data.map((row) => ({ ...row, image_url: null })), true);
        return links.map((link) => ({ ...link, ratio: ratios.get(link.id) }));
    } catch (error) {
        const reason = error && typeof error === 'object' && 'message' in error ? error.message : 'onbekende fout';
        console.error("Fout bij ophalen portfoliofoto's:", reason);
        return [];
    }
}

// De portfoliofoto's uit het dashboard. Kan op elke pagina staan; zonder foto's toont dit
// niets, of wat er in empty staat.
export default async function PortfolioPhotos({ empty = null }: { empty?: React.ReactNode }) {
    // Haal de foto's op bij elk bezoek, zodat wijzigingen meteen zichtbaar zijn
    await connection();

    const photos = await portfolioPhotos();
    return photos.length > 0 ? <PhotoGallery title="Portfolio" photos={photos} texts={PORTFOLIO_TEXTS} /> : empty;
}
