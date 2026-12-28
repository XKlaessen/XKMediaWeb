// Verdeelt de foto's en teksten van het portfolio over blokken, voor grote schermen. Een blikvanger staat
// groot, met de foto's of teksten ernaast in een kolom die even hoog is. De rest staat in volle rijen.
// De volgorde uit het dashboard blijft behouden. Alle maten zijn een deel van de breedte van de pagina.

export interface MosaicItem {
    ratio?: number; // Breedte gedeeld door hoogte; ontbreekt bij een tekst
    text?: string;
    featured?: boolean;
}

export type MosaicBlock =
    // ratios: de verhouding waarin de items de rij verdelen; width: deel van de paginabreedte
    | { type: 'row'; start: number; ratios: number[]; width: number }
    // stack: hoe breed de kolom naast de blikvanger is, als CSS-lengte
    | { type: 'star'; start: number; count: number; side: 'left' | 'right'; stack: string };

// Pas deze waarden aan om de indeling te sturen
const ROW_HEIGHT = 0.27; // De hoogte waar een gewone rij naar streeft
const MAX_HEIGHT = 0.5; // Hoger wordt een rij niet; ze wordt dan smaller en staat in het midden
const STAR_WIDTH = 0.64; // De breedte waar een blikvanger naar streeft
const MAX_ROW = 5; // Hoogstens zoveel items in een rij
const MAX_STACK = 3; // Hoogstens zoveel items naast een blikvanger
const TEXT_RATIO = 1.6; // De vorm van het vak van een korte tekst

// Server en browser ronden soms net anders af. Zonder deze marge kiezen ze bij een gelijke stand een
// verschillende indeling, en dan verspringt de pagina.
const MARGIN = 1e-6;

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

// Geschatte vorm van een tekst bij deze breedte: een lange tekst krijgt een hoger vak
function textRatio(text: string, width: number) {
    const pixels = Math.max(width * 1000, 120);
    const lines = sum(text.split('\n').map((line) => Math.max(1, Math.ceil((line.length * 8) / (pixels - 32)))));
    return Math.min(TEXT_RATIO, pixels / (lines * 26 + 50));
}

// De vorm van elk item. Die van een tekst hangt af van zijn breedte, en die weer van de andere items.
function solveRatios(items: MosaicItem[], widthOf: (ratios: number[], index: number) => number) {
    let ratios = items.map((item) => item.ratio ?? TEXT_RATIO);
    for (let round = 0; round < 4; round++) {
        const previous = ratios;
        ratios = items.map((item, i) => item.ratio ?? textRatio(item.text ?? '', widthOf(previous, i)));
    }
    return ratios;
}

function rowOption(items: MosaicItem[], start: number): { cost: number; block: MosaicBlock } | null {
    const stars = items.filter((item) => item.featured).length;
    // Een blikvanger staat nooit klein tussen andere foto's in een rij
    if (stars > 0 && (stars < items.length || stars > 2)) return null;

    const ratios = solveRatios(items, (current, i) => current[i] / sum(current));
    const height = 1 / sum(ratios);
    const texts = items.filter((item) => item.ratio === undefined).length;
    let cost = stars > 0 ? 0.6 : Math.log(height / ROW_HEIGHT) ** 2;
    if (texts === items.length) cost += 1;
    else if (texts > 0 && items.length === 2) cost += 0.3; // Half leeg
    if (height > MAX_HEIGHT) cost += 1;
    return {
        cost: cost * items.length,
        block: { type: 'row', start, ratios, width: Math.min(1, MAX_HEIGHT / height) },
    };
}

function starOption(items: MosaicItem[], start: number, side: 'left' | 'right') {
    const star = side === 'left' ? items[0] : items[items.length - 1];
    const others = side === 'left' ? items.slice(1) : items.slice(0, -1);
    const ratio = star.ratio;
    if (!star.featured || !ratio || others.some((item) => item.featured)) return null;

    // De kolom is even hoog als de blikvanger als: breedte ster / ratio = som van (breedte kolom / ratio's)
    const stackWidth = (ratios: number[]) => 1 / (1 + ratio * sum(ratios.map((r) => 1 / r)));
    const ratios = solveRatios(others, stackWidth);
    const width = 1 - stackWidth(ratios);
    const height = width / ratio;

    let cost = ((width - STAR_WIDTH) * 4) ** 2 + Math.max(0, height - 0.55) * 4;
    if (width < 0.5) cost += 0.6;
    if (others.every((item) => item.ratio === undefined)) cost += 0.2;
    // Dezelfde berekening, nu met de tussenruimte erbij
    const gaps = 1 + ratio * (others.length - 1);
    const share = stackWidth(ratios);
    const stack = `calc(${(share * 100).toFixed(4)}% - ${(share * gaps).toFixed(5)} * var(--gap))`;
    const block: MosaicBlock = { type: 'star', start, count: items.length, side, stack };
    return { cost: cost * items.length, block };
}

// Kiest van alle mogelijke verdelingen de mooiste. Blikvangers staan liefst afwisselend links en rechts.
export function mosaic(items: MosaicItem[]): MosaicBlock[] {
    type Plan = { cost: number; blocks: MosaicBlock[] };
    type Side = 'left' | 'right' | 'none';
    const plans: Partial<Record<Side, Plan>>[] = [{ none: { cost: 0, blocks: [] } }];

    for (let end = 1; end <= items.length; end++) {
        plans[end] = {};
        for (let start = Math.max(0, end - MAX_ROW); start < end; start++) {
            const part = items.slice(start, end);
            const options = [rowOption(part, start)];
            if (part.length > 1 && part.length <= MAX_STACK + 1) {
                options.push(starOption(part, start, 'left'), starOption(part, start, 'right'));
            }
            for (const option of options) {
                if (!option) continue;
                for (const [last, plan] of Object.entries(plans[start]) as [Side, Plan][]) {
                    const side = option.block.type === 'star' ? option.block.side : last;
                    const repeated = option.block.type === 'star' && side === last;
                    const cost = plan.cost + option.cost + (repeated ? 0.4 : 0);
                    if (cost < (plans[end][side]?.cost ?? Infinity) - MARGIN) {
                        plans[end][side] = { cost, blocks: [...plan.blocks, option.block] };
                    }
                }
            }
        }
    }
    const { none, left, right } = plans[items.length];
    return [none, left, right]
        .filter((plan) => plan !== undefined)
        .reduce((best, plan) => (plan.cost < best.cost - MARGIN ? plan : best)).blocks;
}
