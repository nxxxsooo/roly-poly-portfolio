import type { ReactNode } from "react";

import styles from "./PageBand.module.css";

type Props = {
  title: string;
  lede: string;
  /** The page's lead colour. */
  tone: "field" | "lime" | "pink" | "violet";
  children?: ReactNode;
};

/** The coloured band at the top of an index page. The navigation floats over it. */
export function PageBand({ title, lede, tone, children }: Props) {
  return (
    <div className={styles.band} data-tone={tone}>
      <div className={styles.inner}>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.lede}>{lede}</p>
        {children && <div className={styles.actions}>{children}</div>}
      </div>
    </div>
  );
}
