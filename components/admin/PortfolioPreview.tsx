import Image from 'next/image';
import { mosaic } from '@/lib/mosaic';

export interface PreviewItem {
    id: string;
    thumb?: string; // Ontbreekt bij een tekst
    ratio?: number;
    featured?: boolean;
    title?: string;
    body?: string;
}

// Verkleinde weergave van het portfolio zoals het op een computer op de homepagina staat. De indeling komt
// uit lib/mosaic.ts, net als op de site. Alle maten staan in em, en 1em is hier 16px op een pagina van
// 1232px breed: zo schaalt alles mee. Wijzig je de stijl in PhotoGallery.tsx, pas die dan ook hier aan.
export default function PortfolioPreview({ opening, items }: { opening?: string; items: PreviewItem[] }) {
    const render = (item: PreviewItem, flex: string) =>
        item.thumb ? (
            <div
                key={item.id}
                style={{ flex, aspectRatio: item.ratio }}
                className="relative min-w-0 rounded-(--corner) overflow-hidden bg-neutral-900"
            >
                <Image src={item.thumb} unoptimized alt="" fill draggable={false} className="object-cover" />
            </div>
        ) : (
            <div
                key={item.id}
                style={{ flex }}
                className="min-w-0 flex flex-col justify-center gap-[0.75em] p-[1em] leading-relaxed break-words"
            >
                {item.title && (
                    <p className="title-font text-[1.5em] leading-tight tracking-[-0.02em] [text-transform:var(--title-case)]">
                        {item.title}
                    </p>
                )}
                <p className="text-[1.125em] text-neutral-200 whitespace-pre-line">{item.body}</p>
            </div>
        );

    const blocks = mosaic(
        items.map(({ thumb, ratio, featured, title, body }) =>
            thumb ? { ratio: ratio ?? 1, featured } : { text: `${title}\n${body}` },
        ),
    );

    return (
        <div role="img" aria-label="Voorbeeld van het portfolio op de homepagina" className="@container">
            <div className="flex flex-col items-center gap-(--gap) text-[1.2987cqw] [--gap:1.5em]">
                {opening && (
                    <div className="opening frame relative w-full aspect-[1.9] overflow-hidden after:inset-[1em]! after:[--line:2px]! after:[--size:3em]!">
                        <Image src={opening} unoptimized alt="" fill draggable={false} className="object-cover" />
                    </div>
                )}
                {blocks.map((block) => {
                    if (block.type === 'row') {
                        return (
                            <div
                                key={block.start}
                                style={{ width: `${block.width * 100}%` }}
                                className="flex items-center gap-(--gap)"
                            >
                                {block.ratios.map((ratio, i) => render(items[block.start + i], `${ratio * 100} 1 0%`))}
                            </div>
                        );
                    }
                    const part = items.slice(block.start, block.start + block.count);
                    const star = render((block.side === 'left' ? part.shift() : part.pop())!, '1 1 0%');
                    return (
                        <div key={block.start} className="flex w-full gap-(--gap)">
                            {block.side === 'left' && star}
                            <div
                                style={{ width: block.stack }}
                                className="flex flex-none flex-col justify-center gap-(--gap)"
                            >
                                {part.map((item) => render(item, item.thumb ? '0 0 auto' : '1 0 auto'))}
                            </div>
                            {block.side === 'right' && star}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
