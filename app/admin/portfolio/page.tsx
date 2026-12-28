'use client';

import AdminPage from '@/components/admin/AdminPage';
import PhotoOrder from '@/components/admin/PhotoOrder';
import PortfolioTexts, { type PortfolioText } from '@/components/admin/PortfolioTexts';
import SitePhotoList, { loadSitePhotos, type SitePhoto } from '@/components/admin/SitePhotoList';
import { inPortfolioOrder, PORTFOLIO } from '@/lib/portfolio';
import { supabase } from '@/lib/supabase-browser';
import { useAdminData } from '@/lib/use-admin-data';

interface Portfolio {
    photos: SitePhoto[];
    texts: (PortfolioText & { position: number | null; created_at: string })[];
}

const EMPTY: Portfolio = { photos: [], texts: [] };

async function load(): Promise<Portfolio | null> {
    const [photos, { data: texts }] = await Promise.all([
        loadSitePhotos(PORTFOLIO),
        supabase.from('portfolio_texts').select('id, title, body, position, created_at'),
    ]);
    return photos && texts && { photos, texts: inPortfolioOrder(texts) };
}

export default function PortfolioPage() {
    const { data, status, busy, message, refresh, run } = useAdminData(load, EMPTY);
    const { photos, texts } = data;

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
                            Zet foto&apos;s en teksten samen in de volgorde die je wilt.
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
                run={run}
            />
            <PortfolioTexts texts={texts} disabled={busy} run={run} />
        </AdminPage>
    );
}
