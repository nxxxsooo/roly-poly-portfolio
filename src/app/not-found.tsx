import { ButtonLink } from "@/design/Button";
import pageStyles from "@/design/Page.module.css";

import styles from "./not-found.module.css";

export default function NotFound() {
  return (
    <div className={`${pageStyles.page} ${styles.page}`}>
      <section className={styles.card} aria-labelledby="not-found-title">
        <p className={styles.code}>404</p>
        <h1 id="not-found-title" className={styles.title}>
          There is no page at this address.
        </h1>
        <div className={styles.actions}>
          <ButtonLink href="/" variant="primary">
            Home
          </ButtonLink>
          <ButtonLink href="/work">Projects</ButtonLink>
          <ButtonLink href="/blog">Notes</ButtonLink>
        </div>
      </section>
    </div>
  );
}
