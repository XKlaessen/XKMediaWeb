import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    experimental: {
        // De bouwcache bewaart ook omgevingsvariabelen, dus de geheime R2-sleutels.
        // Netlify weigert de site dan terecht te publiceren.
        turbopackFileSystemCacheForBuild: false,
    },
    images: {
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
