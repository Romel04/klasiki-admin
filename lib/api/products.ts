import type {
  Product,
  ProductImage,
  ProductVariant,
  CreateProductInput,
  UpdateProductInput,
} from "@/types/product";
import { MOCK_PRODUCTS, setMockProducts, MOCK_CATEGORIES } from "./mock-data";
import { apiFetch, apiJson, apiJsonAll } from "@/lib/api/http";

const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS === "true";

// --- Real API shapes -------------------------------------------------------
// Confirmed from Swagger: product_variants has id, product_id, name, attributes
// (JSONB), price, discount_price, stock_qty, is_active, created_at, updated_at.
// Variants are sub-resources: POST /products/{id}/variants, and PATCH/DELETE
// /products/{id}/variants/{variantId} (all confirmed).

interface ApiVariant {
  id: number;
  product_id: number;
  name: string;
  attributes: Record<string, string> | null;
  price: number | string | null;
  discount_price: number | string | null;
  stock_qty: number;
  is_active: boolean;
}

interface ApiImage {
  id: number | string;
  image_url: string;
  product_variant_id?: number | string | null;
  sort_order?: number | null;
}

// The Swagger file doesn't describe the bundle response, so this accepts either
// a join row (with the bundled product's id or object) or the product itself.
interface ApiBundle {
  id?: number | string;
  name?: string;
  bundled_product_id?: number | string | null;
  bundledProductId?: number | string | null;
  bundledProduct?: { id: number | string } | null;
  bundled_product?: { id: number | string } | null;
}

interface ApiProduct {
  id: string;
  name: string;
  description: string;
  price: string;
  discount_price?: number | string | null;
  category_id: string;
  category?: { id: number; name: string };
  is_featured: boolean;
  is_best_selling?: boolean;
  is_new_arrival?: boolean;
  is_preorder?: boolean;
  is_active?: boolean;
  images?: ApiImage[];
  productBundles?: ApiBundle[];
  product_bundles?: ApiBundle[];
  bundles?: ApiBundle[];
  stock_qty: number;
  // Field name for the nested variant list on GET isn't confirmed against a
  // live response yet — checking both common shapes defensively.
  variants?: ApiVariant[];
  product_variants?: ApiVariant[];
  // Confirmed live from GET /products/{id}: this is the actual key.
  productVariants?: ApiVariant[];
  created_at: string;
}

function fromApiVariant(v: ApiVariant): ProductVariant {
  const priceNum =
    v.price != null && v.price !== "" ? Number(v.price) : undefined;
  const discountNum =
    v.discount_price != null && v.discount_price !== ""
      ? Number(v.discount_price)
      : undefined;

  return {
    id: String(v.id),
    color: v.attributes?.color ?? v.name,
    stock: v.stock_qty,
    price: priceNum !== undefined && priceNum > 0 ? priceNum : undefined,
    discountPrice:
      discountNum !== undefined && discountNum > 0 ? discountNum : undefined,
  };
}

// Resolve what a color actually costs: its own override if set, otherwise
// the product's base price. Use these anywhere a variant's price needs to be
// displayed (order form color picker, product detail, etc.) instead of
// reading product.price or variant.price directly.
export function getVariantPrice(basePrice: number, variant?: ProductVariant): number {
  return variant?.price ?? basePrice;
}

export function getVariantDisplayPrice(
  basePrice: number,
  variant?: ProductVariant,
  baseDiscountPrice?: number,
): number {
  if (variant?.discountPrice != null) return variant.discountPrice;
  if (variant?.price != null) return variant.price;
  return baseDiscountPrice ?? basePrice;
}

function toBundledIds(rows: ApiBundle[] | undefined): string[] | undefined {
  if (!rows) return undefined;
  return rows.flatMap((r) => {
    // `r.id` is only trusted when the row is a product (has a name); on a join
    // row it would be the pairing's own id, not the product's.
    const id =
      r.bundled_product_id ??
      r.bundledProductId ??
      r.bundledProduct?.id ??
      r.bundled_product?.id ??
      (r.name ? r.id : undefined);
    return id == null ? [] : [String(id)];
  });
}

function fromApiProduct(p: ApiProduct, variantsOverride?: ApiVariant[]): Product {
  const rawVariants = variantsOverride ?? p.productVariants ?? p.variants ?? p.product_variants ?? [];
  const discountNum =
    p.discount_price != null && p.discount_price !== ""
      ? Number(p.discount_price)
      : undefined;

  return {
    id: String(p.id),
    name: p.name,
    description: p.description,
    // Confirmed live: the backend returns price as a string ("1500.00"), not
    // a number, despite the DTO — coerce defensively so math/formatting works.
    price: Number(p.price),
    discountPrice:
      discountNum !== undefined && discountNum > 0 ? discountNum : undefined,
    categoryId: String(p.category_id),
    categoryName: p.category?.name ?? "Uncategorized",
    isFeatured: p.is_featured,
    isBestSelling: p.is_best_selling ?? false,
    isNewArrival: p.is_new_arrival ?? false,
    isPreorder: p.is_preorder ?? false,
    isActive: p.is_active ?? true,
    images: (p.images ?? [])
      .map<ProductImage>((i) => ({
        id: String(i.id),
        url: i.image_url,
        variantId: i.product_variant_id != null ? String(i.product_variant_id) : undefined,
        sortOrder: i.sort_order ?? 0,
      }))
      .sort((a, b) => a.sortOrder - b.sortOrder),
    variants: rawVariants.map(fromApiVariant),
    // Confirmed live and accurate (matched sum of variant stock on creation) —
    // use this rather than summing `variants`, since /products (list) doesn't
    // return nested variant data at all.
    stockQty: p.stock_qty,
    createdAt: p.created_at,
    bundledProductIds: toBundledIds(p.productBundles ?? p.product_bundles ?? p.bundles),
  };
}

// Base product fields only — variants are created/updated/deleted separately
// via their own sub-resource endpoints, not embedded in this payload.
function toProductPayload(data: Partial<CreateProductInput>) {
  const payload: Record<string, unknown> = {};
  if (data.name !== undefined) payload.name = data.name;
  if (data.description !== undefined) payload.description = data.description;
  if (data.price !== undefined) payload.price = data.price;
  if ("discountPrice" in data) {
    payload.discount_price = data.discountPrice ?? null;
  }
  if (data.categoryId !== undefined) payload.category_id = Number(data.categoryId);
  if (data.isFeatured !== undefined) payload.is_featured = data.isFeatured;
  if (data.isBestSelling !== undefined) payload.is_best_selling = data.isBestSelling;
  if (data.isNewArrival !== undefined) payload.is_new_arrival = data.isNewArrival;
  if (data.isPreorder !== undefined) payload.is_preorder = data.isPreorder;
  // The base product also carries its own top-level stock_qty per the DTO.
  // Decision: keep it in sync as the sum of variant stock, since for bags
  // stock is tracked per-color, not at the product level. Flag to confirm
  // this matches how the backend/reports expect it to be used.
  if (data.variants !== undefined) {
    payload.stock_qty = data.variants.reduce((sum, v) => sum + (v.stock || 0), 0);
  }
  return payload;
}

interface VariantFormFields {
  id?: string;
  color: string;
  stock: number;
  price?: number;
  discountPrice?: number;
}

function toVariantPayload(v: VariantFormFields) {
  return {
    name: v.color,
    attributes: { color: v.color },
    stock_qty: v.stock,
    // Explicitly send null (not just omit) when a color has no override, so
    // clearing a previously-set price/discount actually clears it server-side
    // instead of leaving the old value in place on a PATCH.
    price: v.price ?? null,
    discount_price: v.discountPrice ?? null,
  };
}

async function createProductVariant(productId: string, v: VariantFormFields): Promise<ApiVariant> {
  return apiJson<ApiVariant>(
    `/products/${productId}/variants`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(toVariantPayload(v)),
    },
    `Failed to create variant "${v.color}"`,
  );
}

async function updateProductVariant(
  productId: string,
  variantId: string,
  v: VariantFormFields,
): Promise<ApiVariant> {
  return apiJson<ApiVariant>(
    `/products/${productId}/variants/${variantId}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(toVariantPayload(v)),
    },
    `Failed to update variant "${v.color}"`,
  );
}

async function deleteProductVariant(productId: string, variantId: string): Promise<void> {
  const res = await apiFetch(`/products/${productId}/variants/${variantId}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete a removed variant");
}

// --- Public API --------------------------------------------------------

export async function getProducts(): Promise<Product[]> {
  if (USE_MOCKS) return MOCK_PRODUCTS;

  // /products paginates (default 20 per page) — walk every page. The admin
  // token also returns inactive (hidden) products, which is what we want here.
  const data = await apiJsonAll<ApiProduct>("/products", "Failed to fetch products");
  return data.map((p) => fromApiProduct(p));
}

export async function getProduct(id: string): Promise<Product> {
  if (USE_MOCKS) {
    const found = MOCK_PRODUCTS.find((p) => p.id === id);
    if (!found) throw new Error("Product not found");
    return found;
  }

  const data = await apiJson<ApiProduct>(`/products/${id}`, {}, "Failed to fetch product");
  return fromApiProduct(data);
}

export async function createProduct(data: CreateProductInput): Promise<Product> {
  if (USE_MOCKS) {
    const matchedCategory = MOCK_CATEGORIES.find((c) => c.id === data.categoryId);
    const newProduct: Product = {
      ...data,
      id: crypto.randomUUID(),
      categoryName: matchedCategory ? matchedCategory.name : "Uncategorized",
      stockQty: data.variants.reduce((sum, v) => sum + v.stock, 0),
      isActive: true,
      images: [],
      createdAt: new Date().toISOString(),
    };
    setMockProducts([...MOCK_PRODUCTS, newProduct]);
    return newProduct;
  }

  // 1. Create the base product first — the real API doesn't accept variants
  //    embedded in this payload.
  const created = await apiJson<ApiProduct>(
    "/products",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(toProductPayload(data)),
    },
    "Failed to create product",
  );

  // 2. Add each color as its own variant now that the product has an id.
  const createdVariants = await Promise.all(
    data.variants.map((v) => createProductVariant(String(created.id), v)),
  );

  return fromApiProduct(created, createdVariants);
}

export async function updateProduct(id: string, data: UpdateProductInput): Promise<Product> {
  if (USE_MOCKS) {
    const index = MOCK_PRODUCTS.findIndex((p) => p.id === id);
    if (index === -1) throw new Error("Product not found");
    let categoryName = MOCK_PRODUCTS[index].categoryName;
    if (data.categoryId) {
      const matched = MOCK_CATEGORIES.find((c) => c.id === data.categoryId);
      if (matched) categoryName = matched.name;
    }
    const updated = {
      ...MOCK_PRODUCTS[index],
      ...data,
      categoryName,
      stockQty: data.variants
        ? data.variants.reduce((sum, v) => sum + v.stock, 0)
        : MOCK_PRODUCTS[index].stockQty,
    };
    const next = [...MOCK_PRODUCTS];
    next[index] = updated;
    setMockProducts(next);
    return updated;
  }

  // 1. Update the base product fields.
  const updated = await apiJson<ApiProduct>(
    `/products/${id}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(toProductPayload(data)),
    },
    "Failed to update product",
  );

  // 2. Reconcile variants: existing real ids get PATCHed, "new-…" placeholder
  //    ids get POSTed as new variants, and anything the caller flagged as
  //    removed gets DELETEd.
  let finalVariants: ApiVariant[] = [];
  if (data.variants !== undefined) {
    await Promise.all(
      (data.removedVariantIds ?? []).map((variantId) => deleteProductVariant(id, variantId)),
    );

    finalVariants = await Promise.all(
      data.variants.map((v) => {
        const isNew = !v.id || v.id.startsWith("new-");
        return isNew ? createProductVariant(id, v) : updateProductVariant(id, v.id!, v);
      }),
    );
  }

  return fromApiProduct(updated, data.variants !== undefined ? finalVariants : undefined);
}

export async function deleteProduct(id: string): Promise<void> {
  if (USE_MOCKS) {
    setMockProducts(MOCK_PRODUCTS.filter((p) => p.id !== id));
    return;
  }

  const res = await apiFetch(`/products/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete product");
}

// --- Show / hide on the storefront ------------------------------------------

export async function setProductActive(id: string, active: boolean): Promise<void> {
  if (USE_MOCKS) {
    setMockProducts(MOCK_PRODUCTS.map((p) => (p.id === id ? { ...p, isActive: active } : p)));
    return;
  }

  const res = await apiFetch(`/products/${id}/${active ? "activate" : "deactivate"}`, { method: "PATCH" });
  if (!res.ok) throw new Error(active ? "Failed to show product" : "Failed to hide product");
}

// --- Images -------------------------------------------------------------------

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

// POST /products/{id}/images/upload (multipart) — the backend sends the file
// to Cloudinary. `variantId` ties the image to one colour; omit for a general
// image. Do NOT set Content-Type here: the browser must add the multipart
// boundary itself.
export async function uploadProductImage(
  productId: string,
  input: { file: File; variantId?: string; sortOrder?: number },
): Promise<void> {
  if (USE_MOCKS) throw new Error("Image upload needs the real backend (turn off NEXT_PUBLIC_USE_MOCKS).");
  if (!ACCEPTED_IMAGE_TYPES.includes(input.file.type)) throw new Error("Use a JPG, PNG or WebP image.");
  if (input.file.size > MAX_IMAGE_BYTES) throw new Error("Image is larger than 5 MB.");

  const form = new FormData();
  form.append("file", input.file);
  if (input.variantId) form.append("product_variant_id", input.variantId);
  form.append("sort_order", String(input.sortOrder ?? 0));

  const res = await apiFetch(`/products/${productId}/images/upload`, { method: "POST", body: form });
  if (!res.ok) throw new Error("Failed to upload image");
}

export async function deleteProductImage(productId: string, imageId: string): Promise<void> {
  if (USE_MOCKS) throw new Error("Image changes need the real backend (turn off NEXT_PUBLIC_USE_MOCKS).");
  const res = await apiFetch(`/products/${productId}/images/${imageId}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete image");
}

// POST /products/{id}/bundles and DELETE /products/{id}/bundles/{bundledProductId}
export async function addProductBundle(productId: string, bundledProductId: string): Promise<void> {
  if (USE_MOCKS) throw new Error("Bundles need the real backend (turn off NEXT_PUBLIC_USE_MOCKS).");
  const res = await apiFetch(`/products/${productId}/bundles`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ bundled_product_id: Number(bundledProductId) }),
  });
  if (!res.ok) throw new Error(await readError(res, "Failed to add product to bundle"));
}

export async function removeProductBundle(productId: string, bundledProductId: string): Promise<void> {
  if (USE_MOCKS) throw new Error("Bundles need the real backend (turn off NEXT_PUBLIC_USE_MOCKS).");
  const res = await apiFetch(`/products/${productId}/bundles/${bundledProductId}`, { method: "DELETE" });
  if (!res.ok) throw new Error(await readError(res, "Failed to remove product from bundle"));
}

// Show the backend's own reason (e.g. "already bundled") when it sends one.
async function readError(res: Response, fallback: string): Promise<string> {
  const body = await res.json().catch(() => null);
  const message = Array.isArray(body?.message) ? body.message.join(", ") : body?.message;
  return typeof message === "string" && message ? message : fallback;
}