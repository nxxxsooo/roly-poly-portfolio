import type { Metadata, Viewport } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";

import { Contents } from "@/components/blog/Contents";
import { ForAiCallout } from "@/components/blog/ForAiCallout";
import { LanguageToggle } from "@/components/blog/LanguageToggle";
import { NoteCard, NoteDate } from "@/components/blog/NoteCard";
import footer from "@/components/blog/NoteFooter.module.css";
import notes from "@/components/blog/NoteIndex.module.css";
import { ReadingTime } from "@/components/blog/ReadingTime";
import { ShareLinks } from "@/components/blog/ShareLinks";
import { JsonLd } from "@/components/JsonLd";
import { LocaleProvider } from "@/contexts/LocaleContext";
import article from "@/design/Article.module.css";
import { ArticleBand } from "@/design/ArticleBand";
import pageStyles from "@/design/Page.module.css";
import { renderMdx } from "@/mdx/render";
import { baseURL, home, blog, person } from "@/resources";
import { fullBleedRoutes } from "@/resources/full-bleed";
import { pageMeta } from "@/utils/seo";
import { getPosts } from "@/utils/utils";

type Props = { params: Promise<{ slug: string }> };

export const viewport: Viewport = { themeColor: fullBleedRoutes["/blog"].top };

const allPosts = () =>
  getPosts(["src", "app", "blog", "posts"]).sort(
    (a, b) => Date.parse(b.metadata.publishedAt) - Date.parse(a.metadata.publishedAt),
  );

const shareImage = (post: ReturnType<typeof allPosts>[number]) =>
  post.metadata.image || home.image;

export function generateStaticParams() {
  return allPosts().map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = allPosts().find((entry) => entry.slug === slug);
  if (!post) return {};

  return pageMeta({
    title: post.metadata.title,
    description: post.metadata.summary,
    baseURL,
    image: shareImage(post),
    path: `${blog.path}/${slug}`,
    type: "article",
    publishedTime: post.metadata.publishedAt,
    author: { name: person.name, url: baseURL },
  });
}

export default async function Note({ params }: Props) {
  const { slug } = await params;
  const posts = allPosts();
  const post = posts.find((entry) => entry.slug === slug);
  if (!post) notFound();

  const { metadata } = post;
  const url = `${baseURL}${blog.path}/${slug}`;
  const { content, headings, minutes } = await renderMdx(post.content);
  const bilingual = headings.some(({ lang }) => lang === "zh") || Boolean(metadata.titleCn);
  const others = posts.filter((entry) => entry.slug !== slug);
  const related = [
    ...others.filter((entry) => entry.metadata.tag === metadata.tag),
    ...others.filter((entry) => entry.metadata.tag !== metadata.tag),
  ].slice(0, 3);

  return (
    <div className={pageStyles.page}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          url,
          headline: metadata.title,
          description: metadata.summary,
          image: `${baseURL}${shareImage(post)}`,
          datePublished: metadata.publishedAt,
          dateModified: metadata.publishedAt,
          author: { "@type": "Person", name: person.name, url: baseURL },
        }}
      />
      <div className={article.progress} aria-hidden="true" />
      <LocaleProvider>
        <ArticleBand
          tone="pink"
          back={{ href: blog.path, label: blog.label }}
          title={
            metadata.titleCn ? (
              <>
                <span data-lang="en">{metadata.title}</span>
                <span data-lang="zh" lang="zh-CN">
                  {metadata.titleCn}
                </span>
              </>
            ) : (
              metadata.title
            )
          }
          meta={
            <>
              <NoteDate value={metadata.publishedAt} />
              {bilingual ? (
                <ReadingTime minutes={minutes} />
              ) : (
                <span>{minutes.en} min read</span>
              )}
              <span>{metadata.tag}</span>
              {bilingual && <LanguageToggle />}
            </>
          }
        />
        <div className={article.body}>
          {metadata.image && (
            <div className={article.cover}>
              <Image
                src={metadata.image}
                alt=""
                fill
                sizes="(max-width: 1440px) 90vw, 1248px"
                priority
              />
            </div>
          )}
          <div className={article.columns}>
            <Contents headings={headings} />
            <article className={article.reading}>
              {content}
              <div className={article.after}>
                {metadata.forAi && <ForAiCallout prompt={metadata.forAi} postUrl={url} />}
                <ShareLinks title={metadata.title} url={url} />
                <p className={footer.rss}>
                  Subscribe by RSS: <a href="/rss.xml">English</a> or{" "}
                  <a href="/rss-cn.xml">中文</a>
                </p>
              </div>
            </article>
          </div>
          <section className={article.more} aria-labelledby="more-notes">
            <h2 id="more-notes" className={article.moreTitle}>
              More notes
            </h2>
            <ul className={notes.grid}>
              {related.map((entry) => (
                <NoteCard key={entry.slug} {...entry} wide={false} />
              ))}
            </ul>
          </section>
        </div>
      </LocaleProvider>
    </div>
  );
}
