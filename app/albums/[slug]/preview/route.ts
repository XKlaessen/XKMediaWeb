import { previewResponse, withoutQuery } from '@/lib/album-metadata';

// Vast adres voor de voorbeeldfoto van een openbaar album
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    return withoutQuery(request) ?? previewResponse(slug);
}
