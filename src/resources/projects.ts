import { site } from "@/site.config";

export type FeaturedProject = {
  title: string;
  summary: string;
  slug: string;
  status?: string;
};

export const featuredProjects: FeaturedProject[] = site.featuredProjects;
