export interface Review {
  id: string;
  productId: string;
  reviewerName: string;
  rating: number;
  comment?: string;
  imageUrls: string[];
  // Held for approval until an admin approves it; only approved reviews are
  // public on the storefront.
  isApproved: boolean;
  createdAt: string;
}