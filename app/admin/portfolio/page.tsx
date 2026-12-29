'use client';

import { useState } from 'react';
import AdminPage from '@/components/admin/AdminPage';
import OpeningButton from '@/components/admin/OpeningButton';
import PhotoOrder from '@/components/admin/PhotoOrder';
import PortfolioPreview, { type PreviewItem } from '@/components/admin/PortfolioPreview';
import PortfolioTexts, { type PortfolioText, type TextValues } from '@/components/admin/PortfolioTexts';
import SiteTextSection from '@/components/admin/SiteTextSection';
import { loadSiteTextRows } from '@/components/admin/SiteTextForm';
import StarToggle from '@/components/admin/StarToggle';
import SitePhotoList, { loadSitePhotos, type SitePhoto } from '@/components/admin/SitePhotoList';
import { inPortfolioOrder, openingPhoto, PORTFOLIO } from '@/lib/portfolio';
import { withDefaults } from '@/lib/site-texts';
import { supabase } from '@/lib/supabase-browser';
import { useAdminData } from '@/lib/use-admin-data';

interface Portfolio {
    photos: SitePhoto[];
    stars: string[]; // Id's van de foto's die groot staan
    chosen: string; // Id van de gekozen openingsfoto, of leeg
    texts: (PortfolioText & { position: number | null; created_at: string })[];
}

const NEW_TEXT = 'new'; // Plaats van een nog niet toegevoegde tekst bij de drafts
const EMPTY: Portfolio = { photos: [], stars: [], chosen: '', texts: [] };

async function load(): Promise<Portfolio | null> {
    const [photos, { data: stars }, { data: texts }, siteTexts] = await Promise.all([
        loadSitePhotos(PORTFOLIO),
        supabase.from('portfolio_photos').select('id').eq('featured', true),
        supabase.from('portfolio_texts').select('id, title, body, position, created_at'),
        loadSiteTextRows(),
    ]);
    if (!photos || !stars || !texts || !siteTexts) return null;
    return {
        photos,
        stars: stars.map(({ id }) => id),
        chosen: withDefaults(siteTexts).home_photo,
        texts: inPortfolioOrder(texts),
    };
}

export default function PortfolioPage() {
    const { data, status, busy, message, refresh, run } = useAdminData(load, EMPTY);
    const { photos, stars, chosen, texts } = data;
    const opening = openingPhoto(
        photos.filter(({ thumb }) => thumb).map((photo) => ({ ...photo, featured: stars.includes(photo.id) })),
        chosen,
    );
    // Wat nog niet is opgeslagen, voor het voorbeeld
    const [order, setOrder] = useState<string[] | null>(null);
    const [drafts, setDrafts] = useState<Record<string, TextValues>>({});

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

    const setOpening = (id: string) =>
        run(async () => {
            const { error } = await supabase.from('site_texts').upsert({ key: 'home_photo', value: id });
            if (error) throw error;
        }, 'De homepagina opent nu met deze foto.');

    // Foto's en teksten door elkaar, zoals ze op de site staan
    const items = inPortfolioOrder([
        ...photos,
        ...texts.map((text) => ({ ...text, thumb: null, resized: true, text: text.title || text.body })),
    ]);

    // Het voorbeeld volgt de volgorde en teksten zoals ze nu op het scherm staan
    const place = new Map(order?.map((id, index) => [id, index]));
    const ordered = order ? [...items].sort((a, b) => (place.get(a.id) ?? -1) - (place.get(b.id) ?? -1)) : items;
    const newText = drafts[NEW_TEXT]?.body.trim() ? drafts[NEW_TEXT] : null;
    const preview: PreviewItem[] = [
        ...(newText ? [{ id: NEW_TEXT, ...newText }] : []), // Een nieuwe tekst komt vooraan
        ...ordered.flatMap((item): PreviewItem[] => {
            if ('body' in item) {
                const { title, body } = drafts[item.id] ?? item;
                return [{ id: item.id, title: title.trim(), body: body.trim() }];
            }
            // Een foto zonder bestand staat ook niet op de site, en de openingsfoto staat bovenaan
            if (!item.thumb || item.id === opening?.id) return [];
            const ratio = item.width && item.height ? item.width / item.height : 1;
            return [{ id: item.id, thumb: item.thumb, ratio, featured: stars.includes(item.id) }];
        }),
    ];
    const unsaved =
        newText !== null ||
        ordered.some((item, index) => item.id !== items[index].id) ||
        texts.some(({ id, title, body }) => {
            const draft = drafts[id];
            return draft && (draft.title.trim() !== title || draft.body.trim() !== body);
        });

    return (
        <AdminPage
            title="Homepagina"
            intro="De titel, foto's en teksten van de homepagina. De foto's staan los van je albums. Wijzigingen zijn meteen zichtbaar."
            status={status}
            message={message}
            aside={
                <section
                    aria-labelledby="preview-title"
                    className="bg-neutral-900 p-4 rounded-xl border border-neutral-800 space-y-3"
                >
                    <h2 id="preview-title" className="text-xl font-semibold text-white">
                        Voorbeeld
                    </h2>
                    <p className="text-xs text-neutral-400">
                        {unsaved
                            ? 'Met wijzigingen die nog niet zijn opgeslagen. Bezoekers zien die nog niet.'
                            : 'Zo staat het nu op de homepagina, op een computer.'}
                    </p>
                    <div className="bg-neutral-950 rounded p-3">
                        {photos.length > 0 ? (
                            <PortfolioPreview opening={opening?.thumb ?? undefined} items={preview} />
                        ) : (
                            <p className="text-xs text-neutral-500">Er zijn nog geen foto&apos;s.</p>
                        )}
                    </div>
                </section>
            }
        >
            {items.length > 1 && (
                <section className="bg-neutral-900 p-6 rounded-xl border border-neutral-800 space-y-6">
                    <div>
                        <h2 className="text-xl font-semibold text-white">Volgorde</h2>
                        <p className="text-sm text-neutral-400 mt-1">
                            Zet foto&apos;s en teksten samen in de volgorde die je wilt. Naast een grote foto komt wat er in de
                            volgorde vlak voor of na staat. De openingsfoto staat altijd bovenaan.
                        </p>
                    </div>
                    <PhotoOrder albumId={PORTFOLIO} photos={items} disabled={busy} onSaved={refresh} onOrder={setOrder} />
                </section>
            )}
            <SitePhotoList
                folder={PORTFOLIO}
                photos={photos}
                disabled={busy}
                empty="Nog geen portfoliofoto's. Teksten verschijnen pas op de homepagina als er foto's zijn."
                onUploaded={refresh}
                options={(photo, number) => (
                    <div className="flex flex-wrap gap-2">
                        <OpeningButton
                            number={number}
                            active={photo.id === opening?.id}
                            disabled={busy}
                            onChoose={() => setOpening(photo.id)}
                        />
                        {photo.id !== opening?.id && (
                            <StarToggle
                                number={number}
                                active={stars.includes(photo.id)}
                                disabled={busy}
                                onToggle={() => setStar(photo.id, !stars.includes(photo.id))}
                            />
                        )}
                    </div>
                )}
                run={run}
            />
            <PortfolioTexts
                texts={texts}
                disabled={busy}
                run={run}
                onDraft={(id, values) => setDrafts((current) => ({ ...current, [id ?? NEW_TEXT]: values }))}
            />
            <SiteTextSection groupId="home" />
        </AdminPage>
    );
}
