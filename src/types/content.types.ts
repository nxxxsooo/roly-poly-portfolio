import type { IconName } from "@/resources/icons";

export type Person = {
  name: string;
  role: string;
  avatar: string;
  email: string;
};

export type Social = Array<{
  name: string;
  icon: IconName;
  link: string;
  sameAs?: boolean;
}>;

export type About = {
  path: string;
  label: string;
  calendar: { display: boolean; link: string };
  intro: string;
  capabilities: Array<{
    title: string;
    description: string;
    proof: string;
    stat?: string;
  }>;
  timeline: {
    label: string;
    title: string;
    items: Array<{
      year: string;
      title: string;
      description: string;
      links?: Array<{ label: string; href: string; newTab?: boolean }>;
    }>;
  };
  engagements: {
    title: string;
    description: string;
    types: string[];
    link: string;
    linkLabel: string;
  };
  belief: string;
};

export type GalleryImage = { src: string; alt: string };

export type GalleryGroup = {
  title: string;
  images: GalleryImage[];
  note?: { text: string; links: { label: string; href: string }[] };
};
