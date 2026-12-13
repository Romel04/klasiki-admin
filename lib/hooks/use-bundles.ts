import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { addProductBundle, getProduct, getProducts, removeProductBundle } from "@/lib/api/products";
import type { Product } from "@/types/product";

export interface Bundle {
  product: Product;
  bundledIds: string[];
}

// The backend has no "list all bundles" endpoint, and GET /products doesn't
// include them, so each product has to be fetched on its own. Done 5 at a time
// to go easy on the free-tier server.
async function getBundles() {
  const products = await getProducts();
  const bundles: Bundle[] = [];
  let listSeen = products.length === 0;

  for (let i = 0; i < products.length; i += 5) {
    const details = await Promise.all(products.slice(i, i + 5).map((p) => getProduct(p.id)));
    for (const product of details) {
      if (product.bundledProductIds === undefined) continue;
      listSeen = true;
      if (product.bundledProductIds.length > 0) {
        bundles.push({ product, bundledIds: product.bundledProductIds });
      }
    }
  }

  // listSeen = false means no response had a bundle list, which is not the
  // same as "there are no bundles".
  return { products, bundles, listSeen };
}

export function useBundles() {
  return useQuery({ queryKey: ["bundles"], queryFn: getBundles, refetchOnMount: "always" });
}

interface BundlePair {
  productId: string;
  bundledProductId: string;
}

function useBundleMutation(run: (productId: string, bundledProductId: string) => Promise<void>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, bundledProductId }: BundlePair) => run(productId, bundledProductId),
    onSuccess: (_, { productId }) => {
      queryClient.invalidateQueries({ queryKey: ["products", productId] });
      return queryClient.invalidateQueries({ queryKey: ["bundles"] });
    },
  });
}

export const useCreateBundlePair = () => useBundleMutation(addProductBundle);
export const useDeleteBundlePair = () => useBundleMutation(removeProductBundle);