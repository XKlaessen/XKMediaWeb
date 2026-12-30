import SiteTextSection from '@/components/admin/SiteTextSection';
import TextListManager from '@/components/admin/TextListManager';

export default function AdminServicesPage() {
    return (
        <TextListManager
            table="services"
            title="Diensten"
            intro="Deze diensten staan op de pagina Diensten. Zonder diensten is die pagina verborgen. Wijzigingen zijn meteen zichtbaar."
            singular="dienst"
            plural="diensten"
            fields={[
                { name: 'title', label: 'Titel', maxLength: 100, required: true },
                { name: 'price', label: 'Prijs (mag leeg blijven)', maxLength: 100 },
                { name: 'body', label: 'Beschrijving', maxLength: 2000, required: true, multiline: true },
                { name: 'is_extra', label: 'Dit is een extra bij een pakket (in het contactformulier pas te kiezen na een pakket)', checkbox: true },
            ]}
        >
            <SiteTextSection groupId="services" />
        </TextListManager>
    );
}
