import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    // Andere sites mogen deze site niet in een kader tonen, en krijgen bij een klik nooit het
    // volledige adres te zien: daar kan een klantsleutel in staan.
    headers: async () => [
        {
            source: '/:path*',
            headers: [
                { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
                { key: 'X-Content-Type-Options', value: 'nosniff' },
                { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
            ],
        },
    ],
    experimental: {
        // De bouwcache bewaart ook omgevingsvariabelen, dus de geheime R2-sleutels.
        // Netlify weigert de site dan terecht te publiceren.
        turbopackFileSystemCacheForBuild: false,
    },
    images: {
        localPatterns: [], // Eigen bestanden, zoals /preview, hoeft de server niet te verkleinen
        remotePatterns: [
            {
                protocol: 'https',
                hostname: 'pqvcyuwgmzxfqfwfwzdj.supabase.co',
                port: '',
                pathname: '/storage/v1/object/public/**',
            },
            {
                // Tijdelijke links naar klantfoto's
                protocol: 'https',
                hostname: 'pqvcyuwgmzxfqfwfwzdj.supabase.co',
                port: '',
                pathname: '/storage/v1/object/sign/client-albums/**',
            },
        ],
    },
};

export default nextConfig;
