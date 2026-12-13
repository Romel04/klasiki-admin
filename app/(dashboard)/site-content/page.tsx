"use client";

import { useState } from "react";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ImageField, SectionCard, TextField } from "@/components/site-content/section-card";
import { useSiteContent } from "@/lib/hooks/use-site-content";
import { useCategories } from "@/lib/hooks/use-categories";
import { SITE_CONTENT_CONNECTED } from "@/lib/api/site-content";
import type { LinkButton, SiteSection } from "@/types/site-content";

const TABS: { key: SiteSection; label: string }[] = [
  { key: "hero", label: "Hero" },
  { key: "categoryHighlights", label: "Category highlights" },
  { key: "story", label: "Made with care" },
  { key: "trustStrip", label: "Info strip" },
  { key: "footer", label: "Footer" },
];

function ButtonFields({
  id,
  title,
  value,
  onChange,
}: {
  id: string;
  title: string;
  value: LinkButton;
  onChange: (value: LinkButton) => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <TextField
        id={`${id}-label`}
        label={`${title} text`}
        value={value.label}
        onChange={(label) => onChange({ ...value, label })}
      />
      <TextField
        id={`${id}-link`}
        label={`${title} link`}
        value={value.link}
        onChange={(link) => onChange({ ...value, link })}
      />
    </div>
  );
}

export default function SiteContentPage() {
  const { data: content, isPending } = useSiteContent();
  const { data: categories } = useCategories();
  const [tab, setTab] = useState<SiteSection>("hero");

  const topLevel = (categories ?? []).filter((c) => !c.parentId && c.isActive !== false);

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Site content</h1>
        <p className="text-sm text-muted-foreground">What visitors see on the storefront home page and footer.</p>
      </div>

      {!SITE_CONTENT_CONNECTED && (
        <p className="rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-900">
          Not connected yet. Saving keeps your changes in this browser only; the storefront does not change.
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Button
            key={t.key}
            size="lg"
            variant={tab === t.key ? "default" : "outline"}
            aria-pressed={tab === t.key}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </Button>
        ))}
      </div>

      {isPending || !content ? (
        <Skeleton className="h-80 rounded-xl" />
      ) : (
        <>
          {/* All cards stay mounted so unsaved edits survive switching tabs. */}
          <div hidden={tab !== "hero"}>
            <SectionCard
              section="hero"
              title="Hero"
              description="The large banner at the top of the home page."
              saved={content.hero}
            >
              {(v, set) => (
                <>
                  <ImageField id="hero-image" value={v.imageUrl} onChange={(imageUrl) => set({ imageUrl })} />
                  <TextField
                    id="hero-headline"
                    label="Headline (a new line here is a new line on the site)"
                    multiline
                    value={v.headline}
                    onChange={(headline) => set({ headline })}
                  />
                  <ButtonFields
                    id="hero-primary"
                    title="First button"
                    value={v.primaryButton}
                    onChange={(primaryButton) => set({ primaryButton })}
                  />
                  <ButtonFields
                    id="hero-secondary"
                    title="Second button"
                    value={v.secondaryButton}
                    onChange={(secondaryButton) => set({ secondaryButton })}
                  />
                </>
              )}
            </SectionCard>
          </div>

          <div hidden={tab !== "categoryHighlights"}>
            <SectionCard
              section="categoryHighlights"
              title="Category highlights"
              description="The three large category tiles. The first one is the biggest. Tile pictures come from the Categories page."
              saved={content.categoryHighlights}
            >
              {(v, set) => (
                <>
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="space-y-1.5">
                      <Label htmlFor={`highlight-${i}`}>
                        {i === 0 ? "Tile 1 (large)" : `Tile ${i + 1}`}
                      </Label>
                      <select
                        id={`highlight-${i}`}
                        value={v.categoryIds[i] ?? ""}
                        onChange={(e) =>
                          set({ categoryIds: [0, 1, 2].map((n) => (n === i ? e.target.value : (v.categoryIds[n] ?? ""))) })
                        }
                        className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
                      >
                        <option value="">Choose a category</option>
                        {topLevel.map((c) => (
                          <option key={c.id} value={c.id} disabled={v.categoryIds.includes(c.id) && v.categoryIds[i] !== c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </>
              )}
            </SectionCard>
          </div>

          <div hidden={tab !== "story"}>
            <SectionCard
              section="story"
              title="Made with care"
              description="The story band further down the home page."
              saved={content.story}
            >
              {(v, set) => (
                <>
                  <ImageField id="story-image" value={v.imageUrl} onChange={(imageUrl) => set({ imageUrl })} />
                  <TextField id="story-label" label="Small label" value={v.label} onChange={(label) => set({ label })} />
                  <TextField id="story-heading" label="Heading" value={v.heading} onChange={(heading) => set({ heading })} />
                  <TextField
                    id="story-paragraph"
                    label="Paragraph"
                    multiline
                    value={v.paragraph}
                    onChange={(paragraph) => set({ paragraph })}
                  />
                  <ButtonFields id="story-button" title="Button" value={v.button} onChange={(button) => set({ button })} />
                </>
              )}
            </SectionCard>
          </div>

          <div hidden={tab !== "trustStrip"}>
            <SectionCard
              section="trustStrip"
              title="Info strip"
              description="The row with Cash on delivery, Delivery nationwide and so on."
              saved={content.trustStrip}
            >
              {(v, set) => (
                <>
                  {v.items.map((item, i) => {
                    const update = (patch: Partial<typeof item>) =>
                      set({ items: v.items.map((it, n) => (n === i ? { ...it, ...patch } : it)) });
                    return (
                      <div key={i} className="grid gap-3 sm:grid-cols-2">
                        <TextField
                          id={`strip-title-${i}`}
                          label={`Item ${i + 1} title`}
                          value={item.title}
                          onChange={(title) => update({ title })}
                        />
                        <TextField
                          id={`strip-text-${i}`}
                          label={`Item ${i + 1} text`}
                          value={item.text}
                          onChange={(text) => update({ text })}
                        />
                      </div>
                    );
                  })}
                </>
              )}
            </SectionCard>
          </div>

          <div hidden={tab !== "footer"}>
            <SectionCard
              section="footer"
              title="Footer"
              description="Contact details and links at the bottom of every page."
              saved={content.footer}
            >
              {(v, set) => (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <TextField id="footer-phone" label="Phone" type="tel" value={v.phone} onChange={(phone) => set({ phone })} />
                    <TextField id="footer-email" label="Email" type="email" value={v.email} onChange={(email) => set({ email })} />
                  </div>
                  <TextField
                    id="footer-whatsapp"
                    label="WhatsApp number (digits with country code)"
                    value={v.whatsapp}
                    onChange={(whatsapp) => set({ whatsapp })}
                  />
                  <TextField
                    id="footer-facebook"
                    label="Facebook link"
                    type="url"
                    value={v.facebookUrl}
                    onChange={(facebookUrl) => set({ facebookUrl })}
                  />
                  <TextField
                    id="footer-instagram"
                    label="Instagram link"
                    type="url"
                    value={v.instagramUrl}
                    onChange={(instagramUrl) => set({ instagramUrl })}
                  />
                  <TextField id="footer-tagline" label="Tagline" multiline value={v.tagline} onChange={(tagline) => set({ tagline })} />
                </>
              )}
            </SectionCard>
          </div>
        </>
      )}
    </div>
  );
}