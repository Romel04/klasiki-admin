import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  setProductActive,
  uploadProductImage,
  deleteProductImage,
  addProductBundle,
  removeProductBundle,
} from "@/lib/api/products";
import { useCategories } from "@/lib/hooks/use-categories";
import type { UpdateProductInput } from "@/types/product";

// The real /products endpoint doesn't return a nested category object, only
// category_id — so categoryName from the API layer is just a placeholder
// ("Uncategorized"). Join against the already-cached categories list here to
// show the real name, without every consumer of useProducts needing to do it.
export function useProducts() {
  const productsQuery = useQuery({ queryKey: ["products"], queryFn: getProducts });
  const categoriesQuery = useCategories();

  const data = productsQuery.data?.map((product) => {
    const category = categoriesQuery.data?.find((c) => c.id === product.categoryId);
    return category ? { ...product, categoryName: category.name } : product;
  });

  return { ...productsQuery, data };
}

export function useProduct(id: string) {
  return useQuery({ queryKey: ["products", id], queryFn: () => getProduct(id), enabled: !!id });
}

export function useCreateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createProduct,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["products"] }),
  });
}

export function useUpdateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateProductInput }) => updateProduct(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["products", id] });
    },
  });
}

export function useDeleteProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteProduct,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["products"] }),
  });
}

export function useSetProductActive() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) => setProductActive(id, active),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["products", id] });
    },
  });
}

export function useUploadProductImage(productId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { file: File; variantId?: string; sortOrder?: number }) =>
      uploadProductImage(productId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["products", productId] }),
  });
}

export function useDeleteProductImage(productId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (imageId: string) => deleteProductImage(productId, imageId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["products", productId] }),
  });
}

export function useAddProductBundle(productId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (bundledProductId: string) => addProductBundle(productId, bundledProductId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["products", productId] }),
  });
}

export function useRemoveProductBundle(productId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (bundledProductId: string) => removeProductBundle(productId, bundledProductId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["products", productId] }),
  });
}