import 'server-only';
import { cache } from 'react';
import { connection } from 'next/server';
import { siteTexts } from '@/lib/load-site-texts';
import { photoLinks } from '@/lib/photo-links';
import { inPortfolioOrder, openingPhoto } from '@/lib/portfolio';
import { supabase } from '@/lib/supabase';

// De foto's en teksten van de homepagina, één keer opgehaald per bezoek. De openingsfoto staat apart.
export const loadPortfolio = cache(async () => {
    // Bij elk bezoek, zodat wijzigingen meteen zichtbaar zijn
    await connection();
    try {
        const [photoRows, textRows, { home_photo }] = await Promise.all([
            supabase.from('portfolio_photos').select('id, storage_key, width, height, description, featured, position, created_at'),
            supabase.from('portfolio_texts').select('id, title, body, position, created_at'),
            siteTexts(),
        ]);
        if (photoRows.error) throw photoRows.error;
        // Zonder teksten zijn de foto's nog altijd het tonen waard
        if (textRows.error) console.error('Fout bij ophalen portfolioteksten:', textRows.error.message);

        const rows = inPortfolioOrder(photoRows.data);
        const featured = new Set(rows.filter((row) => row.featured).map((row) => row.id));
        const links = await photoLinks(supabase, rows.map((row) => ({ ...row, image_url: null })));
        const all = links.map((link) => ({ ...link, featured: featured.has(link.id) }));
        const openingId = openingPhoto(rows, home_photo)?.id;
        const opening = all.find(({ id }) => id === openingId);
        const photos = all.filter((photo) => photo !== opening);

        // Bij elke tekst hoort het aantal foto's dat ervoor komt
        const photoIds = new Set(rows.map((row) => row.id));
        if (opening) photoIds.delete(opening.id);
        let after = 0;
        const texts = inPortfolioOrder([...photoRows.data, ...(textRows.data ?? [])]).flatMap((item) => {
            if (photoIds.has(item.id)) after++;
            return 'body' in item ? [{ id: item.id, title: item.title, body: item.body, after }] : [];
        });
        return { opening, photos, texts };
    } catch (error) {
        const reason = error && typeof error === 'object' && 'message' in error ? error.message : 'onbekende fout';
        console.error("Fout bij ophalen portfoliofoto's:", reason);
        return { opening: undefined, photos: [], texts: [] };
    }
});
