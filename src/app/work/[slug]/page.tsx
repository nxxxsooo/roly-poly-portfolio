import type { Metadata, Viewport } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { type CSSProperties, Fragment } from "react";

import { Contents } from "@/components/blog/Contents";
import { LanguageToggle } from "@/components/blog/LanguageToggle";
import { NoteDate } from "@/components/blog/NoteCard";
import { ReadingTime } from "@/components/blog/ReadingTime";
import { JsonLd } from "@/components/JsonLd";
import { InstallCommand } from "@/components/work/InstallCommand";
import { ProjectIndex } from "@/components/work/ProjectIndex";
import { LocaleProvider } from "@/contexts/LocaleContext";
import article from "@/design/Article.module.css";
import { ArticleBand } from "@/design/ArticleBand";
import { ButtonLink } from "@/design/Button";
import pageStyles from "@/design/Page.module.css";
import { renderMdx } from "@/mdx/render";
import { baseURL, home, person, work } from "@/resources";
import { fullBleedFor, projectColours } from "@/resources/full-bleed";
import { pageMeta } from "@/utils/seo";
import { getPosts } from "@/utils/utils";

type Props = { params: Promise<{ slug: string }> };

export async function generateViewport({ params }: Props): Promise<Viewport> {
  return { themeColor: fullBleedFor(`${work.path}/${(await params).slug}`)?.top };
}

const allProjects = () =>
  getPosts(["src", "app", "work", "projects"]).sort(
    (a, b) => Date.parse(b.metadata.publishedAt) - Date.parse(a.metadata.publishedAt),
  );

/** PNG covers can be several MB, so sharing falls back to the generated card. */
const shareImage = ({ metadata }: ReturnType<typeof allProjects>[number]) =>
  metadata.image ||
  metadata.images.find((src) => /\.(?:webp|jpe?g)$/i.test(src)) ||
  home.image;

export function generateStaticParams() {
  return allProjects().map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = allProjects().find((entry) => entry.slug === slug);
  if (!project) return {};

  const image = shareImage(project);
  const metadata = pageMeta({
    title: `${project.metadata.title} | ${person.name}`,
    description: project.metadata.summary,
    baseURL,
    image,
    path: `${work.path}/${slug}`,
    type: "article",
    publishedTime: project.metadata.publishedAt,
    author: { name: person.name, url: baseURL },
  });
  if (project.metadata.imageAlt) {
    const images = [{ url: `${baseURL}${image}`, alt: project.metadata.imageAlt }];
    metadata.openGraph = { ...metadata.openGraph, images };
    metadata.twitter = { ...metadata.twitter, images };
  }
  return metadata;
}

export default async function Project({ params }: Props) {
  const { slug } = await params;
  const projects = allProjects();
  const project = projects.find((entry) => entry.slug === slug);
  if (!project) notFound();

  const { metadata } = project;
  const { content, headings, minutes } = await renderMdx(
    project.content,
    metadata.install ? ["install"] : [],
  );
  const bilingual = headings.some(({ lang }) => lang === "zh");
  const Language = bilingual ? LocaleProvider : Fragment;
  const colour = projectColours[slug];
  const buttonSize = metadata.install ? "default" : "small";
  const contain = metadata.imageFit === "contain";
  // The rows under a case study show a cover each, so projects without one stay out.
  const others = projects
    .filter((entry) => entry.slug !== slug && entry.metadata.images[0])
    .slice(0, 3);

  return (
    <div
      className={pageStyles.page}
      style={colour ? ({ "--mj-lime": colour, "--mj-tone": colour } as CSSProperties) : undefined}
    >
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          url: `${baseURL}${work.path}/${slug}`,
          headline: metadata.title,
          description: metadata.summary,
          image: `${baseURL}${shareImage(project)}`,
          datePublished: metadata.publishedAt,
          dateModified: metadata.publishedAt,
          author: { "@type": "Person", name: person.name, url: baseURL },
        }}
      />
      <div className={article.progress} aria-hidden="true" />
      <Language>
        <ArticleBand
          tone="lime"
          back={{ href: work.path, label: work.label }}
          title={metadata.title}
          lede={
            metadata.summaryCn ? (
              <>
                <span data-lang="en">{metadata.summary}</span>
                <span data-lang="zh" lang="zh-CN">
                  {metadata.summaryCn}
                </span>
              </>
            ) : (
              metadata.summary
            )
          }
          meta={
            <>
              <NoteDate value={metadata.publishedAt} />
              {bilingual ? <ReadingTime minutes={minutes} /> : <span>{minutes.en} min read</span>}
              {bilingual && <LanguageToggle />}
            </>
          }
        >
          {metadata.install && <InstallCommand command={metadata.install} />}
          {metadata.liveUrl && (
            <ButtonLink variant="primary" size={buttonSize} href={metadata.liveUrl}>
              Product page
            </ButtonLink>
          )}
          {metadata.github && (
            <ButtonLink size={buttonSize} href={metadata.github}>
              GitHub
            </ButtonLink>
          )}
        </ArticleBand>
        <div className={article.body}>
          {metadata.images[0] && (
            <div className={article.cover} data-fit={contain ? "contain" : undefined}>
              <Image
                src={metadata.images[0]}
                alt={metadata.imageAlt || ""}
                fill
                sizes="(max-width: 1440px) 90vw, 1248px"
                priority
                unoptimized={contain}
              />
            </div>
          )}
          <div className={article.columns}>
            <Contents headings={headings} />
            <article className={article.reading}>{content}</article>
          </div>
          <div className={article.more}>
            <ProjectIndex projects={others} bilingual={bilingual} />
          </div>
        </div>
      </Language>
    </div>
  );
}
