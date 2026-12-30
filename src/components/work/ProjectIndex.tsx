import Image from "next/image";
import Link from "next/link";

import type { getPosts } from "@/utils/utils";

import styles from "./Work.module.css";

type Entry = ReturnType<typeof getPosts>[number];

/** One text, or both languages where the page has a language switch. */
function Both({ en, zh, bilingual }: { en: string; zh?: string; bilingual: boolean }) {
  if (!bilingual || !zh) return en;
  return (
    <>
      <span data-lang="en">{en}</span>
      <span data-lang="zh" lang="zh-CN">
        {zh}
      </span>
    </>
  );
}

/** Projects as compact rows. */
export function ProjectIndex({
  projects,
  bilingual = false,
}: { projects: Entry[]; bilingual?: boolean }) {
  return (
    <section aria-labelledby="more-projects">
      <h2 id="more-projects" className={styles.indexTitle}>
        <Both en="More projects" zh="更多项目" bilingual={bilingual} />
      </h2>
      <ul className={styles.index}>
        {projects.map(({ slug, metadata }) => (
          <li key={slug} className={styles.row}>
            <div className={styles.thumb}>
              {metadata.images[0] && (
                <Image src={metadata.images[0]} alt="" fill sizes="128px" />
              )}
            </div>
            <h3 className={styles.rowTitle}>
              <Link className={styles.cardLink} href={`/work/${slug}`}>
                {metadata.title}
              </Link>
            </h3>
            <p className={styles.rowSummary}>
              <Both en={metadata.summary} zh={metadata.summaryCn} bilingual={bilingual} />
            </p>
            {metadata.github ? (
              <a
                className={styles.rowLink}
                href={metadata.github}
                aria-label={`${metadata.title} on GitHub`}
              >
                GitHub
              </a>
            ) : (
              <span />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
