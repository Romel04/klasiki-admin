"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import type { Product } from "@/types/product";
import { useUploadProductImage, useDeleteProductImage } from "@/lib/hooks/use-products";
import { ACCEPTED_IMAGE_TYPES, MAX_IMAGE_BYTES } from "@/lib/api/products";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { HugeiconsIcon } from "@hugeicons/react";
import { Delete02Icon } from "@hugeicons/core-free-icons";

const GENERAL = "general";

export function ProductImagesManager({ product }: { product: Product }) {
  const upload = useUploadProductImage(product.id);
  const remove = useDeleteProductImage(product.id);
  const fileRef = useRef<HTMLInputElement>(null);
  const [target, setTarget] = useState<string>(GENERAL);
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);

  // Only saved variants (real backend ids) can own an image.
  const savedVariants = product.variants.filter((v) => !v.id.startsWith("new-"));

  const groups = [
    { key: GENERAL, label: "General (all colours)", images: product.images.filter((i) => !i.variantId) },
    ...savedVariants.map((v) => ({
      key: v.id,
      label: v.color,
      images: product.images.filter((i) => i.variantId === v.id),
    })),
  ];

  function pickFiles(list: FileList | null) {
    const picked = Array.from(list ?? []);
    const valid = picked.filter((f) => {
      if (!ACCEPTED_IMAGE_TYPES.includes(f.type)) {
        toast.error(`${f.name}: use a JPG, PNG or WebP image.`);
        return false;
      }
      if (f.size > MAX_IMAGE_BYTES) {
        toast.error(`${f.name}: larger than 5 MB.`);
        return false;
      }
      return true;
    });
    setFiles(valid);
  }

  async function handleUpload() {
    if (files.length === 0) return;
    setBusy(true);
    const variantId = target === GENERAL ? undefined : target;
    // New images go after the ones already in this group (front=0, side=1, ...).
    const existing = product.images.filter((i) => (variantId ? i.variantId === variantId : !i.variantId));
    let sortOrder = existing.length ? Math.max(...existing.map((i) => i.sortOrder)) + 1 : 0;

    let done = 0;
    // One at a time keeps the order predictable and avoids hammering the
    // free-tier backend with parallel uploads.
    for (const file of files) {
      try {
        await upload.mutateAsync({ file, variantId, sortOrder });
        sortOrder += 1;
        done += 1;
      } catch (err) {
        toast.error(`${file.name}: ${err instanceof Error ? err.message : "upload failed"}`);
      }
    }
    setBusy(false);
    setFiles([]);
    if (fileRef.current) fileRef.current.value = "";
    if (done > 0) toast.success(done === 1 ? "Image uploaded" : `${done} images uploaded`);
  }

  function handleDelete(imageId: string) {
    remove.mutate(imageId, {
      onSuccess: () => toast.error("Image deleted"),
      onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to delete image"),
    });
  }

  return (
    <section className="max-w-2xl space-y-4 border-t border-border pt-6">
      <div>
        <h2 className="text-sm font-semibold">Images</h2>
        <p className="text-xs text-muted-foreground">
          Upload JPG, PNG or WebP up to 5 MB. Pick a colour to show an image only when that colour is
          selected on the storefront, or &quot;General&quot; for every colour. Images show in the order
          they were uploaded (front, side, back…).
        </p>
      </div>

      <div className="space-y-3 rounded-md border border-border p-3">
        <div className="space-y-1.5">
          <Label htmlFor="image-target">Add to</Label>
          <select
            id="image-target"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            className="h-9 w-full rounded-md border border-input bg-input/20 px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
          >
            <option value={GENERAL}>General (all colours)</option>
            {savedVariants.map((v) => (
              <option key={v.id} value={v.id}>
                {v.color}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="image-files">Files</Label>
          <input
            ref={fileRef}
            id="image-files"
            type="file"
            multiple
            accept={ACCEPTED_IMAGE_TYPES.join(",")}
            onChange={(e) => pickFiles(e.target.files)}
            className="block w-full text-xs file:mr-3 file:rounded-md file:border file:border-input file:bg-transparent file:px-3 file:py-1.5 file:text-xs"
          />
        </div>

        <Button type="button" size="sm" disabled={busy || files.length === 0} onClick={handleUpload}>
          {busy ? "Uploading..." : files.length > 1 ? `Upload ${files.length} images` : "Upload image"}
        </Button>
      </div>

      <div className="space-y-4">
        {groups.map((g) => (
          <div key={g.key} className="space-y-2">
            <div className="text-xs font-medium">
              {g.label} <span className="text-muted-foreground">({g.images.length})</span>
            </div>
            {g.images.length === 0 ? (
              <p className="text-xs text-muted-foreground">No images yet.</p>
            ) : (
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                {g.images.map((img) => (
                  <div key={img.id} className="group relative aspect-square overflow-hidden rounded-md border border-border bg-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.url} alt="" className="h-full w-full object-cover" />
                    <Button
                      type="button"
                      size="icon"
                      variant="secondary"
                      title="Delete image"
                      disabled={remove.isPending}
                      onClick={() => handleDelete(img.id)}
                      className="absolute right-1 top-1 size-7"
                    >
                      <HugeiconsIcon icon={Delete02Icon} size={14} className="text-destructive" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}