"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { ACCEPTED_IMAGE_TYPES, MAX_IMAGE_BYTES } from "@/lib/api/products";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { HugeiconsIcon } from "@hugeicons/react";
import { Delete02Icon } from "@hugeicons/core-free-icons";

export const GENERAL_TARGET = "general";

// An image picked on the Add Product form. It can't be uploaded yet because
// the backend needs the product's id first, so it waits here and is uploaded
// right after the product is created.
export interface StagedImage {
  id: string;
  file: File;
  previewUrl: string;
  // GENERAL_TARGET, or the stable form key of a colour row.
  target: string;
}

interface Props {
  // Colour rows currently in the form. `key` is stable even if the colour is renamed.
  variants: { key: string; color: string }[];
  value: StagedImage[];
  onChange: (next: StagedImage[]) => void;
}

export function StagedImagesField({ variants, value, onChange }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [target, setTarget] = useState<string>(GENERAL_TARGET);

  // If the chosen colour row was deleted, fall back to "General".
  const activeTarget = target === GENERAL_TARGET || variants.some((v) => v.key === target) ? target : GENERAL_TARGET;

  function pickFiles(list: FileList | null) {
    const added: StagedImage[] = [];
    for (const file of Array.from(list ?? [])) {
      if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
        toast.error(`${file.name}: use a JPG, PNG or WebP image.`);
        continue;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        toast.error(`${file.name}: larger than 5 MB.`);
        continue;
      }
      added.push({
        id: crypto.randomUUID(),
        file,
        previewUrl: URL.createObjectURL(file),
        target: activeTarget,
      });
    }
    if (added.length) onChange([...value, ...added]);
    if (fileRef.current) fileRef.current.value = "";
  }

  function removeImage(id: string) {
    const img = value.find((i) => i.id === id);
    if (img) URL.revokeObjectURL(img.previewUrl);
    onChange(value.filter((i) => i.id !== id));
  }

  const groups = [
    { key: GENERAL_TARGET, label: "General (all colours)" },
    ...variants.map((v) => ({ key: v.key, label: v.color.trim() || "Unnamed colour" })),
  ];

  return (
    <section className="space-y-4 rounded-lg border border-border bg-card p-5">
      <div>
        <h2 className="text-sm font-semibold">Media &amp; Uploads</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Optional now — images upload automatically when you save, or you can add them later.
          JPG, PNG or WebP up to 5 MB each.
        </p>
      </div>

      <div className="space-y-3 rounded-md border border-dashed border-border bg-background/40 p-3.5">
        <div className="space-y-1.5">
          <Label htmlFor="staged-target">Add to</Label>
          <select
            id="staged-target"
            value={activeTarget}
            onChange={(e) => setTarget(e.target.value)}
            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
          >
            {groups.map((g) => (
              <option key={g.key} value={g.key}>
                {g.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="staged-files">Files</Label>
          <input
            ref={fileRef}
            id="staged-files"
            type="file"
            multiple
            accept={ACCEPTED_IMAGE_TYPES.join(",")}
            onChange={(e) => pickFiles(e.target.files)}
            className="hidden"
          />
          <div className="flex items-center gap-2">
            <Button type="button" size="sm" variant="outline" onClick={() => fileRef.current?.click()}>
              Choose Files
            </Button>
            <span className="text-xs text-muted-foreground">
              {value.length === 0 ? "No files chosen" : `${value.length} queued`}
            </span>
          </div>
        </div>
      </div>

      {value.length > 0 && (
        <div className="space-y-4">
          {groups.map((g) => {
            const imgs = value.filter((i) => i.target === g.key);
            if (imgs.length === 0) return null;
            return (
              <div key={g.key} className="space-y-2">
                <div className="text-xs font-medium">
                  {g.label} <span className="text-muted-foreground">({imgs.length})</span>
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  {imgs.map((img) => (
                    <div
                      key={img.id}
                      className="relative aspect-square overflow-hidden rounded-md border border-border bg-muted"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={img.previewUrl} alt="" className="h-full w-full object-cover" />
                      <Button
                        type="button"
                        size="icon"
                        variant="secondary"
                        title="Remove image"
                        onClick={() => removeImage(img.id)}
                        className="absolute right-1.5 top-1.5 size-6 bg-background/85 backdrop-blur-xs hover:bg-background"
                      >
                        <HugeiconsIcon icon={Delete02Icon} size={13} className="text-destructive" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}