'use client';

import AdminPage from '@/components/admin/AdminPage';
import SiteTextForm, { loadSiteTextRows } from '@/components/admin/SiteTextForm';
import { TEXT_GROUPS, withDefaults } from '@/lib/site-texts';
import { useAdminData } from '@/lib/use-admin-data';

const load = async () => {
    const rows = await loadSiteTextRows();
    return rows && withDefaults(rows);
};
const EMPTY = withDefaults(null);

export default function TextsPage() {
    const { data: texts, status } = useAdminData(load, EMPTY);

    return (
        <AdminPage
            title="Teksten van de site"
            intro="De vaste teksten per pagina. Sla elk blok apart op; wijzigingen zijn meteen zichtbaar."
            status={status}
        >
            {TEXT_GROUPS.map((group) => (
                <SiteTextForm key={group.id} group={group} texts={texts} />
            ))}
        </AdminPage>
    );
}
