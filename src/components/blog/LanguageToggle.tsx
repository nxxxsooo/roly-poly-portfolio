"use client";

import { useLocale } from "@/contexts/LocaleContext";

import styles from "./Locale.module.css";

const options = [
  { label: "EN", value: "en" },
  { label: "中文", value: "zh" },
] as const;

export function LanguageToggle() {
  const { locale, setLocale } = useLocale();

  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset would bring its own box and legend
    <div className={styles.toggle} role="group" aria-label="Language">
      {options.map(({ label, value }) => (
        <button
          key={value}
          type="button"
          className={styles.option}
          aria-pressed={locale === value}
          onClick={() => setLocale(value)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
