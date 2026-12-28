import 'server-only';
import { cache } from 'react';
import { connection } from 'next/server';
import { withDefaults } from '@/lib/site-texts';
import { supabase } from '@/lib/supabase';

// De teksten uit het dashboard, één keer opgehaald per bezoek. Lukt dat niet, dan gelden de standaardteksten.
export const siteTexts = cache(async () => {
    await connection(); // Bij elk bezoek, zodat wijzigingen meteen zichtbaar zijn
    const { data, error } = await supabase
        .from('site_texts')
        .select('key, value')
        // Het menu en de voettekst staan op elke pagina en mogen die bij een storing niet lang ophouden
        .abortSignal(AbortSignal.timeout(2000));
    if (error) console.error('Fout bij ophalen teksten van de site:', error.message);
    return withDefaults(data);
});
