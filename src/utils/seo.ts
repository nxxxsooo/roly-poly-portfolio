import type { Metadata } from "next";

export type PageMeta = {
  title: string;
  description: string;
  baseURL: string;
  path: string;
  image: string;
  type?: "website" | "article";
  publishedTime?: string;
  author?: { name: string; url: string };
};

function pageUrl(input: PageMeta) {
  return input.path === "/" ? input.baseURL : input.baseURL + input.path;
}

export function socialMeta(input: PageMeta): Metadata {
  const url = pageUrl(input);
  const images = [{ url: input.image, alt: input.title }];
  const openGraph =
    input.type === "article"
      ? { title: input.title, description: input.description, url, images, type: "article" as const, publishedTime: input.publishedTime }
      : { title: input.title, description: input.description, url, images, type: "website" as const };
  return {
    metadataBase: new URL(input.baseURL),
    title: input.title,
    description: input.description,
    openGraph,
    twitter: { card: "summary_large_image", title: input.title, description: input.description, images: [input.image] },
    authors: input.author ? [input.author] : undefined,
  };
}

export function pageMeta(input: PageMeta): Metadata {
  return { ...socialMeta(input), alternates: { canonical: pageUrl(input) } };
}
