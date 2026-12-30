import fs from "node:fs";
import path from "node:path";
import { imageSize } from "image-size";
import type { Viewport } from "next";

import { Gallery } from "@/components/gallery/Gallery";
import { JsonLd } from "@/components/JsonLd";
import pageStyles from "@/design/Page.module.css";
import { PageBand } from "@/design/PageBand";
import { baseURL, home, gallery, person } from "@/resources";
import { fullBleedRoutes } from "@/resources/full-bleed";
import { pageMeta } from "@/utils/seo";

export const viewport: Viewport = { themeColor: fullBleedRoutes["/gallery"].top };

const image = home.image;

export async function generateMetadata() {
  return pageMeta({
    title: gallery.title,
    description: gallery.description,
    baseURL,
    image,
    path: gallery.path,
  });
}

const schema = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  url: `${baseURL}${gallery.path}`,
  headline: gallery.title,
  description: gallery.description,
  image: `${baseURL}${image}`,
  author: { "@type": "Person", name: person.name, url: baseURL },
};

export default function Objects() {
  const groups = gallery.groups.map(({ title, images, note }) => ({
    title,
    note,
    photos: images.map(({ src, alt }) => {
      const { width, height } = imageSize(fs.readFileSync(path.join(process.cwd(), "public", src)));
      return { key: src, src, alt, width, height };
    }),
  }));

  return (
    <div className={pageStyles.page}>
      <JsonLd data={schema} />
      <PageBand
        tone="violet"
        title={gallery.label}
        lede={gallery.lede}
      />
      <Gallery groups={groups} />
    </div>
  );
}
