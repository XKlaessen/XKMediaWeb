import ForgotPasswordForm from './ForgotPasswordForm';

// proxy.ts laat deze pagina ook zonder inloggen toe
export default async function ForgotPasswordPage({
    searchParams,
}: {
    searchParams: Promise<{ link?: string | string[] }>;
}) {
    const { link } = await searchParams;
    return <ForgotPasswordForm invalidLink={link === 'ongeldig'} />;
}
