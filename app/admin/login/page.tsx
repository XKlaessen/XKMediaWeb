// src/app/admin/login/page.tsx
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase-browser';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const router = useRouter();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        const { error } = await supabase.auth.signInWithPassword({ email, password });

        if (error) {
            setError(error.message);
        } else {
            router.push('/admin/dashboard');
        }
    };

    return (
        <div className="min-h-screen bg-neutral-950 flex items-center justify-center text-white px-4">
            <form onSubmit={handleLogin} className="bg-neutral-900 p-8 rounded-xl border border-neutral-800 w-full max-w-md">
                <h1 className="text-2xl font-bold mb-6 text-center">Admin Login</h1>

                {error && <p className="bg-red-950/50 border border-red-800 text-red-200 p-3 rounded mb-4 text-sm">{error}</p>}

                <div className="mb-4">
                    <label className="block text-sm text-neutral-400 mb-2">E-mailadres</label>
                    <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-white focus:outline-none focus:border-neutral-600"
                        required
                    />
                </div>

                <div className="mb-6">
                    <label className="block text-sm text-neutral-400 mb-2">Wachtwoord</label>
                    <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-white focus:outline-none focus:border-neutral-600"
                        required
                    />
                </div>

                <button type="submit" className="w-full bg-white text-neutral-950 font-semibold py-2 rounded hover:bg-neutral-200 transition-colors">
                    Inloggen
                </button>

                <Link href="/admin/forgot-password" className="block mt-4 text-center text-sm text-neutral-400 hover:text-white transition-colors">
                    Wachtwoord vergeten?
                </Link>
            </form>
        </div>
    );
}