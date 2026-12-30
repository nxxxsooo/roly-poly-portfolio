"use client";

import { CopyButton } from "@/components/CopyButton";
import { useLocale } from "@/contexts/LocaleContext";

import styles from "./InstallCommand.module.css";

export function InstallCommand({ command }: { command: string }) {
  const zh = useLocale().locale === "zh";
  return (
    <div className={styles.command} id="install">
      <code>{command}</code>
      <span data-site-event="install_copy_click" data-site-method="case_study">
        <CopyButton
          className={styles.copy}
          text={command}
          label={zh ? "复制" : "Copy"}
          copiedLabel={zh ? "已复制" : "Copied"}
        />
      </span>
    </div>
  );
}
