import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, extname, join } from "node:path";
import matter from "gray-matter";
import { notFound } from "next/navigation";

export type PostMeta = {
  title: string;
  titleCn?: string;
  publishedAt: string;
  summary: string;
  summaryCn?: string;
  install?: string;
  image?: string;
  imageAlt?: string;
  imageFit?: "cover" | "contain";
  images: string[];
  tag?: string;
  team: { name: string; role: string; avatar: string; linkedIn: string }[];
  link?: string;
  github?: string;
  liveUrl?: string;
  forAi?: string;
};

function asText(value: unknown) {
  return typeof value === "string" ? value : "";
}

function readOne(file: string, slug: string) {
  const parsed = matter(readFileSync(file, "utf8"));
  const data = parsed.data;
  const fit = data.imageFit;
  if (fit !== undefined && fit !== "cover" && fit !== "contain") {
    throw new Error("imageFit must be cover or contain: " + file);
  }
  const metadata: PostMeta = {
    title: asText(data.title),
    titleCn: asText(data.titleCn) || undefined,
    publishedAt: asText(data.publishedAt),
    summary: asText(data.summary),
    summaryCn: asText(data.summaryCn) || undefined,
    install: asText(data.install) || undefined,
    image: asText(data.image) || undefined,
    imageAlt: typeof data.imageAlt === "string" ? data.imageAlt : undefined,
    imageFit: fit,
    images: Array.isArray(data.images) ? data.images.filter((item) => typeof item === "string") : [],
    tag: asText(data.tag) || undefined,
    team: Array.isArray(data.team) ? data.team : [],
    link: asText(data.link) || undefined,
    github: asText(data.github) || undefined,
    liveUrl: asText(data.liveUrl) || undefined,
    forAi: asText(data.forAi) || undefined,
  };
  return { metadata, slug, content: parsed.content };
}

export function getPosts(segments: string[]) {
  const dir = join(process.cwd(), ...segments);
  if (!existsSync(dir)) notFound();
  return readdirSync(dir)
    .filter((name) => extname(name) === ".mdx")
    .map((name) => readOne(join(dir, name), basename(name, ".mdx")));
}
