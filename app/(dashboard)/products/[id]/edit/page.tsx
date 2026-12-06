"use client";

import { use } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ProductForm } from "@/components/products/product-form";
import { ProductImagesManager } from "@/components/products/product-images-manager";
import { useProduct, useUpdateProduct } from "@/lib/hooks/use-products";
import type { ProductFormValues } from "@/lib/validators/product";

interface EditProductPageProps {
  params: Promise<{ id: string }>;
}

export default function EditProductPage({ params }: EditProductPageProps) {
  const { id } = use(params);
  const router = useRouter();
  const { data: product, isPending, error } = useProduct(id);
  const updateProduct = useUpdateProduct();

  function handleSubmit(values: ProductFormValues) {
    const submittedIds = new Set(
      values.variants.map((v) => v.id).filter((vid): vid is string => !!vid),
    );
    const removedVariantIds = (product?.variants ?? [])
      .map((v) => v.id)
      .filter((vid) => !submittedIds.has(vid));

    updateProduct.mutate(
      {
        id,
        data: {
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
          removedVariantIds,
        },
      },
      {
        onSuccess: (updated) => {
          toast.success(`Product "${updated.name}" updated successfully`);
          router.push("/products");
        },
        onError: (err) => {
          toast.error(
            err instanceof Error ? err.message : "Failed to update product",
          );
        },
      },
    );
  }

  if (isPending) {
    return <p className="text-sm text-muted-foreground">Loading product...</p>;
  }

  if (error || !product) {
    return <p className="text-sm text-destructive">Failed to load product.</p>;
  }

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-semibold">Edit Product</h1>
      <ProductForm
        key={product.id}
        defaultValues={{
          name: product.name,
          description: product.description,
          price: product.price,
          discountPrice: product.discountPrice,
          categoryId: product.categoryId,
          isFeatured: product.isFeatured,
          isBestSelling: product.isBestSelling,
          isNewArrival: product.isNewArrival,
          isPreorder: product.isPreorder,
          variants: product.variants.map((v) => ({
            id: v.id,
            color: v.color,
            stock: v.stock,
            price: v.price,
            discountPrice: v.discountPrice,
          })),
        }}
        onSubmit={handleSubmit}
        isSubmitting={updateProduct.isPending}
      />
      <ProductImagesManager product={product} />
    </div>
  );
}