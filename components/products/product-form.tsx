"use client";

import { useEffect, useState,ReactNode } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { StagedImagesField, type StagedImage } from "@/components/products/staged-images-field";
import {
  productFormSchema,
  type ProductFormInput,
  type ProductFormValues,
} from "@/lib/validators/product";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { HugeiconsIcon } from "@hugeicons/react";
import { PlusSignIcon, Delete02Icon, MinusSignIcon } from "@hugeicons/core-free-icons";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useCategories } from "@/lib/hooks/use-categories";

interface ProductFormProps {
  title: string;
  defaultValues?: Partial<ProductFormInput>;
  // `variantKeys` are stable keys of the colour rows, in the same order as
  // values.variants (used to match staged images to the colours they belong to).
  onSubmit: (values: ProductFormValues, variantKeys: string[]) => void;
  isSubmitting?: boolean;
  // Only passed on the Add Product page, where images are picked before the
  // product exists. The edit page passes ProductImagesManager via `mediaSlot`.
  stagedImages?: StagedImage[];
  onStagedImagesChange?: (next: StagedImage[]) => void;
  mediaSlot?: ReactNode;
}

function sanitizePrice(value: string): string {
  // Remove any character that is not a digit or decimal point
  let clean = value.replace(/[^0-9.]/g, "");

  // Only allow a single decimal point
  const dotIndex = clean.indexOf(".");
  if (dotIndex !== -1) {
    clean =
      clean.slice(0, dotIndex + 1) +
      clean.slice(dotIndex + 1).replace(/\./g, "");
  }

  // If starts with ".", prepend 0
  if (clean.startsWith(".")) {
    clean = "0" + clean;
  }

  // Handle leading zeroes
  if (clean.includes(".")) {
    const [intPart, decPart] = clean.split(".");
    const normalizedInt = intPart.replace(/^0+(?=\d)/, "");
    clean = (normalizedInt || "0") + "." + decPart;
  } else {
    // Integer only: remove leading zeroes (e.g. "05" -> "5", "00" -> "0")
    if (clean.length > 1 && clean.startsWith("0")) {
      clean = clean.replace(/^0+/, "") || "0";
    }
  }

  return clean;
}

function sanitizeStock(value: string): string {
  // Stock cannot have decimals, signs, symbols or letters: whole numbers only
  const integerOnly = value.split(".")[0];
  let clean = integerOnly.replace(/[^0-9]/g, "");

  // Strip leading zeroes (e.g. "05" -> "5", "00" -> "0")
  if (clean.length > 1 && clean.startsWith("0")) {
    clean = clean.replace(/^0+/, "") || "0";
  }

  return clean;
}

export function ProductForm({
  title,
  defaultValues,
  onSubmit,
  isSubmitting,
  stagedImages,
  onStagedImagesChange,
  mediaSlot,
}: ProductFormProps) {
  const router = useRouter();
  const { data: categories, isLoading: isCategoriesLoading } = useCategories();

  const topLevelCategories = categories?.filter((c) => !c.parentId) || [];
  const subcategories = categories?.filter((c) => c.parentId) || [];

  const {
    register,
    handleSubmit,
    control,
    watch,
    getValues,
    setValue,
    formState: { errors, isDirty },
  } = useForm<ProductFormInput, unknown, ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: "",
      description: "",
      price: "" as unknown as number,
      discountPrice: "" as unknown as number | undefined,
      categoryId: "",
      isFeatured: false,
      isBestSelling: false,
      isNewArrival: false,
      isPreorder: false,
      variants: [
        {
          id: `new-${crypto.randomUUID()}`,
          color: "",
          stock: "" as unknown as number,
          price: "" as unknown as number | undefined,
          discountPrice: "" as unknown as number | undefined,
        },
      ],
      ...defaultValues,
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "variants",
  });  const [confirmLeave, setConfirmLeave] = useState(false);
  const hasUnsaved = isDirty || !!stagedImages?.length;

  // Warns on refresh or tab close while there are unsaved changes.
  useEffect(() => {
    if (!hasUnsaved) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasUnsaved]);



  const handlePriceKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Allow navigation and system shortcuts
    if (
      e.key === "Backspace" ||
      e.key === "Delete" ||
      e.key === "Tab" ||
      e.key === "Escape" ||
      e.key === "Enter" ||
      e.key === "ArrowLeft" ||
      e.key === "ArrowRight" ||
      e.key === "ArrowUp" ||
      e.key === "ArrowDown" ||
      e.key === "Home" ||
      e.key === "End" ||
      e.ctrlKey ||
      e.metaKey
    ) {
      return;
    }

    // Disallow typing 0 if the field already has a lone 0
    if (e.key === "0" && e.currentTarget.value === "0") {
      e.preventDefault();
      return;
    }

    // If the field is currently just "0", typing 1-9 replaces the 0
    if (e.currentTarget.value === "0" && /^[1-9]$/.test(e.key)) {
      e.currentTarget.value = "";
      return;
    }

    // Allow decimal point only if not already present
    if (e.key === "." && !e.currentTarget.value.includes(".")) {
      return;
    }

    // Allow digits 0-9
    if (/^[0-9]$/.test(e.key)) {
      return;
    }

    // Block everything else (+, -, e, E, letters, symbols, second dot)
    e.preventDefault();
  };

  const handleStockKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Allow navigation and system shortcuts
    if (
      e.key === "Backspace" ||
      e.key === "Delete" ||
      e.key === "Tab" ||
      e.key === "Escape" ||
      e.key === "Enter" ||
      e.key === "ArrowLeft" ||
      e.key === "ArrowRight" ||
      e.key === "ArrowUp" ||
      e.key === "ArrowDown" ||
      e.key === "Home" ||
      e.key === "End" ||
      e.ctrlKey ||
      e.metaKey
    ) {
      return;
    }

    // Disallow typing 0 if the field already has a lone 0
    if (e.key === "0" && e.currentTarget.value === "0") {
      e.preventDefault();
      return;
    }

    // If the field is currently just "0", typing 1-9 replaces the 0
    if (e.currentTarget.value === "0" && /^[1-9]$/.test(e.key)) {
      e.currentTarget.value = "";
      return;
    }

    // Allow digits 0-9 only (no dot, no signs, no letters)
    if (/^[0-9]$/.test(e.key)) {
      return;
    }

    // Block everything else
    e.preventDefault();
  };

  const {
    onChange: onPriceChange,
    onBlur: onPriceBlur,
    ...priceRegister
  } = register("price");

  const {
    onChange: onDiscountPriceChange,
    onBlur: onDiscountPriceBlur,
    ...discountPriceRegister
  } = register("discountPrice");

  const stepVariantStock = (index: number, delta: number) => {
    const raw = getValues(`variants.${index}.stock`);
    const current = Number(raw);
    const base = Number.isFinite(current) && current >= 0 ? Math.floor(current) : 0;
    const next = Math.max(0, base + delta);
    setValue(`variants.${index}.stock`, next as unknown as number, {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  return (
    <form
      onSubmit={handleSubmit((values) => onSubmit(values, fields.map((f) => f.id)))}
      className="space-y-5"
    >
    <h1 className="text-xl font-semibold tracking-tight">{title}</h1>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <section className="space-y-4 rounded-xl border border-border bg-card p-5">
            <h2 className="text-sm font-semibold">Product Information</h2>

            <div className="space-y-1.5">
              <Label htmlFor="product-name">Product Name</Label>
              <Input id="product-name" {...register("name")} />
              {errors.name && (
                <p className="text-xs text-destructive">{errors.name.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="product-description">Description</Label>
              <Textarea id="product-description" {...register("description")} rows={4} />
              {errors.description && (
                <p className="text-xs text-destructive">
                  {errors.description.message}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="product-price">Price (৳)</Label>
                <Input
                  id="product-price"
                  type="number"
                  step="any"
                  min="0"
                  placeholder="0.00"
                  {...priceRegister}
                  onChange={(e) => {
                    const clean = sanitizePrice(e.target.value);
                    e.target.value = clean;
                    onPriceChange(e);
                  }}
                  onBlur={(e) => {
                    if (e.target.value.endsWith(".")) {
                      e.target.value = e.target.value.slice(0, -1);
                    }
                    onPriceBlur(e);
                  }}
                  onKeyDown={handlePriceKeyDown}
                />
                {errors.price && (
                  <p className="text-xs text-destructive">{errors.price.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="product-discount-price">
                  Discounted Price (৳){" "}
                  <span className="text-xs font-normal text-muted-foreground">
                    (Optional)
                  </span>
                </Label>
                <Input
                  id="product-discount-price"
                  type="number"
                  step="any"
                  min="0"
                  placeholder="No discount"
                  {...discountPriceRegister}
                  onChange={(e) => {
                    const clean = sanitizePrice(e.target.value);
                    e.target.value = clean;
                    onDiscountPriceChange(e);
                  }}
                  onBlur={(e) => {
                    if (e.target.value.endsWith(".")) {
                      e.target.value = e.target.value.slice(0, -1);
                    }
                    onDiscountPriceBlur(e);
                  }}
                  onKeyDown={handlePriceKeyDown}
                />
                {errors.discountPrice && (
                  <p className="text-xs text-destructive">
                    {errors.discountPrice.message}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select
                value={watch("categoryId")}
                onValueChange={(value) => setValue("categoryId", value ?? "", { shouldDirty: true })}
                items={topLevelCategories.map((parent) => ({
                  items: [
                    { value: parent.id, label: `${parent.name} (General)` },
                    ...subcategories
                      .filter((c) => c.parentId === parent.id)
                      .map((child) => ({ value: child.id, label: child.name })),
                  ],
                }))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue
                    placeholder={
                      isCategoriesLoading
                        ? "Loading categories..."
                        : "Select a category"
                    }
                  />
                </SelectTrigger>
                <SelectContent className="max-h-80">
                  {isCategoriesLoading ? (
                    <div className="p-3 text-sm text-muted-foreground">
                      Loading categories...
                    </div>
                  ) : topLevelCategories.length === 0 ? (
                    <div className="p-3 text-sm text-muted-foreground">
                      No categories found
                    </div>
                  ) : (
                    topLevelCategories.map((parent, idx) => {
                      const children = subcategories.filter(
                        (c) => c.parentId === parent.id,
                      );
                      return (
                        <SelectGroup key={parent.id}>
                          {idx > 0 && <SelectSeparator />}
                          <SelectLabel>{parent.name}</SelectLabel>
                          <SelectItem value={parent.id} className="font-medium">
                            {parent.name} (General)
                          </SelectItem>
                          {children.map((child) => (
                            <SelectItem
                              key={child.id}
                              value={child.id}
                              className="pl-6 text-foreground/90"
                            >
                              <span className="mr-1.5 select-none text-muted-foreground/60">
                                ↳
                              </span>
                              <span>{child.name}</span>
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      );
                    })
                  )}
                </SelectContent>
              </Select>
              {errors.categoryId && (
                <p className="text-xs text-destructive">
                  {errors.categoryId.message}
                </p>
              )}
            </div>
          </section>

                    <section className="space-y-3 rounded-xl border border-border bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">Color Variants &amp; Stock</h2>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  append({
                    id: `new-${crypto.randomUUID()}`,
                    color: "",
                    stock: "" as unknown as number,
                    price: "" as unknown as number | undefined,
                    discountPrice: "" as unknown as number | undefined,
                  })
                }
              >
                <HugeiconsIcon icon={PlusSignIcon} size={14} />
                Add Color
              </Button>
            </div>

            <p className="text-[11px] text-muted-foreground">
              Leave Price / Discounted Price blank to use the product&apos;s base
              price above — only fill them in for a color that costs differently.
            </p>

            {/* Column headings: desktop only */}
            <div className="hidden gap-2 px-0.5 sm:grid sm:grid-cols-[1.2fr_1fr_0.9fr_0.9fr_auto]">
              <span className="text-[11px] text-muted-foreground">Color</span>
              <span className="text-[11px] text-muted-foreground">Stock</span>
              <span className="text-[11px] text-muted-foreground">Price (৳)</span>
              <span className="text-[11px] text-muted-foreground">
                Discounted (৳)
              </span>
              <span className="w-8" />
            </div>

            <div className="space-y-2">
              {fields.map((field, index) => {
                const { onChange: onStockChange, ...stockRegister } = register(
                  `variants.${index}.stock`,
                );
                const { onChange: onVariantPriceChange, ...variantPriceRegister } =
                  register(`variants.${index}.price`);
                const {
                  onChange: onVariantDiscountChange,
                  ...variantDiscountRegister
                } = register(`variants.${index}.discountPrice`);

                return (
                  <div
                    key={field.id}
                    className="grid grid-cols-2 items-start gap-2 rounded-lg border border-border p-3 sm:grid-cols-[1.2fr_1fr_0.9fr_0.9fr_auto] sm:border-0 sm:p-0"
                  >
                    <input type="hidden" {...register(`variants.${index}.id`)} />

                    {/* Color */}
                    <div>
                      <span className="mb-1 block text-[11px] text-muted-foreground sm:hidden">
                        Color
                      </span>
                      <Input
                        placeholder="e.g. Tan"
                        {...register(`variants.${index}.color`)}
                      />
                      {errors.variants?.[index]?.color && (
                        <p className="mt-1 text-xs text-destructive">
                          {errors.variants[index]?.color?.message}
                        </p>
                      )}
                    </div>

                    {/* Stock */}
                    <div>
                      <span className="mb-1 block text-[11px] text-muted-foreground sm:hidden">
                        Stock
                      </span>
                      <div className="flex h-7 items-center overflow-hidden rounded-md border border-input bg-input/20 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30">
                        <Input
                          type="number"
                          min="0"
                          step="1"
                          placeholder="0"
                          className="h-full min-w-0 flex-1 border-0 bg-transparent px-2 text-xs shadow-none focus-visible:ring-0 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                          {...stockRegister}
                          onChange={(e) => {
                            const clean = sanitizeStock(e.target.value);
                            e.target.value = clean;
                            onStockChange(e);
                          }}
                          onKeyDown={handleStockKeyDown}
                        />
                        <button
                          type="button"
                          aria-label="Decrease stock"
                          onClick={() => stepVariantStock(index, -1)}
                          className="flex h-full w-6 shrink-0 items-center justify-center border-l border-input text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                          <HugeiconsIcon icon={MinusSignIcon} size={12} />
                        </button>
                        <button
                          type="button"
                          aria-label="Increase stock"
                          onClick={() => stepVariantStock(index, 1)}
                          className="flex h-full w-6 shrink-0 items-center justify-center border-l border-input text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                          <HugeiconsIcon icon={PlusSignIcon} size={12} />
                        </button>
                      </div>
                    </div>

                    {/* Price */}
                    <div>
                      <span className="mb-1 block text-[11px] text-muted-foreground sm:hidden">
                        Price (৳)
                      </span>
                      <Input
                        type="number"
                        step="any"
                        min="0"
                        placeholder="Base price"
                        {...variantPriceRegister}
                        onChange={(e) => {
                          e.target.value = sanitizePrice(e.target.value);
                          onVariantPriceChange(e);
                        }}
                        onKeyDown={handlePriceKeyDown}
                      />
                    </div>

                    {/* Discounted price */}
                    <div>
                      <span className="mb-1 block text-[11px] text-muted-foreground sm:hidden">
                        Discounted (৳)
                      </span>
                      <Input
                        type="number"
                        step="any"
                        min="0"
                        placeholder="No discount"
                        {...variantDiscountRegister}
                        onChange={(e) => {
                          e.target.value = sanitizePrice(e.target.value);
                          onVariantDiscountChange(e);
                        }}
                        onKeyDown={handlePriceKeyDown}
                      />
                      {errors.variants?.[index]?.discountPrice && (
                        <p className="mt-1 text-xs text-destructive">
                          {errors.variants[index]?.discountPrice?.message}
                        </p>
                      )}
                    </div>

                    {/* Delete */}
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="col-span-2 justify-self-end sm:col-span-1"
                      disabled={fields.length === 1}
                      onClick={() => remove(index)}
                      title="Remove color"
                    >
                      <HugeiconsIcon
                        icon={Delete02Icon}
                        size={16}
                        className="text-destructive"
                      />
                    </Button>
                  </div>
                );
              })}
            </div>
            {errors.variants && !Array.isArray(errors.variants) && (
              <p className="text-xs text-destructive">{errors.variants.message}</p>
            )}
          </section>

          <section className="space-y-3.5 rounded-xl border border-border bg-card p-5">
            <h2 className="text-sm font-semibold">Promotion &amp; Visibility</h2>

            <div className="flex items-center gap-2.5">
              <Switch
                checked={watch("isFeatured")}
                onCheckedChange={(checked) => setValue("isFeatured", checked, { shouldDirty: true })}
              />
              <Label>Show in Featured/Trending section</Label>
            </div>
            <div className="flex items-center gap-2.5">
              <Switch
                checked={watch("isBestSelling")}
                onCheckedChange={(checked) => setValue("isBestSelling",  checked, { shouldDirty: true })}
              />
              <Label>Best seller</Label>
            </div>
            <div className="flex items-center gap-2.5">
              <Switch
                checked={watch("isNewArrival")}
                onCheckedChange={(checked) => setValue("isNewArrival",  checked, { shouldDirty: true })}
              />
              <Label>New arrival</Label>
            </div>
            <div className="flex items-start gap-2.5">
              <Switch
                checked={watch("isPreorder")}
                onCheckedChange={(checked) => setValue("isPreorder",  checked, { shouldDirty: true })}
              />
              <div className="space-y-0.5">
                <Label>Allow pre-order</Label>
                <p className="text-xs text-muted-foreground">
                  Customers can order this even at zero stock. Pre-orders don&apos;t
                  check or reduce stock, and show up on the Pre-orders page.
                </p>
              </div>
            </div>
          </section>
        </div>

        <div className="lg:col-span-5">
          {mediaSlot}
          {stagedImages && onStagedImagesChange && (
            <StagedImagesField
              variants={fields.map((f, i) => ({
                key: f.id,
                color: watch(`variants.${i}.color`) ?? "",
              }))}
              value={stagedImages}
              onChange={onStagedImagesChange}
            />
          )}
        </div>
      </div>
            <div className="sticky bottom-0 z-10 flex items-center justify-end gap-2 rounded-xl border border-border bg-card/95 px-4 py-3 shadow-lg backdrop-blur">
        {hasUnsaved && (
          <span className="mr-auto text-xs text-muted-foreground">Unsaved changes</span>
        )}
        <Button
          type="button"
          variant="outline"
          onClick={() => (hasUnsaved ? setConfirmLeave(true) : router.push("/products"))}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : "Save Product"}
        </Button>
      </div>

      <AlertDialog open={confirmLeave} onOpenChange={setConfirmLeave}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard changes?</AlertDialogTitle>
            <AlertDialogDescription>Your unsaved changes will be lost.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep editing</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => router.push("/products")}>
              Discard
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  );
}