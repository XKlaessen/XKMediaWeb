import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
