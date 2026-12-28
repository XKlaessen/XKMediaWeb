import Link from 'next/link';

interface AdminPageProps {
    title: string;
    intro: string;
    status: 'loading' | 'ready' | 'failed';
    message?: string;
    children: React.ReactNode; // Verschijnt pas als alles geladen is
}

// Het kader van een beheerpagina: titel, melding en wat er tijdens het laden staat
export default function AdminPage({ title, intro, status, message, children }: AdminPageProps) {
    return (
        <div className="min-h-screen bg-neutral-950 text-neutral-100 p-8">
            <div className="max-w-4xl mx-auto space-y-8">
                <header className="border-b border-neutral-800 pb-6">
                    <Link href="/admin/dashboard" className="text-sm text-neutral-400 hover:text-white transition-colors">
                        &larr; Terug naar dashboard
                    </Link>
                    <h1 className="text-3xl font-bold text-white mt-4">{title}</h1>
                    <p className="text-sm text-neutral-400 mt-1">{intro}</p>
                </header>

                {/* Vast in beeld, want de pagina wordt lang */}
                <div role="status" className="fixed inset-x-4 bottom-4 z-20 flex justify-center pointer-events-none">
                    {message && (
                        <p className="p-4 rounded bg-neutral-900 border border-neutral-700 text-sm shadow-lg">{message}</p>
                    )}
                </div>

                {status === 'loading' && <p className="text-sm text-neutral-400">Laden...</p>}
                {status === 'failed' && (
                    <p className="text-sm text-neutral-400">Deze pagina kon niet worden geladen. Vernieuw de pagina.</p>
                )}
                {status === 'ready' && children}
            </div>
        </div>
    );
}
