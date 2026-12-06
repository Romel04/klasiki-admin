import type { Review } from "@/types/review";
import { apiFetch, apiJsonAll } from "@/lib/api/http";

const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS === "true";

// GET /reviews (admin, includes unapproved), PATCH /reviews/{id}/approve and
// DELETE /reviews/{id} are confirmed in Swagger. The response row shape isn't
// documented, so the mapper below reads the likely snake_case names and
// falls back gracefully — check one real row if a field ever looks empty.
interface ApiReview {
  id: number | string;
  product_id?: number | string;
  product?: { id: number | string } | null;
  reviewer_name?: string;
  rating: number | string;
  comment?: string | null;
  image_urls?: string[] | null;
  images?: { image_url?: string; url?: string }[] | string[] | null;
  is_approved?: boolean;
  created_at: string;
}

function fromApi(r: ApiReview): Review {
  const imageUrls =
    r.image_urls ??
    (Array.isArray(r.images)
      ? (r.images as (string | { image_url?: string; url?: string })[])
          .map((i) => (typeof i === "string" ? i : (i.image_url ?? i.url ?? "")))
          .filter(Boolean)
      : []);

  return {
    id: String(r.id),
    productId: String(r.product_id ?? r.product?.id ?? ""),
    reviewerName: r.reviewer_name ?? "Anonymous",
    rating: Number(r.rating),
    comment: r.comment ?? undefined,
    imageUrls,
    isApproved: r.is_approved ?? false,
    createdAt: r.created_at,
  };
}

export async function getReviews(): Promise<Review[]> {
  if (USE_MOCKS) return [];
  const data = await apiJsonAll<ApiReview>("/reviews", "Failed to fetch reviews");
  return data.map(fromApi);
}

export async function approveReview(id: string): Promise<void> {
  if (USE_MOCKS) return;
  const res = await apiFetch(`/reviews/${id}/approve`, { method: "PATCH" });
  if (!res.ok) throw new Error("Failed to approve review");
}

export async function deleteReview(id: string): Promise<void> {
  if (USE_MOCKS) return;
  const res = await apiFetch(`/reviews/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete review");
}