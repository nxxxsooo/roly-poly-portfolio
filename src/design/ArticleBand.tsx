import Link from "next/link";
import type { ReactNode } from "react";

import styles from "./ArticleBand.module.css";

type Props = {
  tone: "lime" | "pink";
  back: { href: string; label: string };
  title: ReactNode;
  lede?: ReactNode;
  meta: ReactNode;
  children?: ReactNode;
};

/** The coloured top of a note or case study. */
export function ArticleBand({ tone, back, title, lede, meta, children }: Props) {
  return (
    <div className={styles.band} data-tone={tone}>
      <div className={styles.inner}>
        <Link className={styles.back} href={back.href}>
          <span aria-hidden="true">←</span> {back.label}
        </Link>
        <h1 className={styles.title}>{title}</h1>
        {lede && <p className={styles.lede}>{lede}</p>}
        <div className={styles.meta}>{meta}</div>
        {children && <div className={styles.actions}>{children}</div>}
      </div>
    </div>
  );
}
