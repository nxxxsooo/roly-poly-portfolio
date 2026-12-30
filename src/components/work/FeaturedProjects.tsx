import Image from "next/image";
import Link from "next/link";

import { ButtonLink } from "@/design/Button";
import type { FeaturedProject } from "@/resources/projects";
import type { getPosts } from "@/utils/utils";

import styles from "./Work.module.css";

type Entry = ReturnType<typeof getPosts>[number];

export function FeaturedProjects({
  items,
}: { items: { feature: FeaturedProject; entry?: Entry }[] }) {
  return (
    <div className={styles.featured}>
      {items.map(({ feature, entry }, index) => {
        const cover = entry?.metadata.images[0];
        const contain = entry?.metadata.imageFit === "contain";
        return (
          <article key={feature.title} className={styles.feature}>
            <div className={styles.cover} data-fit={contain ? "contain" : undefined}>
              {cover && (
                <Image
                  src={cover}
                  alt={entry?.metadata.imageAlt || ""}
                  fill
                  sizes={index === 0 ? "(max-width: 1160px) 100vw, 1080px" : "(max-width: 760px) 100vw, 528px"}
                  priority={index === 0}
                  unoptimized={contain}
                />
              )}
            </div>
            <div className={styles.featureBody}>
              <h2 className={styles.featureTitle}>
                <Link className={styles.cardLink} href={`/work/${feature.slug}`}>
                  {feature.title}
                </Link>
              </h2>
              <p className={styles.summary}>{feature.summary}</p>
              {feature.status && <p className={styles.status}>{feature.status}</p>}
              {entry && (entry.metadata.liveUrl || entry.metadata.github) && (
                <div className={styles.links}>
                  {entry.metadata.liveUrl && (
                    <ButtonLink size="small" href={entry.metadata.liveUrl}>
                      Product page
                    </ButtonLink>
                  )}
                  {entry.metadata.github && (
                    <ButtonLink size="small" href={entry.metadata.github}>
                      GitHub
                    </ButtonLink>
                  )}
                </div>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
