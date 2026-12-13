export interface LinkButton {
  label: string;
  link: string;
}

export interface SiteContent {
  hero: {
    imageUrl: string;
    headline: string;
    primaryButton: LinkButton;
    secondaryButton: LinkButton;
  };
  categoryHighlights: {
    // Up to three category ids, in the order they show. "" = not chosen.
    categoryIds: string[];
  };
  story: {
    imageUrl: string;
    label: string;
    heading: string;
    paragraph: string;
    button: LinkButton;
  };
  trustStrip: {
    items: { title: string; text: string }[];
  };
  footer: {
    phone: string;
    email: string;
    whatsapp: string;
    facebookUrl: string;
    instagramUrl: string;
    tagline: string;
  };
}

export type SiteSection = keyof SiteContent;