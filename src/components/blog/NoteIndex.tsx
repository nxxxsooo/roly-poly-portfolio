import Image from "next/image";
import Link from "next/link";

import { site } from "@/site.config";
import type { getPosts } from "@/utils/utils";

import { NoteCard, NoteDate } from "./NoteCard";
import styles from "./NoteIndex.module.css";

type Entry = ReturnType<typeof getPosts>[number];

const topics = site.blog.topics;

const topicId = (name: string) => name.toLowerCase().replace(/ /g, "-");

function LatestNote({ slug, metadata }: Entry) {
  return (
    <article className={styles.latest}>
      {metadata.image && (
        <div className={styles.cover}>
          <Image src={metadata.image} alt="" fill sizes="(max-width: 760px) 100vw, 620px" priority />
        </div>
      )}
      <div className={styles.latestBody}>
        <NoteDate value={metadata.publishedAt} />
        <h2 className={styles.latestTitle}>
          <Link className={styles.noteLink} href={`/blog/${slug}`}>
            {metadata.title}
          </Link>
        </h2>
        {metadata.titleCn && (
          <p className={styles.titleCn} lang="zh-CN">
            {metadata.titleCn}
          </p>
        )}
        <p className={styles.summary}>{metadata.summary}</p>
      </div>
    </article>
  );
}

/** The newest note large, then cover cards by topic: two wide ones, the rest three to a row. */
export function NoteIndex({ posts }: { posts: Entry[] }) {
  const unknown = posts.find(({ metadata }) => !topics.some(({ name }) => name === metadata.tag));
  if (unknown) throw new Error(`Unknown topic "${unknown.metadata.tag}" in ${unknown.slug}`);

  const [latest, ...rest] = posts;
  const groups = topics
    .map((topic) => ({ ...topic, notes: rest.filter(({ metadata }) => metadata.tag === topic.name) }))
    .filter(({ notes }) => notes.length > 0);

  return (
    <div className={styles.body}>
      {latest && <LatestNote {...latest} />}
      <nav className={styles.topics} aria-label="Topics">
        {groups.map(({ name, notes }) => (
          <a key={name} className={styles.topicLink} href={`#${topicId(name)}`}>
            {name} <span>{notes.length}</span>
          </a>
        ))}
      </nav>
      {groups.map(({ name, cn, notes }) => (
        <section key={name} id={topicId(name)} className={styles.group} aria-label={name}>
          <div className={styles.groupHead}>
            <h2>{name}</h2>
            <p lang="zh-CN">{cn}</p>
          </div>
          <ul className={styles.grid}>
            {notes.map((note, index) => (
              <NoteCard key={note.slug} {...note} wide={index < 2} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
