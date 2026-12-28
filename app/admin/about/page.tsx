'use client';

import AdminPage from '@/components/admin/AdminPage';
import PhotoOrder from '@/components/admin/PhotoOrder';
import SitePhotoList, { loadSitePhotos, type SitePhoto } from '@/components/admin/SitePhotoList';
import SiteTextForm, { loadSiteTextRows } from '@/components/admin/SiteTextForm';
import { ABOUT } from '@/lib/portfolio';
import { TEXT_GROUPS, withDefaults, type SiteTexts } from '@/lib/site-texts';
import { useAdminData } from '@/lib/use-admin-data';

const GROUP = TEXT_GROUPS.find((group) => group.id === 'about')!;
const EMPTY: { photos: SitePhoto[]; texts: SiteTexts } = { photos: [], texts: withDefaults(null) };

async function load() {
    const [photos, rows] = await Promise.all([loadSitePhotos(ABOUT), loadSiteTextRows()]);
    return photos && rows && { photos, texts: withDefaults(rows) };
}

export default function AboutAdminPage() {
    const { data, status, busy, message, refresh, run } = useAdminData(load, EMPTY);

    return (
        <AdminPage
            title="Over mij"
            intro="De tekst en foto's van de pagina Over mij. Wijzigingen zijn meteen zichtbaar."
            status={status}
            message={message}
        >
            <SiteTextForm group={GROUP} texts={data.texts} />
            {data.photos.length > 1 && (
                <section className="bg-neutral-900 p-6 rounded-xl border border-neutral-800 space-y-6">
                    <h2 className="text-xl font-semibold text-white">Volgorde</h2>
                    <PhotoOrder albumId={ABOUT} photos={data.photos} disabled={busy} onSaved={refresh} />
                </section>
            )}
            <SitePhotoList
                folder={ABOUT}
                photos={data.photos}
                disabled={busy}
                empty="Nog geen foto's. De pagina toont dan alleen de tekst."
                onUploaded={refresh}
                run={run}
            />
        </AdminPage>
    );
}
