import type { SiteContent, SiteSection } from "@/types/site-content";

// PLACEHOLDER: the backend has no site-content endpoints yet, so this keeps the
// content in this browser's localStorage. The storefront can't see it.
// When the backend is ready, only this file needs to change:
//   GET   /site-content            -> getSiteContent()
//   PATCH /site-content/{section}  -> saveSiteSection()
export const SITE_CONTENT_CONNECTED = false;

const STORAGE_KEY = "klasiki_site_content_draft";

// What the storefront currently shows (hard-coded there).
export const DEFAULT_SITE_CONTENT: SiteContent = {
  hero: {
    imageUrl: "",
    headline: "Quiet luxury,\ncrafted by hand.",
    primaryButton: { label: "Shop all", link: "/shop" },
    secondaryButton: { label: "New arrivals", link: "/shop?new=1" },
  },
  categoryHighlights: { categoryIds: ["", "", ""] },
  story: {
    imageUrl: "",
    label: "Made with care",
    heading: "Made to be carried for years.",
    paragraph:
      "Simple lines, honest materials, and craft you can feel in the details. Every Klasiki piece is finished by hand.",
    button: { label: "Our story", link: "/about" },
  },
  trustStrip: {
    items: [
      { title: "Cash on delivery", text: "Pay when it arrives" },
      { title: "Delivery nationwide", text: "Across Bangladesh" },
      { title: "Order tracking", text: "By order number and phone" },
      { title: "Handcrafted", text: "Finished with care" },
    ],
  },
  footer: {
    phone: "01764-962199",
    email: "klasikiofficial@gmail.com",
    whatsapp: "8801764962199",
    facebookUrl: "",
    instagramUrl: "",
    tagline: "Handcrafted leather bags. Quiet luxury, made with care.",
  },
};

export async function getSiteContent(): Promise<SiteContent> {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return { ...DEFAULT_SITE_CONTENT, ...(JSON.parse(saved) as Partial<SiteContent>) };
  } catch {
    // Unreadable or blocked storage: start from the defaults.
  }
  return DEFAULT_SITE_CONTENT;
}

export async function saveSiteSection<K extends SiteSection>(section: K, value: SiteContent[K]): Promise<void> {
  const current = await getSiteContent();
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...current, [section]: value }));
}