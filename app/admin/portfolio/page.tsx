'use client';

import AdminPage from '@/components/admin/AdminPage';
import PhotoOrder from '@/components/admin/PhotoOrder';
import PortfolioTexts, { type PortfolioText } from '@/components/admin/PortfolioTexts';
import StarToggle from '@/components/admin/StarToggle';
import SitePhotoList, { loadSitePhotos, type SitePhoto } from '@/components/admin/SitePhotoList';
import { inPortfolioOrder, PORTFOLIO } from '@/lib/portfolio';
import { supabase } from '@/lib/supabase-browser';
import { useAdminData } from '@/lib/use-admin-data';

interface Portfolio {
    photos: SitePhoto[];
    stars: string[]; // Id's van de foto's die groot staan
    texts: (PortfolioText & { position: number | null; created_at: string })[];
}

const EMPTY: Portfolio = { photos: [], stars: [], texts: [] };

async function load(): Promise<Portfolio | null> {
    const [photos, { data: stars }, { data: texts }] = await Promise.all([
        loadSitePhotos(PORTFOLIO),
        supabase.from('portfolio_photos').select('id').eq('featured', true),
        supabase.from('portfolio_texts').select('id, title, body, position, created_at'),
    ]);
    return photos && stars && texts && { photos, stars: stars.map(({ id }) => id), texts: inPortfolioOrder(texts) };
}

export default function PortfolioPage() {
    const { data, status, busy, message, refresh, run } = useAdminData(load, EMPTY);
    const { photos, stars, texts } = data;

    const setStar = (id: string, featured: boolean) =>
        run(
            async () => {
                const { data: rows, error } = await supabase
                    .from('portfolio_photos')
                    .update({ featured })
                    .eq('id', id)
                    .select('id');
                if (error) throw error;
                if (rows.length === 0) throw new Error('foto niet gevonden of geen toegang');
            },
            featured ? 'Deze foto staat nu groot op de homepagina.' : 'Deze foto staat weer gewoon op de homepagina.',
        );

    // Foto's en teksten door elkaar, zoals ze op de site staan
    const items = inPortfolioOrder([
        ...photos,
        ...texts.map((text) => ({ ...text, thumb: null, resized: true, text: text.title || text.body })),
    ]);

    return (
        <AdminPage
            title="Portfoliofoto's en teksten"
            intro="Deze foto's en teksten staan op de homepagina, los van je albums. Wijzigingen zijn meteen zichtbaar."
            status={status}
            message={message}
        >
            {items.length > 1 && (
                <section className="bg-neutral-900 p-6 rounded-xl border border-neutral-800 space-y-6">
                    <div>
                        <h2 className="text-xl font-semibold text-white">Volgorde</h2>
                        <p className="text-sm text-neutral-400 mt-1">
                            Zet foto&apos;s en teksten samen in de volgorde die je wilt. Naast een grote foto komt wat er in de
                            volgorde vlak voor of na staat.
                        </p>
                    </div>
                    <PhotoOrder albumId={PORTFOLIO} photos={items} disabled={busy} onSaved={refresh} />
                </section>
            )}
            <SitePhotoList
                folder={PORTFOLIO}
                photos={photos}
                disabled={busy}
                empty="Nog geen portfoliofoto's. Teksten verschijnen pas op de homepagina als er foto's zijn."
                onUploaded={refresh}
                options={(photo, number) => (
                    <StarToggle
                        number={number}
                        active={stars.includes(photo.id)}
                        disabled={busy}
                        onToggle={() => setStar(photo.id, !stars.includes(photo.id))}
                    />
                )}
                run={run}
            />
            <PortfolioTexts texts={texts} disabled={busy} run={run} />
        </AdminPage>
    );
}
