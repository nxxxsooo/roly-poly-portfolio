import type { ReactNode } from "react";

import styles from "./GradientCard.module.css";

type Props = { variant: "blue" | "purple" | "pink"; title: string; children: ReactNode };

/** A step in a stacked explanation. The variant names come from existing posts. */
export function GradientCard({ variant, title, children }: Props) {
  return (
    <div className={styles.card} data-variant={variant}>
      <strong>{title}</strong>
      <div>{children}</div>
    </div>
  );
}

export function GradientCardGroup({ children }: { children: ReactNode }) {
  return <div className={styles.group}>{children}</div>;
}

export function GradientCardArrow({ children }: { children: ReactNode }) {
  return <div className={styles.arrow}>{children}</div>;
}
