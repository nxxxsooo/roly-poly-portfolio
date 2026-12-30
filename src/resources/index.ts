import { site } from "@/site.config";

export const baseURL = site.url;

export const routes = ["/", "/work", "/blog", "/gallery"] as const;

export const person = {
  name: site.name,
  role: site.role,
  avatar: site.avatar,
  email: site.email,
};

export const social = site.socials.map((item) => ({
  name: item.name,
  icon: item.icon,
  link: item.href,
  sameAs: item.sameAs,
}));

export const home = {
  path: "/",
  image: site.home.image,
  title: site.home.title,
  description: site.home.description,
  headline: site.home.headline,
  subline: site.home.subline,
  primary: site.home.primary,
  featured: {
    display: site.home.featuredSlugs.length > 0,
    projectSlugs: site.home.featuredSlugs,
    href: "/work/" + site.home.featuredSlugs[0],
  },
  moreProjectSlugs: site.home.moreSlugs,
};

export const about = {
  path: "/#about",
  label: site.about.label,
  calendar: site.about.calendar,
  intro: site.about.intro,
  capabilities: site.about.capabilities,
  timeline: site.about.timeline,
  engagements: site.about.engagements,
  belief: site.about.belief,
};

export const blog = {
  path: "/blog",
  label: site.blog.label,
  title: site.blog.title,
  description: site.blog.description,
  lede: site.blog.lede,
};

export const work = {
  path: "/work",
  label: site.work.label,
  title: site.work.title,
  description: site.work.description,
  lede: site.work.lede,
};

export const gallery = {
  path: "/gallery",
  label: site.gallery.label,
  title: site.gallery.title,
  description: site.gallery.description,
  lede: site.gallery.lede,
  groups: site.gallery.groups,
};
