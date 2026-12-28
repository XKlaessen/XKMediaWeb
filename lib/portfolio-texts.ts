export interface PortfolioText {
    after: number; // Na hoeveel foto's de tekst komt; 0 = helemaal vooraan
    title: string;
    text: string;
}

// De teksten tussen de portfoliofoto's. Voeg blokken toe, haal ze weg of verander de plaats met after.
// Een nieuwe regel in de tekst is ook op de site een nieuwe regel.
export const PORTFOLIO_TEXTS: PortfolioText[] = [
    {
        after: 1,
        title: 'Mijn focus',
        text: 'Voorbeeldtekst. Vertel hier wat je het liefst fotografeert en waar je op let: het licht, de details of de sfeer van een plek. Twee of drie zinnen zijn genoeg.',
    },
    {
        after: 6,
        title: 'Mijn werkwijze',
        text: 'Voorbeeldtekst. Leg hier uit hoe je te werk gaat, van het eerste idee tot de afgewerkte foto.',
    },
    {
        after: 11,
        title: 'Samenwerken',
        text: 'Voorbeeldtekst. Vertel hier voor welke opdrachten mensen bij je terechtkunnen en wat ze mogen verwachten.',
    },
];
