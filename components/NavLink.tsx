'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

// Link in het menu; de huidige pagina is wit met een lijn eronder. Een album hoort bij het portfolio.
export default function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
    const path = usePathname();
    const isCurrent = path === href;
    const isActive = isCurrent || (href === '/' && path.startsWith('/albums'));

    return (
        <Link
            href={href}
            aria-current={isCurrent ? 'page' : undefined}
            className={`py-3 underline-offset-8 decoration-2 hover:text-white transition-colors ${isActive ? 'text-white underline' : ''}`}
        >
            {children}
        </Link>
    );
}
