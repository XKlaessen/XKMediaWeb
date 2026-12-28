import { connection } from 'next/server';
import { previewResponse } from '@/lib/album-metadata';

// Vast adres voor de voorbeeldfoto van de site zelf
export async function GET() {
    await connection(); // Kies de foto bij elk verzoek, niet tijdens het bouwen
    return previewResponse();
}
