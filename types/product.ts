export interface ProductVariant {
  id: string;
  color: string;
  colorHex?: string;
  stock: number;
  imageUrl?: string;
  // Optional per-variant overrides. When undefined, the variant uses the
  // product's base `price` (see getVariantPrice/getVariantDisplayPrice in
  // lib/api/products.ts) — only colors that actually cost differently need
  // to set these.
  price?: number;
  discountPrice?: number;
}

export interface ProductImage {
  id: string;
  url: string;
  // Set when the image belongs to one colour variant; undefined = general image.
  variantId?: string;
  sortOrder: number;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  discountPrice?: number;
  categoryId: string;
  categoryName: string;
  isFeatured: boolean;
  isBestSelling: boolean;
  isNewArrival: boolean;
  // Orderable at zero stock; such orders don't check or reduce stock.
  isPreorder: boolean;
  // false = hidden from the storefront (still visible here in the admin).
  isActive: boolean;
  images: ProductImage[];
  variants: ProductVariant[];
  // The backend's own tracked total (confirmed live: matches the sum of variant
  // stock). Kept separate from `variants` because the /products list endpoint
  // doesn't return nested variant data at all — this field is what's actually
  // reliable to display as "total stock" on the list page.
  stockQty: number;
  createdAt: string;
  // Ids of products bundled alongside this one. Only GET /products/{id} returns
  // this; undefined = the response had no bundle list at all.
  bundledProductIds?: string[];
}

export type CreateProductInput = Omit<
  Product,
  "id" | "categoryName" | "createdAt" | "stockQty" | "isActive" | "images" | "bundledProductIds"
>;

// removedVariantIds: real backend variant ids that existed on the product before
// this edit but are no longer in `variants` — the real API path DELETEs these.
// Ignored by the mock path (mocks just replace the whole array).
export type UpdateProductInput = Partial<CreateProductInput> & {
  removedVariantIds?: string[];
};