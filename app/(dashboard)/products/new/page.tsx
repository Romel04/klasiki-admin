"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ProductForm } from "@/components/products/product-form";
import { GENERAL_TARGET, type StagedImage } from "@/components/products/staged-images-field";
import { useCreateProduct } from "@/lib/hooks/use-products";
import { uploadProductImage } from "@/lib/api/products";
import type { Product } from "@/types/product";
import type { ProductFormValues } from "@/lib/validators/product";

export default function NewProductPage() {
  const router = useRouter();
  const createProduct = useCreateProduct();
  const [stagedImages, setStagedImages] = useState<StagedImage[]>([]);
  const [uploading, setUploading] = useState(false);

  // The backend needs the product id before it accepts images, so they're
  // uploaded one by one right after the product (and its colours) exist.
  // Returns the names of any files that failed.
  async function uploadStaged(product: Product, variantKeys: string[]): Promise<string[]> {
    const failed: string[] = [];
    const nextOrder = new Map<string, number>(); // per colour group: front=0, side=1, ...

    for (const img of stagedImages) {
      const variantIndex = img.target === GENERAL_TARGET ? -1 : variantKeys.indexOf(img.target);
      const variantId = variantIndex >= 0 ? product.variants[variantIndex]?.id : undefined;
      const group = variantId ?? GENERAL_TARGET;
      const sortOrder = nextOrder.get(group) ?? 0;
      try {
        await uploadProductImage(product.id, { file: img.file, variantId, sortOrder });
        nextOrder.set(group, sortOrder + 1);
      } catch {
        failed.push(img.file.name);
      }
    }
    return failed;
  }

  function handleSubmit(values: ProductFormValues, variantKeys: string[]) {
    createProduct.mutate(
      {
        name: values.name,
        description: values.description,
        price: values.price,
        discountPrice: values.discountPrice,
        categoryId: values.categoryId,
        isFeatured: values.isFeatured,
        isBestSelling: values.isBestSelling,
        isNewArrival: values.isNewArrival,
        isPreorder: values.isPreorder,
        variants: values.variants.map((v) => ({
          id: v.id ?? `new-${crypto.randomUUID()}`,
          color: v.color,
          stock: v.stock,
          price: v.price,
          discountPrice: v.discountPrice,
        })),
      },
      {
        onSuccess: async (product) => {
          if (stagedImages.length === 0) {
            toast.success(`Product "${product.name}" created successfully`);
            router.push("/products");
            return;
          }

          setUploading(true);
          const failed = await uploadStaged(product, variantKeys);
          setUploading(false);
          stagedImages.forEach((i) => URL.revokeObjectURL(i.previewUrl));

          if (failed.length === 0) {
            toast.success(`Product "${product.name}" created with ${stagedImages.length} image${stagedImages.length === 1 ? "" : "s"}`);
            router.push("/products");
          } else {
            // The product exists; send the admin to its edit page to retry the
            // failed images there rather than losing them silently.
            toast.error(
              `Product created, but ${failed.length} image${failed.length === 1 ? "" : "s"} failed to upload (${failed.join(", ")}). Add them again below.`,
            );
            router.push(`/products/${product.id}/edit`);
          }
        },
        onError: (err) => {
          toast.error(err instanceof Error ? err.message : "Failed to create product");
        },
      },
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-semibold">Add Product</h1>
      <ProductForm
        onSubmit={handleSubmit}
        isSubmitting={createProduct.isPending || uploading}
        stagedImages={stagedImages}
        onStagedImagesChange={setStagedImages}
      />
    </div>
  );
}