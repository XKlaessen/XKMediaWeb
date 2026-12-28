'use client';

import SiteTextForm, { loadSiteTextRows } from '@/components/admin/SiteTextForm';
import { TEXT_GROUPS, withDefaults } from '@/lib/site-texts';
import { useAdminData } from '@/lib/use-admin-data';

const load = async () => {
    const rows = await loadSiteTextRows();
    return rows && withDefaults(rows);
};
const EMPTY = withDefaults(null);

// De vaste teksten van één groep, voor op de beheerpagina waar ze bij horen
export default function SiteTextSection({ groupId }: { groupId: (typeof TEXT_GROUPS)[number]['id'] }) {
    const { data: texts, status } = useAdminData(load, EMPTY);
    if (status === 'loading') return null;
    if (status === 'failed') {
        return <p className="text-sm text-neutral-400">De teksten konden niet worden geladen. Vernieuw de pagina.</p>;
    }
    return <SiteTextForm group={TEXT_GROUPS.find((group) => group.id === groupId)!} texts={texts} />;
}
