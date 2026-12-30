import Image from "next/image";
import Link from "next/link";

import { person } from "@/resources";
import { formatDate } from "@/utils/formatDate";

import type { Entry } from "./ProjectEntry";
import styles from "./Sections.module.css";

/** The newest note: cover, author, date, title, tag. The whole card is one link. */
export function LatestNote({ post }: { post: Entry }) {
  const { metadata, slug } = post;
  const tag = typeof metadata.tag === "string" && metadata.tag ? metadata.tag : "";

  return (
    <article className={styles.note}>
      {metadata.image && (
        <div className={styles.noteCover}>
          <Image
            className={styles.coverImage}
            src={metadata.image}
            alt={`Thumbnail of ${metadata.title}`}
            width={1280}
            height={720}
            sizes="(max-width: 768px) 100vw, 640px"
          />
        </div>
      )}
      <div className={styles.noteMeta}>
        <Image className={styles.avatar} src={person.avatar} alt="" width={32} height={32} />
        <span className={styles.noteAuthor}>{person.name}</span>
        <span className={styles.noteDate}>{formatDate(metadata.publishedAt, false)}</span>
      </div>
      <h3 className={styles.noteTitle}>
        <Link className={styles.noteLink} href={`/blog/${slug}`}>
          {metadata.title}
        </Link>
      </h3>
      {tag && <p className={styles.noteTag}>{tag}</p>}
    </article>
  );
}
