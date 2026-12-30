import Image from "next/image";
import Link from "next/link";

import type { getPosts } from "@/utils/utils";

import styles from "./NoteIndex.module.css";

type Entry = ReturnType<typeof getPosts>[number];

const dateFormat = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

export function NoteDate({ value }: { value: string }) {
  return (
    <time className={styles.date} dateTime={value}>
      {dateFormat.format(new Date(value))}
    </time>
  );
}

export function NoteCard({ slug, metadata, wide }: Entry & { wide: boolean }) {
  return (
    <li className={styles.card} data-wide={wide || undefined}>
      <div className={styles.cover}>
        {metadata.image && (
          <Image
            src={metadata.image}
            alt=""
            fill
            sizes={wide ? "(max-width: 760px) 100vw, 528px" : "(max-width: 760px) 128px, 344px"}
          />
        )}
      </div>
      <div className={styles.cardBody}>
        <h3 className={styles.cardTitle}>
          <Link className={styles.noteLink} href={`/blog/${slug}`}>
            {metadata.title}
          </Link>
        </h3>
        {metadata.titleCn && (
          <p className={styles.titleCn} lang="zh-CN">
            {metadata.titleCn}
          </p>
        )}
        <NoteDate value={metadata.publishedAt} />
      </div>
    </li>
  );
}
