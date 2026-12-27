// src/components/Navbar.tsx
'use client';
import Link from "next/link";
//Link from 'next/link';

export default function Navbar() {
    return (
        <header className="sticky top-0 z-50 bg-neutral-950/80 backdrop-blur-md border-b border-neutral-800">
            <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
                {/* Logo / Naam */}
                <Link href="/" className="text-xl font-bold tracking-wider text-white">
                    XK MEDIA <span className="text-neutral-500"></span>
                </Link>

                {/* Menu links */}
                <nav className="flex items-center gap-4 sm:gap-8 text-sm font-medium text-neutral-300">
                    <Link href="/" className="hover:text-white transition-colors">Portfolio</Link>
                    <Link href="/over" className="hover:text-white transition-colors">Over mij</Link>
                    <Link href="/contact" className="hover:text-white transition-colors">Contact</Link>
                </nav>
            </div>
        </header>
    );
}