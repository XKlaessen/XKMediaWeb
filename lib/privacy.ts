import { TEXT_GROUPS, type SiteTexts } from '@/lib/site-texts';

export const PRIVACY_FIELDS = TEXT_GROUPS.find((group) => group.id === 'privacy')!.fields;

// Zolang er een gegeven ontbreekt, is de privacypagina niet af: dan komt ze niet in Google en
// verwijst de live site er niet naar.
export const privacyComplete = (texts: SiteTexts) => PRIVACY_FIELDS.every(({ key }) => texts[key].trim() !== '');

// Tijdens het ontwikkelen is de link er wel, zodat je de onafgewerkte pagina kunt nakijken
export const showPrivacyLink = (texts: SiteTexts) => privacyComplete(texts) || process.env.NODE_ENV !== 'production';
