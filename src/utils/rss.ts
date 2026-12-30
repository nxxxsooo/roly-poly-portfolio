import { mdxToFeedHtml } from "@/mdx/feed";
import { baseURL, blog, person } from "@/resources";
import { getPosts } from "@/utils/utils";

export type FeedLang = "en" | "cn";

function xml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function cdata(html: string) {
  return html.replaceAll("]]>", "]]]]><![CDATA[>");
}

function enclosureType(src: string) {
  if (src.endsWith(".png")) return "image/png";
  if (src.endsWith(".webp")) return "image/webp";
  if (src.endsWith(".gif")) return "image/gif";
  return "image/jpeg";
}

export function renderFeed(lang: FeedLang, feedPath: string) {
  const posts = getPosts(["src", "app", "blog", "posts"]).sort(
    (a, b) => Date.parse(b.metadata.publishedAt) - Date.parse(a.metadata.publishedAt),
  );
  const english = lang === "en";
  const title = english ? person.name + " notes" : person.name + " 的笔记";
  const items = posts
    .map((post) => {
      const heading = english ? post.metadata.title : post.metadata.titleCn || post.metadata.title;
      const link = baseURL + "/blog/" + post.slug;
      const image = post.metadata.image;
      return [
        "<item>",
        "<title>" + xml(heading) + "</title>",
        "<link>" + link + "</link>",
        '<guid isPermaLink="true">' + link + "</guid>",
        "<pubDate>" + new Date(post.metadata.publishedAt).toUTCString() + "</pubDate>",
        "<description><![CDATA[" + cdata(post.metadata.summary) + "]]></description>",
        "<content:encoded><![CDATA[" + cdata(mdxToFeedHtml(post.content, lang, link)) + "]]></content:encoded>",
        image ? '<enclosure url="' + baseURL + image + '" type="' + enclosureType(image) + '" />' : "",
        post.metadata.tag ? "<category>" + xml(post.metadata.tag) + "</category>" : "",
        "<author>" + xml(person.email) + " (" + xml(person.name) + ")</author>",
        "</item>",
      ].join("");
    })
    .join("");

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">',
    "<channel>",
    "<title>" + xml(title) + "</title>",
    "<link>" + baseURL + "/blog</link>",
    "<description>" + xml(blog.description) + "</description>",
    "<language>" + (english ? "en" : "zh-cn") + "</language>",
    "<lastBuildDate>" + new Date().toUTCString() + "</lastBuildDate>",
    '<atom:link href="' + baseURL + feedPath + '" rel="self" type="application/rss+xml" />',
    "<managingEditor>" + xml(person.email) + " (" + xml(person.name) + ")</managingEditor>",
    items,
    "</channel>",
    "</rss>",
  ].join("");
}
