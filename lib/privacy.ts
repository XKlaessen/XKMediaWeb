import { canSendEmail } from '@/lib/email';
import { TEXT_GROUPS, type SiteTexts } from '@/lib/site-texts';

export const PRIVACY_FIELDS = TEXT_GROUPS.find((group) => group.id === 'privacy')!.fields;

// Zolang er een gegeven ontbreekt, is de privacypagina niet af: dan komt ze niet in Google en
// verwijst de live site er niet naar.
// Een ondernemingsnummer mag ontbreken, en Resend telt pas mee als de site er e-mail mee verstuurt.
export const privacyComplete = (texts: SiteTexts) =>
    PRIVACY_FIELDS.every(
        ({ key }) =>
            texts[key].trim() !== '' ||
            key === 'privacy_ondernemingsnummer' ||
            (key === 'privacy_regio_resend' && !canSendEmail()),
    );

// Tijdens het ontwikkelen is de link er wel, zodat je de onafgewerkte pagina kunt nakijken
export const showPrivacyLink = (texts: SiteTexts) => privacyComplete(texts) || process.env.NODE_ENV !== 'production';
