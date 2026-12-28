// Gegevens voor de privacypagina die alleen de eigenaar kent. Vervang elke tekst tussen vierkante
// haken; docs/privacy-page.md zegt per regel waar je het antwoord vindt. Zolang er nog één haakje
// staat, is de pagina niet af: dan komt ze niet in Google en verwijst de live site er niet naar.
export const PRIVACY_FACTS = {
    bijgewerkt: '[datum invullen]',
    naam: '[naam of bedrijfsnaam invullen]',
    adres: '[adres invullen]',
    ondernemingsnummer: '[ondernemingsnummer invullen]',
    mailbox: '[aanbieder van de mailbox invullen]',
    regioSupabase: '[regio van Supabase invullen]',
    regioNetlify: '[regio van Netlify invullen]',
    regioResend: '[regio van Resend invullen]',
    doorgifte: '[afspraken over doorgifte buiten de EU invullen]',
    toestemming: '[invullen hoe je toestemming vraagt en bewaart]',
    bewaartijdBerichten: '[bewaartijd van berichten invullen]',
    bewaartijdAlbums: '[bewaartijd van privéalbums invullen]',
    bewaartijdOpenbaar: '[bewaartijd van openbare foto’s en reviews invullen]',
    bewaartijdLogboeken: '[bewaartijd van technische logboeken invullen]',
};

export const privacyComplete = Object.values(PRIVACY_FACTS).every(
    (value) => value.trim() !== '' && !/[[\]]/.test(value),
);

// Tijdens het ontwikkelen is de link er wel, zodat je de onafgewerkte pagina kunt nakijken
export const showPrivacyLink = privacyComplete || process.env.NODE_ENV !== 'production';
