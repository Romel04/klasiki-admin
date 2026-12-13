"use client";

import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useSaveSiteSection } from "@/lib/hooks/use-site-content";
import { SITE_CONTENT_CONNECTED } from "@/lib/api/site-content";
import type { SiteContent, SiteSection } from "@/types/site-content";

// One card per storefront section, each saved on its own.
export function SectionCard<K extends SiteSection>({
  section,
  title,
  description,
  saved,
  children,
}: {
  section: K;
  title: string;
  description: string;
  saved: SiteContent[K];
  children: (value: SiteContent[K], set: (patch: Partial<SiteContent[K]>) => void) => ReactNode;
}) {
  const [value, setValue] = useState(saved);
  const save = useSaveSiteSection(section);
  const changed = JSON.stringify(value) !== JSON.stringify(saved);

  return (
    <form
      className="space-y-4 rounded-xl border border-border bg-card p-5"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate(value, {
          onSuccess: () =>
            toast.success(SITE_CONTENT_CONNECTED ? `${title} saved` : `${title} saved in this browser only`),
          onError: () => toast.error(`Failed to save ${title.toLowerCase()}.`),
        });
      }}
    >
      <div>
        <h2 className="text-sm font-semibold">{title}</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
      </div>
      {children(value, (patch) => setValue((v) => ({ ...v, ...patch })))}
      <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
        {changed && <span className="mr-auto text-xs text-muted-foreground">Unsaved changes</span>}
        <Button type="button" variant="outline" disabled={!changed} onClick={() => setValue(saved)}>
          Undo
        </Button>
        <Button type="submit" disabled={!changed || save.isPending}>
          {save.isPending ? "Saving..." : "Save"}
        </Button>
      </div>
    </form>
  );
}

export function TextField({
  id,
  label,
  value,
  onChange,
  multiline,
  placeholder,
  type = "text",
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
  placeholder?: string;
  type?: "text" | "email" | "url" | "tel";
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {multiline ? (
        <Textarea id={id} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <Input
          id={id}
          type={type}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </div>
  );
}

// A URL for now; file upload needs the backend's upload endpoint.
export function ImageField({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-2">
      <TextField id={id} label="Image URL" type="url" value={value} onChange={onChange} placeholder="https://..." />
      {value && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="Preview" className="h-40 w-full rounded-md border border-border object-cover" />
      )}
    </div>
  );
}