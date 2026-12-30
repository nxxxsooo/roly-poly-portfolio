import type { Viewport } from "next";

import { JsonLd } from "@/components/JsonLd";
import { NoteIndex } from "@/components/blog/NoteIndex";
import { ButtonLink } from "@/design/Button";
import pageStyles from "@/design/Page.module.css";
import { PageBand } from "@/design/PageBand";
import { baseURL, home, blog, person } from "@/resources";
import { fullBleedRoutes } from "@/resources/full-bleed";
import { pageMeta } from "@/utils/seo";
import { getPosts } from "@/utils/utils";

export const viewport: Viewport = { themeColor: fullBleedRoutes["/blog"].top };

const image = home.image;

export async function generateMetadata() {
  return pageMeta({
    title: blog.title,
    description: blog.description,
    baseURL,
    image,
    path: blog.path,
    type: "website",
    author: { name: person.name, url: baseURL },
  });
}

const schema = {
  "@context": "https://schema.org",
  "@type": "Blog",
  url: `${baseURL}${blog.path}`,
  headline: blog.title,
  description: blog.description,
  image: `${baseURL}${image}`,
  author: { "@type": "Person", name: person.name, url: baseURL },
};

export default function Blog() {
  const posts = getPosts(["src", "app", "blog", "posts"]).sort(
    (a, b) => Date.parse(b.metadata.publishedAt) - Date.parse(a.metadata.publishedAt),
  );

  return (
    <div className={pageStyles.page}>
      <JsonLd data={schema} />
      <PageBand
        tone="pink"
        title={blog.label}
        lede={blog.lede}
      >
        <ButtonLink size="small" href="/rss.xml">
          RSS
        </ButtonLink>
        <ButtonLink size="small" href="/rss-cn.xml">
          中文 RSS
        </ButtonLink>
      </PageBand>
      <NoteIndex posts={posts} />
    </div>
  );
}
