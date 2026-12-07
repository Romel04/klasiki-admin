"use client";

import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import type { Product } from "@/types/product";
import {
  orderFormSchema,
  type OrderFormInput,
  type OrderFormValues,
} from "@/lib/validators/order";
import { ORDER_SOURCES } from "@/types/order";
import { useDistricts, useThanas } from "@/lib/hooks/use-locations";
import { useProducts, useProduct } from "@/lib/hooks/use-products";
import { getVariantDisplayPrice } from "@/lib/api/products";
import type {
  UseFormRegister,
  UseFormSetValue,
  FieldErrors,
} from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { HugeiconsIcon } from "@hugeicons/react";
import { PlusSignIcon, Delete02Icon } from "@hugeicons/core-free-icons";

const SOURCE_LABELS: Record<(typeof ORDER_SOURCES)[number], string> = {
  website: "Website",
  facebook: "Facebook",
  whatsapp: "WhatsApp",
  phone: "Phone call",
  other: "Other",
};

interface OrderFormProps {
  title?: string;
  onSubmit: (values: OrderFormValues) => void;
  isSubmitting?: boolean;
}

export function OrderForm({
  title = "Add Order",
  onSubmit,
  isSubmitting,
}: OrderFormProps) {
  const router = useRouter();
  const { data: districts } = useDistricts();
  const { data: products } = useProducts();

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<OrderFormInput, unknown, OrderFormValues>({
    resolver: zodResolver(orderFormSchema),
    defaultValues: {
      customerName: "",
      customerPhone: "",
      customerEmail: "",
      shippingAddress: "",
      billingAddress: "",
      districtId: "",
      thanaId: "",
      source: "website",
      specialNotes: "",
      items: [
        { productId: "", variantId: "", quantity: 1 as unknown as number },
      ],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "items" });
  const districtIdValue = watch("districtId");
  const sourceValue = watch("source");
  const itemsValue = watch("items");
  const { data: thanas } = useThanas(districtIdValue);
  const selectedDistrict = districts?.find((d) => d.id === districtIdValue);
  const queryClient = useQueryClient();

  const subtotal = itemsValue.reduce((sum, item) => {
    const product = products?.find((p) => p.id === item.productId);
    const qty = Number(item.quantity) || 0;
    if (!product) return sum;
    // Prefer whatever unit price the selected color actually costs. The
    // color list only comes from the per-product detail fetch (the /products
    // list endpoint has no variant data), so pull it from the React Query
    // cache if that row has already loaded it; otherwise fall back to the
    // product's base price as an estimate.
    const detail = queryClient.getQueryData<Product>([
      "products",
      item.productId,
    ]);
    const variant = detail?.variants.find((v) => v.id === item.variantId);
    const unitPrice = variant
      ? getVariantDisplayPrice(product.price, variant, product.discountPrice)
      : (product.discountPrice ?? product.price);
    return sum + unitPrice * qty;
  }, 0);
  const deliveryCharge = selectedDistrict?.deliveryCharge ?? 0;
  const total = subtotal + deliveryCharge;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/orders")}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Creating..." : "Create Order"}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <section className="space-y-4 rounded-lg border border-border bg-card p-5">
            <h2 className="text-sm font-semibold">Customer Details</h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Customer Name</Label>
                <Input
                  placeholder="e.g. Nusrat Jahan"
                  {...register("customerName")}
                />
                {errors.customerName && (
                  <p className="text-xs text-destructive">
                    {errors.customerName.message}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label>Phone Number</Label>
                <Input
                  placeholder="e.g. 01711-000000"
                  {...register("customerPhone")}
                />
                {errors.customerPhone && (
                  <p className="text-xs text-destructive">
                    {errors.customerPhone.message}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>
                  Email{" "}
                  <span className="text-xs font-normal text-muted-foreground">
                    (Optional)
                  </span>
                </Label>
                <Input
                  placeholder="jane@example.com"
                  {...register("customerEmail")}
                />
                {errors.customerEmail && (
                  <p className="text-xs text-destructive">
                    {errors.customerEmail.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Order Source</Label>
                <Select
                  value={sourceValue}
                  onValueChange={(val) =>
                    setValue(
                      "source",
                      (val ?? "website") as OrderFormValues["source"],
                      { shouldValidate: true },
                    )
                  }
                  items={ORDER_SOURCES.map((s) => ({
                    value: s,
                    label: SOURCE_LABELS[s],
                  }))}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Where did this order come from?" />
                  </SelectTrigger>
                  <SelectContent>
                    {ORDER_SOURCES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {SOURCE_LABELS[s]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-[11px] text-muted-foreground">
                  Saved as a prefix on the order&apos;s notes.
                </p>
              </div>
            </div>
          </section>

          <section className="space-y-4 rounded-lg border border-border bg-card p-5">
            <h2 className="text-sm font-semibold">Delivery &amp; Notes</h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>District</Label>
                <Select
                  value={districtIdValue}
                  onValueChange={(val) => {
                    setValue("districtId", val ?? "", { shouldValidate: true });
                    // Thanas are scoped to a district — clear the stale choice.
                    setValue("thanaId", "");
                  }}
                  items={
                    districts?.map((d) => ({ value: d.id, label: d.name })) ?? []
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select district" />
                  </SelectTrigger>
                  <SelectContent>
                    {districts?.map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        {d.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedDistrict && (
                  <p className="text-[11px] text-muted-foreground">
                    Delivery charge: ৳
                    {selectedDistrict.deliveryCharge.toLocaleString()}
                  </p>
                )}
                {errors.districtId && (
                  <p className="text-xs text-destructive">
                    {errors.districtId.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>
                  Thana{" "}
                  <span className="text-xs font-normal text-muted-foreground">
                    (Optional)
                  </span>
                </Label>
                <Select
                  value={watch("thanaId") || ""}
                  onValueChange={(val) => setValue("thanaId", val ?? "")}
                  disabled={!districtIdValue}
                  items={
                    thanas?.map((t) => ({ value: t.id, label: t.name })) ?? []
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select thana" />
                  </SelectTrigger>
                  <SelectContent>
                    {thanas?.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Shipping Address</Label>
              <Textarea
                rows={3}
                placeholder="House, road, area..."
                {...register("shippingAddress")}
              />
              {errors.shippingAddress && (
                <p className="text-xs text-destructive">
                  {errors.shippingAddress.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>
                Billing Address{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  (Optional)
                </span>
              </Label>
              <Textarea
                rows={2}
                placeholder="Leave blank to use the shipping address"
                {...register("billingAddress")}
              />
            </div>

            <div className="space-y-1.5">
              <Label>
                Notes{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  (Optional)
                </span>
              </Label>
              <Textarea
                rows={2}
                placeholder="Anything else worth noting on this order..."
                {...register("specialNotes")}
              />
            </div>
          </section>
        </div>

        <div className="lg:col-span-5">
          <section className="space-y-4 rounded-lg border border-border bg-card p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">Order Items</h2>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  append({
                    productId: "",
                    variantId: "",
                    quantity: 1 as unknown as number,
                  })
                }
              >
                <HugeiconsIcon icon={PlusSignIcon} size={14} />
                Add Item
              </Button>
            </div>

            <div className="space-y-3">
              {fields.map((field, index) => (
                <OrderItemRow
                  key={field.id}
                  index={index}
                  productId={itemsValue[index]?.productId}
                  variantId={itemsValue[index]?.variantId}
                  products={products}
                  register={register}
                  setValue={setValue}
                  errors={errors}
                  onRemove={() => remove(index)}
                  removeDisabled={fields.length === 1}
                />
              ))}
              {errors.items?.message && (
                <p className="text-xs text-destructive">{errors.items.message}</p>
              )}
            </div>

            <div className="space-y-2 border-t border-border pt-4 text-sm">
              <div className="flex items-center justify-between text-muted-foreground">
                <span>Subtotal</span>
                <span className="tabular-nums">৳{subtotal.toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between text-muted-foreground">
                <span>Delivery</span>
                <span className="tabular-nums">
                  {selectedDistrict
                    ? `৳${deliveryCharge.toLocaleString()}`
                    : "Select district"}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-border pt-2 text-base font-semibold">
                <span>Total</span>
                <span className="tabular-nums">৳{total.toLocaleString()}</span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </form>
  );
}

interface OrderItemRowProps {
  index: number;
  productId: string | undefined;
  variantId: string | undefined;
  products: ReturnType<typeof useProducts>["data"];
  register: UseFormRegister<OrderFormInput>;
  setValue: UseFormSetValue<OrderFormInput>;
  errors: FieldErrors<OrderFormInput>;
  onRemove: () => void;
  removeDisabled: boolean;
}

function OrderItemRow({
  index,
  productId,
  variantId,
  products,
  register,
  setValue,
  errors,
  onRemove,
  removeDisabled,
}: OrderItemRowProps) {
  // /products (list) doesn't return nested variant data — only /products/{id}
  // (single) does. So the color dropdown for whichever product is selected in
  // THIS row needs its own detail fetch, separate from the product-name list.
  const { data: selectedProduct, isFetching: isLoadingVariants } = useProduct(
    productId ?? "",
  );

  return (
    <div className="space-y-2.5 rounded-md border border-border bg-background/50 p-3">
      <div className="flex items-start gap-2">
        <div className="flex-1 space-y-1">
          <Select
            value={productId || ""}
            onValueChange={(val) => {
              setValue(`items.${index}.productId`, val ?? "", {
                shouldValidate: true,
              });
              // Reset the color choice whenever the product changes, since
              // colors are specific to each product.
              setValue(`items.${index}.variantId`, "", { shouldValidate: true });
            }}
            items={products?.map((p) => ({ value: p.id, label: p.name })) ?? []}
          >
            <SelectTrigger className="w-full bg-card">
              <SelectValue placeholder="Select product" />
            </SelectTrigger>
            <SelectContent>
              {products?.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.items?.[index]?.productId && (
            <p className="text-xs text-destructive">
              {errors.items[index]?.productId?.message}
            </p>
          )}
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onRemove}
          disabled={removeDisabled}
          title="Remove item"
        >
          <HugeiconsIcon icon={Delete02Icon} className="size-4 text-destructive" />
        </Button>
      </div>

      <div className="grid grid-cols-[1fr_5.5rem] gap-2">
        <div className="space-y-1">
          <Select
            value={variantId || ""}
            onValueChange={(val) =>
              setValue(`items.${index}.variantId`, val ?? "", {
                shouldValidate: true,
              })
            }
            disabled={!productId || isLoadingVariants}
            items={
              selectedProduct?.variants.map((v) => ({
                value: v.id,
                label: `${v.color} — ৳${getVariantDisplayPrice(selectedProduct.price, v, selectedProduct.discountPrice).toLocaleString()} (${v.stock} in stock)`,
              })) ?? []
            }
          >
            <SelectTrigger className="w-full bg-card">
              <SelectValue
                placeholder={isLoadingVariants ? "Loading colors..." : "Color"}
              />
            </SelectTrigger>
            <SelectContent>
              {selectedProduct?.variants.map((v) => (
                <SelectItem key={v.id} value={v.id}>
                  {v.color} — ৳
                  {getVariantDisplayPrice(
                    selectedProduct.price,
                    v,
                    selectedProduct.discountPrice,
                  ).toLocaleString()}{" "}
                  ({v.stock} in stock)
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.items?.[index]?.variantId && (
            <p className="text-xs text-destructive">
              {errors.items[index]?.variantId?.message}
            </p>
          )}
        </div>

        <div className="space-y-1">
          <Input
            type="number"
            min={1}
            placeholder="Qty"
            className="bg-card"
            {...register(`items.${index}.quantity`)}
          />
          {errors.items?.[index]?.quantity && (
            <p className="text-xs text-destructive">
              {errors.items[index]?.quantity?.message}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
