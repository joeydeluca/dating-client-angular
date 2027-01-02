export class ProductPrice {
    id: number;
    price: number;
    currency: string;
    durationMonths: number;
    durationText: string;
    itemName: string;
    itemNumber: string;
    positionWeight: number;
    isFeatured: boolean;
    isEnabled: boolean;
    /** First-period price while the timed offer is active; null otherwise. */
    discountedPrice: number;
}
