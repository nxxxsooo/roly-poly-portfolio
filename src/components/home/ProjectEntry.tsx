import Image from "next/image";
import Link from "next/link";

import { ButtonLink } from "@/design/Button";
import type { getPosts } from "@/utils/utils";

import styles from "./Sections.module.css";

export type Entry = ReturnType<typeof getPosts>[number];

const isImage = (src?: string) => !!src && /\.(?:avif|gif|jpe?g|png|svg|webp)(?:[?#]|$)/i.test(src);

type Props = {
  project: Entry;
  /** The large case treatment for the current case. */
  feature?: boolean;
};

/** One project: linked cover, title, summary and links. Covers sit below the hero and load lazily. */
export function ProjectEntry({ project, feature = false }: Props) {
  const { metadata, slug, content } = project;
  const href = `/work/${slug}`;
  const cover = metadata.images?.[0];
  const hasContent = Boolean(content.trim());
  const openEvent = feature
    ? { "data-site-event": "project_open", "data-site-method": `home-current-${slug}` }
    : {};
  const hasDetails = metadata.summary?.trim() || hasContent;

  return (
    <article className={`${styles.project} ${feature ? styles.projectFeature : ""}`}>
      {isImage(cover) && (
        <Link className={styles.cover} data-image-fit={metadata.imageFit} href={href} aria-label={`Read ${metadata.title} case study`} {...openEvent}>
          <Image
            className={styles.coverImage}
            src={cover}
            alt={metadata.imageAlt || metadata.title}
            unoptimized={metadata.imageFit === "contain"}
            style={metadata.imageFit === "contain" ? { objectFit: "contain" } : undefined}
            width={1920}
            height={1080}
            sizes="(max-width: 1160px) 100vw, 1080px"
            loading="lazy"
          />
        </Link>
      )}
      <div className={styles.projectBody}>
        {metadata.title && <h2 className={styles.projectTitle}>{metadata.title}</h2>}
        {hasDetails && (
          <div className={styles.projectInfo}>
            {metadata.summary?.trim() && <p className={styles.summary}>{metadata.summary}</p>}
            <div className={styles.links}>
              {hasContent && (
                <Link className={styles.textLink} href={href} {...openEvent}>
                  Read case study <span aria-hidden="true">→</span>
                </Link>
              )}
              {metadata.github && (
                <ButtonLink size="small" href={metadata.github}>
                  GitHub
                </ButtonLink>
              )}
              {metadata.liveUrl && (
                <ButtonLink size="small" href={metadata.liveUrl}>
                  Landing Page
                </ButtonLink>
              )}

            </div>
          </div>
        )}
      </div>
    </article>
  );
}
