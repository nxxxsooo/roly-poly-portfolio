import type { Viewport } from "next";

import { JsonLd } from "@/components/JsonLd";
import { FeaturedProjects } from "@/components/work/FeaturedProjects";
import { ProjectIndex } from "@/components/work/ProjectIndex";
import styles from "@/components/work/Work.module.css";
import pageStyles from "@/design/Page.module.css";
import { PageBand } from "@/design/PageBand";
import { baseURL, home, person, work } from "@/resources";
import { fullBleedRoutes } from "@/resources/full-bleed";
import { featuredProjects } from "@/resources/projects";
import { pageMeta } from "@/utils/seo";
import { getPosts } from "@/utils/utils";

export const viewport: Viewport = { themeColor: fullBleedRoutes["/work"].top };

const image = home.image;

export async function generateMetadata() {
  return pageMeta({
    title: work.title,
    description: work.description,
    baseURL,
    image,
    path: work.path,
    type: "website",
    author: { name: person.name, url: baseURL },
  });
}

const schema = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  url: `${baseURL}${work.path}`,
  headline: work.title,
  description: work.description,
  image: `${baseURL}${image}`,
  author: { "@type": "Person", name: person.name, url: baseURL },
};

export default function Work() {
  const projects = getPosts(["src", "app", "work", "projects"]).sort(
    (a, b) => Date.parse(b.metadata.publishedAt) - Date.parse(a.metadata.publishedAt),
  );
  const items = featuredProjects.map((feature) => {
    const entry = projects.find(({ slug }) => slug === feature.slug);
    if (!entry) throw new Error(`Featured project not found: ${feature.slug}`);
    return { feature, entry };
  });
  const rest = projects.filter(({ slug }) => !featuredProjects.some((f) => f.slug === slug));

  return (
    <div className={pageStyles.page}>
      <JsonLd data={schema} />
      <PageBand
        tone="lime"
        title={work.label}
        lede={work.lede}
      />
      <div className={styles.body}>
        <FeaturedProjects items={items} />
        <ProjectIndex projects={rest} />
      </div>
    </div>
  );
}
