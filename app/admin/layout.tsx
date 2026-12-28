import type { Metadata } from 'next';

// De beheerpagina's horen niet in zoekmachines
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    return children;
}
