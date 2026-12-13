"use client";

import { use } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ProductForm } from "@/components/products/product-form";
import { ProductImagesManager } from "@/components/products/product-images-manager";
import { ProductBundlesManager } from "@/components/products/product-bundles-manager";
import { useProduct, useUpdateProduct } from "@/lib/hooks/use-products";
import type { ProductFormValues } from "@/lib/validators/product";
import { Skeleton } from "@/components/ui/skeleton";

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
    return (
      <div className="space-y-5" aria-busy="true" aria-label="Loading product">
        <Skeleton className="h-7 w-40" />
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <Skeleton className="h-80 rounded-xl" />
            <Skeleton className="h-40 rounded-xl" />
          </div>
          <Skeleton className="h-64 rounded-xl lg:col-span-5" />
        </div>
      </div>
    );
  }

  if (error || !product) {
    return <p className="text-sm text-destructive">Failed to load product.</p>;
  }

  return (
    <ProductForm
      key={product.id}
      title="Edit Product"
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
      mediaSlot={
        <div className="space-y-6">
          <ProductImagesManager product={product} />
          <ProductBundlesManager product={product} />
        </div>
      }
    />
  );
}