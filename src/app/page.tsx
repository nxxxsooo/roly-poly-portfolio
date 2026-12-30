import type { Viewport } from "next";
import Link from "next/link";

import { JsonLd } from "@/components/JsonLd";
import { About } from "@/components/home/About";
import { Hero } from "@/components/home/Hero";
import homeStyles from "@/components/home/Home.module.css";
import { LatestNote } from "@/components/home/LatestNote";
import { ProjectEntry } from "@/components/home/ProjectEntry";
import { Proof } from "@/components/home/Proof";
import styles from "@/components/home/Sections.module.css";
import pageStyles from "@/design/Page.module.css";
import { baseURL, home, person, social } from "@/resources";
import { fullBleedRoutes } from "@/resources/full-bleed";
import { pageMeta } from "@/utils/seo";
import { getPosts } from "@/utils/utils";

// Safari browser chrome matches the homepage hero; other routes inherit no override.
export const viewport: Viewport = { themeColor: fullBleedRoutes["/"].top };

export async function generateMetadata() {
  return pageMeta({
    title: home.title,
    description: home.description,
    baseURL,
    path: home.path,
    image: home.image,
    type: "website",
    author: {
      name: person.name,
      url: baseURL,
    },
  });
}

const byNewest = <T extends { metadata: { publishedAt: string } }>(a: T, b: T) =>
  new Date(b.metadata.publishedAt).getTime() - new Date(a.metadata.publishedAt).getTime();

const websiteId = `${baseURL}/#website`;
const personId = `${baseURL}/#person`;
const homeSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": `${baseURL}/#webpage`,
      url: baseURL,
      headline: home.title,
      description: home.description,
      image: baseURL + home.image,
      isPartOf: { "@id": websiteId },
      author: { "@id": personId },
      mainEntity: { "@id": personId },
    },
    {
      "@type": "WebSite",
      "@id": websiteId,
      url: baseURL,
      name: person.name,
      alternateName: new URL(baseURL).hostname,
      publisher: { "@id": personId },
    },
    {
      "@type": "Person",
      "@id": personId,
      url: baseURL,
      name: person.name,
      alternateName: new URL(baseURL).hostname,
      jobTitle: person.role.replace("\n", " · "),
      image: { "@type": "ImageObject", url: `${baseURL}${person.avatar}` },
      sameAs: social.filter((item) => item.sameAs).map((item) => item.link),
    },
  ],
};

export default function Home() {
  const projects = getPosts(["src", "app", "work", "projects"]).sort(byNewest);
  const featuredSlugs = home.featured.projectSlugs;
  const projectFor = (slug: string) => {
    const project = projects.find((entry) => entry.slug === slug);
    if (!project) throw new Error(`Homepage project not found: ${slug}`);
    return project;
  };
  const current = home.featured.display ? featuredSlugs.map(projectFor) : [];
  const hasFeatured = current.length > 0;
  const others = home.moreProjectSlugs
    .filter((slug) => !featuredSlugs.includes(slug))
    .map(projectFor);
  const latestNote = getPosts(["src", "app", "blog", "posts"]).sort(byNewest)[0];

  return (
    <div className={pageStyles.page}>
      <JsonLd data={homeSchema} />

      <Hero currentCase={current[0]} />

      <div className={homeStyles.below}>
        {hasFeatured && (
          <section id="projects" className={styles.section} aria-labelledby="current-case">
            <p id="current-case" className={styles.eyebrow}>
              Current case
            </p>
            <div className={styles.projectList}>
              {current.map((project) => (
                <ProjectEntry key={project.slug} project={project} feature />
              ))}
            </div>
          </section>
        )}

        <Proof />

        <About />

        {latestNote && (
          <section className={styles.notes} aria-labelledby="latest-notes">
            <h2 id="latest-notes" className={styles.sectionTitle}>
              Latest notes
            </h2>
            <LatestNote post={latestNote} />
          </section>
        )}

        {others.length > 0 && (
          <section
            id={hasFeatured ? "more-projects" : "projects"}
            className={styles.section}
            aria-labelledby="more-projects-title"
          >
            <div className={styles.sectionHead}>
              <h2 id="more-projects-title" className={styles.sectionTitle}>
                {hasFeatured ? "More projects" : "Projects"}
              </h2>
              <Link className={styles.textLink} href="/work">
                All projects <span aria-hidden="true">→</span>
              </Link>
            </div>
            <div className={styles.projectList}>
              {others.map((project) => (
                <ProjectEntry key={project.slug} project={project} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
