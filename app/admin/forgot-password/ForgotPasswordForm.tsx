'use client';

import { useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase-browser';

export default function ForgotPasswordForm({ invalidLink }: { invalidLink: boolean }) {
    const [email, setEmail] = useState('');
    const [error, setError] = useState(
        invalidLink
            ? 'Deze link werkt niet. Hij is verlopen, al gebruikt of geopend in een andere browser. Vraag hieronder een nieuwe aan.'
            : '',
    );
    const [sending, setSending] = useState(false);
    const [done, setDone] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setDone(false);
        setSending(true);
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: `${window.location.origin}/auth/callback`,
        });
        setSending(false);

        // Status 0: geen verbinding. Andere fouten, zoals een mail-limiet, komen soms alleen
        // bij bestaande adressen voor en zouden dus verraden dat het account bestaat.
        if (error?.status === 0) {
            setError('Geen verbinding. Probeer het opnieuw.');
        } else {
            setDone(true);
        }
    };

    return (
        <div className="min-h-screen bg-neutral-950 flex items-center justify-center text-white px-4">
            <form onSubmit={handleSubmit} className="bg-neutral-900 p-8 rounded-xl border border-neutral-800 w-full max-w-md">
                <h1 className="text-2xl font-bold mb-6 text-center">Wachtwoord vergeten</h1>

                <div role="status">
                    {error && <p className="bg-red-950/50 border border-red-800 text-red-200 p-3 rounded mb-4 text-sm">{error}</p>}
                    {done && (
                        <p className="bg-neutral-950 border border-neutral-700 p-3 rounded mb-4 text-sm">
                            Als dit adres bekend is, krijg je een mail met een link. Open die in deze browser. Geen mail? Kijk bij
                            spam of probeer het later opnieuw.
                        </p>
                    )}
                </div>

                <div className="mb-6">
                    <label htmlFor="email" className="block text-sm text-neutral-400 mb-2">
                        E-mailadres
                    </label>
                    <input
                        id="email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-white focus:outline-none focus:border-neutral-600"
                        required
                    />
                </div>

                <button
                    type="submit"
                    disabled={sending}
                    className="w-full bg-white text-neutral-950 font-semibold py-2 rounded hover:bg-neutral-200 transition-colors disabled:opacity-50"
                >
                    {sending ? 'Bezig...' : 'Link versturen'}
                </button>

                <Link href="/admin/login" className="block mt-4 text-center text-sm text-neutral-400 hover:text-white transition-colors">
                    Terug naar inloggen
                </Link>
            </form>
        </div>
    );
}
