import { Footer } from "@/components/Footer";
import { Header, type HeaderSearchItem } from "@/components/Header";
import { baseURL, blog, home, person } from "@/resources";
import { socialMeta } from "@/utils/seo";
import { getPosts } from "@/utils/utils";

import "@/design/tokens.css";
import "@/design/global.css";

export function generateMetadata() {
  return socialMeta({
    title: home.title,
    description: home.description,
    baseURL,
    path: home.path,
    image: home.image,
    author: { name: person.name, url: baseURL },
  });
}

function plain(value: string) {
  return value.replace(/[—–]/g, "-");
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const projects: HeaderSearchItem[] = getPosts(["src", "app", "work", "projects"]).map((project) => ({
    id: "project-" + project.slug,
    name: plain(project.metadata.title),
    section: "Projects",
    keywords: "project " + project.metadata.summary,
    href: "/work/" + project.slug,
    description: plain(project.metadata.summary),
    icon: "grid",
  }));
  const notes: HeaderSearchItem[] = getPosts(["src", "app", "blog", "posts"]).map((post) => ({
    id: "note-" + post.slug,
    name: plain(post.metadata.title),
    section: "Notes",
    keywords: "note " + (post.metadata.titleCn ?? "") + " " + post.metadata.summary,
    href: "/blog/" + post.slug,
    description: plain(post.metadata.summary),
    icon: "book",
  }));
  const analyticsSrc = process.env.NEXT_PUBLIC_ANALYTICS_SRC;
  const analyticsId = process.env.NEXT_PUBLIC_ANALYTICS_ID;

  return (
    <html lang="en">
      <head>
        <link rel="icon" type="image/svg+xml" href="/icon.svg" />
        <link rel="alternate" type="application/rss+xml" href="/rss.xml" title={blog.title + " (English)"} />
        <link rel="alternate" type="application/rss+xml" href="/rss-cn.xml" title={blog.title + " (中文)"} />
        {analyticsSrc && analyticsId ? <script defer src={analyticsSrc} data-website-id={analyticsId} /> : null}
      </head>
      <body>
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <Header contentItems={[...projects, ...notes]} />
        <main id="main-content">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
