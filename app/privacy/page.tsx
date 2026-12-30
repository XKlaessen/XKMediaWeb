import type { Metadata } from 'next';
import Footer from '@/components/Footer';
import Navbar from '@/components/Navbar';
import { canSendEmail, CONTACT_EMAIL } from '@/lib/email';
import { siteTexts } from '@/lib/load-site-texts';
import { PRIVACY_FIELDS, privacyComplete } from '@/lib/privacy';

export async function generateMetadata(): Promise<Metadata> {
    return {
        title: 'Privacy',
        description: 'Welke gegevens XKMedia verwerkt, waarom, en welke rechten je hebt.',
        alternates: { canonical: '/privacy' },
        robots: privacyComplete(await siteTexts()) ? undefined : { index: false, follow: false },
    };
}

const linkClass = 'text-white underline underline-offset-4';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <section className="space-y-4">
            <h2 className="text-xl text-white">{title}</h2>
            {children}
        </section>
    );
}

export default async function PrivacyPage() {
    const texts = await siteTexts();
    // De gegevens uit het dashboard. Wat nog ontbreekt, staat er opvallend bij. De punt staat al in de tekst.
    const facts = Object.fromEntries(
        PRIVACY_FIELDS.map(({ key, label }) => [key, texts[key].trim().replace(/\.$/, '') || `[in te vullen: ${label}]`]),
    ) as Record<(typeof PRIVACY_FIELDS)[number]['key'], string>;
    const usesResend = canSendEmail();
    const email = <a href={`mailto:${CONTACT_EMAIL}`} className={linkClass}>{CONTACT_EMAIL}</a>;

    return (
        <div className="site min-h-screen bg-neutral-950 text-neutral-100">
            <Navbar />

            <main className="max-w-3xl mx-auto px-6 py-16">
                <h1 className="text-3xl md:text-4xl text-white mb-8">Privacy</h1>
                <div className="space-y-10 text-neutral-300 leading-relaxed break-words [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-2">
                    <p>
                        Hier lees je welke persoonsgegevens deze website verwerkt, waarom, en wat je daarover te
                        zeggen hebt. Laatst bijgewerkt: {facts.privacy_datum}.
                    </p>

                    <Section title="Wie is verantwoordelijk?">
                        <p>
                            XKMedia: {facts.privacy_naam}, {facts.privacy_adres}.{' '}
                            {texts.privacy_ondernemingsnummer.trim() && `Ondernemingsnummer: ${facts.privacy_ondernemingsnummer}. `}
                            Voor alle vragen over je gegevens kun je mailen naar {email}.
                        </p>
                    </Section>

                    <Section title="Als je contact opneemt">
                        <p>
                            Via het contactformulier ontvang ik je naam, je e-mailadres, je bericht en wat je over je event invult. Die gebruik ik
                            om je te antwoorden. Het bericht komt per e-mail bij mij aan,{' '}
                            {usesResend
                                ? 'via de e-maildienst Resend of via je eigen e-mailprogramma als het formulier dat opent'
                                : 'via je eigen e-mailprogramma, dat het formulier voor je opent'}
                            . De website zelf bewaart je
                            bericht niet.
                        </p>
                        <p>
                            Verstuurt de website je bericht, dan houdt ze je IP-adres kort bij in het werkgeheugen.
                            Zo kan niemand het formulier overspoelen met berichten. Het adres telt tien minuten mee en
                            wordt daarna gewist bij een volgend bericht of als de server stopt. Ook Netlify telt daarvoor
                            kort het aantal berichten per IP-adres.
                        </p>
                        <p>
                            Rechtsgrond: stappen op jouw vraag voor een overeenkomst als het over een opdracht gaat, en
                            anders mijn gerechtvaardigd belang om berichten te beantwoorden. Voor het IP-adres is dat
                            mijn gerechtvaardigd belang om misbruik te voorkomen. Je bent niet verplicht om gegevens in
                            te vullen, maar zonder e-mailadres kan ik niet antwoorden.
                        </p>
                    </Section>

                    <Section title="Als je een persoonlijke albumlink hebt">
                        <p>Voor een album met zo&apos;n link bewaar ik:</p>
                        <ul>
                            <li>
                                je foto&apos;s, de titel van het album en eventueel een welkomsttekst of beschrijvingen
                                bij de foto&apos;s. In de originele bestanden kunnen ook gegevens van de camera staan,
                                zoals het tijdstip en soms de plaats;
                            </li>
                            <li>
                                de favorieten, als je die in het album kunt aanduiden, en het tijdstip waarop is
                                doorgegeven dat het kiezen klaar is. Er wordt niet bewaard wie een foto koos. Ik kan
                                daarover een e-mail krijgen met de titel van het album en het aantal favorieten;
                            </li>
                            <li>
                                één tijdstip per album: wanneer het voor het laatst via de persoonlijke link is
                                geopend. Er wordt niet bewaard door wie, en ook geen lijst van eerdere bezoeken.
                            </li>
                        </ul>
                        <p>
                            Dit gebruik ik om je de foto&apos;s te bezorgen, je keuze te verwerken en te zien of de
                            link is gebruikt. Rechtsgrond: de uitvoering van onze overeenkomst, en voor het laatst
                            geopende tijdstip mijn gerechtvaardigd belang om de levering op te volgen.
                        </p>
                        <p>
                            Wie de persoonlijke link heeft, kan het album bekijken en de foto&apos;s downloaden. Deel de
                            link dus alleen met mensen die de foto&apos;s mogen zien.
                        </p>
                    </Section>

                    <Section title="Foto's van personen en reviews">
                        <p>
                            In het portfolio en in openbare albums kunnen mensen herkenbaar in beeld komen. Bij een
                            review kunnen een naam en het soort shoot staan. Iedereen kan deze delen van de website
                            bekijken, ook zoekmachines.
                        </p>
                        <p>
                            Rechtsgrond: toestemming. {facts.privacy_toestemming}. Je kunt je toestemming altijd intrekken.
                            Sta je op een foto en wil je dat niet, mail dan naar {email}. Kopieën die anderen al
                            maakten, kan ik niet terughalen.
                        </p>
                    </Section>

                    <Section title="Cookies en technische gegevens">
                        <p>
                            Deze website gebruikt geen cookies om bezoekers te volgen, geen bezoekersstatistieken en
                            geen advertenties. Alleen als ik zelf inlog om de website te beheren, worden er cookies
                            geplaatst die daarvoor nodig zijn. De lettertypes komen van de website zelf en niet van
                            Google.
                        </p>
                        <p>
                            Om pagina&apos;s en foto&apos;s te tonen, ontvangen Netlify, Cloudflare en Supabase
                            technische gegevens zoals je IP-adres. Zij kunnen die bijhouden in logboeken voor de werking
                            en beveiliging. Rechtsgrond: mijn gerechtvaardigd belang om een werkende en veilige website
                            aan te bieden.
                        </p>
                    </Section>

                    <Section title="Wie krijgt je gegevens?">
                        <p>Deze diensten verwerken gegevens om de website en mijn e-mail te laten werken:</p>
                        <ul>
                            <li>Netlify, voor het aanbieden van de website. Regio: {facts.privacy_regio_netlify}.</li>
                            <li>
                                Supabase, voor de databank met albums, favorieten en reviews, en voor de bestanden van
                                sommige oudere foto&apos;s. Regio: {facts.privacy_regio_supabase}.
                            </li>
                            <li>
                                Cloudflare, voor de fotobestanden. Die staan in een opslag die is ingesteld op de
                                Europese Unie.
                            </li>
                            {usesResend && (
                                <li>
                                    Resend, voor het versturen van e-mail vanaf de website. Regio: {facts.privacy_regio_resend}.
                                </li>
                            )}
                            <li>Mijn mailbox, waar je berichten aankomen. Aanbieder: {facts.privacy_mailbox}.</li>
                        </ul>
                        <p>
                            Sommige van deze bedrijven zijn gevestigd buiten de Europese Unie, onder meer in de
                            Verenigde Staten. Gegevens kunnen daar dus terechtkomen of van daaruit worden bekeken.
                            Hoe ze dan beschermd zijn: {facts.privacy_doorgifte}. Je kunt me mailen voor meer uitleg of een
                            kopie van die afspraken.
                        </p>
                    </Section>

                    <Section title="Hoelang bewaar ik gegevens?">
                        <ul>
                            <li>Berichten: {facts.privacy_termijn_berichten}.</li>
                            <li>Privéalbums, met de favorieten en tijdstippen: {facts.privacy_termijn_albums}.</li>
                            <li>Openbare foto&apos;s en reviews: {facts.privacy_termijn_openbaar}.</li>
                            <li>Technische logboeken van de diensten hierboven: {facts.privacy_termijn_logboeken}.</li>
                        </ul>
                        <p>
                            Albums en foto&apos;s worden niet automatisch gewist: ik verwijder ze zelf. Als een
                            persoonlijke link verloopt, is het album niet meer te openen, maar het blijft wel bewaard
                            tot ik het verwijder.
                        </p>
                    </Section>

                    <Section title="Jouw rechten">
                        <p>
                            Je kunt vragen om je gegevens in te kijken, te verbeteren, te wissen of over te dragen, en
                            om het gebruik ervan te beperken. Je kunt ook bezwaar maken tegen gebruik op basis van mijn
                            gerechtvaardigd belang, en toestemming intrekken. Dat laatste verandert niets aan wat
                            daarvoor gebeurde. Er worden geen automatische beslissingen over je genomen.
                        </p>
                        <p>
                            Mail daarvoor naar {email}. Je krijgt binnen een maand antwoord. Soms moet ik eerst nagaan
                            of de vraag echt van jou komt.
                        </p>
                        <p>
                            Ben je niet tevreden, dan kun je een klacht indienen bij de{' '}
                            <a href="https://www.gegevensbeschermingsautoriteit.be" className={linkClass}>
                                Gegevensbeschermingsautoriteit
                            </a>
                            .
                        </p>
                    </Section>
                </div>
            </main>

            <Footer />
        </div>
    );
}
