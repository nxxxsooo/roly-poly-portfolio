import { site } from "@/site.config";

import styles from "./Sections.module.css";

/** Three proof points between the current case and the notes. */
export function Proof() {
  return (
    <section className={styles.proof} aria-label="Proof">
      {site.proof.map((item) => (
        <div key={item.value} className={styles.proofItem}>
          <p className={styles.proofValue}>{item.value}</p>
          <p className={styles.proofLabel}>{item.label}</p>
        </div>
      ))}
    </section>
  );
}
