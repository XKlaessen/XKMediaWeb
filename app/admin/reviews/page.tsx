import SiteTextSection from '@/components/admin/SiteTextSection';
import TextListManager from '@/components/admin/TextListManager';

export default function AdminReviewsPage() {
    return (
        <TextListManager
            table="reviews"
            title="Reviews"
            intro="Deze reviews staan onderaan de homepagina. Plaats alleen echte reviews, met toestemming van de klant. Wijzigingen zijn meteen zichtbaar."
            singular="review"
            plural="reviews"
            fields={[
                { name: 'author', label: 'Naam', maxLength: 100, required: true },
                { name: 'detail', label: 'Soort shoot (mag leeg blijven)', maxLength: 100 },
                { name: 'body', label: 'Review', maxLength: 1000, required: true, multiline: true },
            ]}
        >
            <SiteTextSection groupId="reviews" />
        </TextListManager>
    );
}
