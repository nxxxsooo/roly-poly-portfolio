import { CopyButton } from "@/components/CopyButton";
import button from "@/design/Button.module.css";

import styles from "./NoteFooter.module.css";

const COPY_HEADER = "<!-- Copied from blog post — feed this to your AI coding assistant -->";

export function ForAiCallout({ prompt, postUrl }: { prompt: string; postUrl: string }) {
  const fullPrompt = `${COPY_HEADER}\nReference: ${postUrl}\n\n${prompt.trim()}`;

  return (
    <section className={styles.forAi} aria-labelledby="for-ai">
      <h2 id="for-ai">For AI agents</h2>
      <p>
        Paste this prompt into a coding agent with shell and file tools, such as OpenCode, Claude
        Code, Cursor or Codex CLI. It reproduces the setup and checks each step first.
      </p>
      <CopyButton
        className={`${button.button} ${button.small}`}
        text={fullPrompt}
        label="Copy prompt"
      />
      <details>
        <summary>Show prompt</summary>
        <pre>{fullPrompt}</pre>
      </details>
    </section>
  );
}
