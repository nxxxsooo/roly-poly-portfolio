import type { MetadataRoute } from "next";

import { baseURL, routes } from "@/resources";
import { getPosts } from "@/utils/utils";

function loc(path: string, lastModified?: string): MetadataRoute.Sitemap[number] {
  return {
    url: path === "/" ? baseURL : baseURL + path,
    lastModified,
  };
}

function latest(dates: string[]) {
  return dates.slice().sort().at(-1);
}

export default function sitemap(): MetadataRoute.Sitemap {
  const notes = getPosts(["src", "app", "blog", "posts"]);
  const projects = getPosts(["src", "app", "work", "projects"]);
  const dated: Record<string, string | undefined> = {
    "/blog": latest(notes.map((note) => note.metadata.publishedAt)),
    "/work": latest(projects.map((project) => project.metadata.publishedAt)),
  };
  return [
    ...routes.map((path) => loc(path, dated[path])),
    ...notes.map((note) => loc("/blog/" + note.slug, note.metadata.publishedAt)),
    ...projects.map((project) => loc("/work/" + project.slug, project.metadata.publishedAt)),
  ];
}
