import { connection } from 'next/server';
import PhotoGallery from '@/components/PhotoGallery';
import { photoLinks } from '@/lib/photo-links';
import { inPortfolioOrder } from '@/lib/portfolio';
import { supabase } from '@/lib/supabase';

async function loadPortfolio() {
    try {
        const [photoRows, textRows] = await Promise.all([
            supabase.from('portfolio_photos').select('id, storage_key, width, height, position, created_at'),
            supabase.from('portfolio_texts').select('id, title, body, position, created_at'),
        ]);
        if (photoRows.error) throw photoRows.error;
        // Zonder teksten zijn de foto's nog altijd het tonen waard
        if (textRows.error) console.error('Fout bij ophalen portfolioteksten:', textRows.error.message);

        const rows = inPortfolioOrder(photoRows.data);
        const ratios = new Map(rows.map((row) => [row.id, row.width / row.height]));
        const links = await photoLinks(supabase, rows.map((row) => ({ ...row, image_url: null })), true);

        // Bij elke tekst hoort het aantal foto's dat ervoor komt
        const photoIds = new Set(rows.map((row) => row.id));
        let after = 0;
        const texts = inPortfolioOrder([...photoRows.data, ...(textRows.data ?? [])]).flatMap((item) => {
            if (photoIds.has(item.id)) after++;
            return 'body' in item ? [{ id: item.id, title: item.title, body: item.body, after }] : [];
        });
        return { photos: links.map((link) => ({ ...link, ratio: ratios.get(link.id) })), texts };
    } catch (error) {
        const reason = error && typeof error === 'object' && 'message' in error ? error.message : 'onbekende fout';
        console.error("Fout bij ophalen portfoliofoto's:", reason);
        return { photos: [], texts: [] };
    }
}

// De portfoliofoto's en teksten uit het dashboard. Kan op elke pagina staan; zonder foto's toont dit
// niets, of wat er in empty staat.
export default async function PortfolioPhotos({ empty = null }: { empty?: React.ReactNode }) {
    // Haal alles op bij elk bezoek, zodat wijzigingen meteen zichtbaar zijn
    await connection();

    const { photos, texts } = await loadPortfolio();
    return photos.length > 0 ? <PhotoGallery title="Portfolio" photos={photos} texts={texts} /> : empty;
}
