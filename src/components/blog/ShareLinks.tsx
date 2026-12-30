import { CopyButton } from "@/components/CopyButton";
import { ButtonLink } from "@/design/Button";
import button from "@/design/Button.module.css";

import styles from "./NoteFooter.module.css";

export function ShareLinks({ title, url }: { title: string; url: string }) {
  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);

  return (
    <div className={styles.share}>
      <ButtonLink
        size="small"
        href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
      >
        Share on X
      </ButtonLink>
      <ButtonLink
        size="small"
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
      >
        LinkedIn
      </ButtonLink>
      <ButtonLink size="small" href={`mailto:?subject=${encodedTitle}&body=${encodedUrl}`}>
        Email
      </ButtonLink>
      <CopyButton className={`${button.button} ${button.small}`} text={url} label="Copy link" />
    </div>
  );
}
