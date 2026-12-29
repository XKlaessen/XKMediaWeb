import { connection } from 'next/server';
import { supabase } from '@/lib/supabase';

// De reviews uit het dashboard. Zonder reviews, of als het laden mislukt, toont dit niets.
export default async function Reviews({ title }: { title: string }) {
    // Haal de reviews op bij elk bezoek, zodat wijzigingen meteen zichtbaar zijn
    await connection();

    const { data: reviews, error } = await supabase
        .from('reviews')
        .select('id, author, detail, body')
        .order('position', { ascending: true, nullsFirst: true })
        .order('created_at', { ascending: false });

    if (error) console.error('Fout bij ophalen reviews:', error.message);
    if (!reviews?.length) return null;

    return (
        <section aria-labelledby="reviews" className="mt-20">
            <h2 id="reviews" className="section-title text-3xl text-white mb-8">{title}</h2>
            <ul className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {reviews.map((review) => (
                    <li key={review.id} className="min-w-0 p-6 bg-neutral-900 border border-neutral-800 rounded-xl break-words">
                        <figure className="space-y-4">
                            <blockquote className="text-neutral-300 leading-relaxed whitespace-pre-line">
                                {review.body}
                            </blockquote>
                            <figcaption className="text-sm">
                                <span className="block font-semibold text-white">{review.author}</span>
                                {review.detail && <span className="block text-neutral-400">{review.detail}</span>}
                            </figcaption>
                        </figure>
                    </li>
                ))}
            </ul>
        </section>
    );
}
