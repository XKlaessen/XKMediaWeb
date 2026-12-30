import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

export interface ClientAlbum {
    id: string;
    welcome_text: string;
    favorites_enabled: boolean;
}

// Het album van een klantenlink, openbaar of privé. Null zonder geldige sleutel. De database geeft deze gegevens
// alleen aan wie de sleutel heeft; vergelijk altijd het id met het album uit het adres.
export async function clientAlbum(client: SupabaseClient): Promise<ClientAlbum | null> {
    if (client === supabase) return null; // Zonder sleutel
    const { data, error } = await client.rpc('client_album').maybeSingle<ClientAlbum>();
    if (error) console.error('Fout bij controleren van een klantenlink:', error.code);
    return data;
}
