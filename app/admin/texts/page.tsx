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

// De teksten die geen eigen beheerpagina hebben. De andere staan bij Homepagina, Over mij, Diensten en Reviews.
const GROUPS = TEXT_GROUPS.filter(({ id }) => ['contact', 'menu', 'albums', 'privacy'].includes(id));

export default function TextsPage() {
    const { data: texts, status } = useAdminData(load, EMPTY);

    return (
        <AdminPage
            title="Overige teksten"
            intro="Contact, menu, voettekst, albumpagina's en privacy. Sla elk blok apart op; wijzigingen zijn meteen zichtbaar."
            status={status}
        >
            {GROUPS.map((group) => (
                <SiteTextForm key={group.id} group={group} texts={texts} />
            ))}
        </AdminPage>
    );
}
