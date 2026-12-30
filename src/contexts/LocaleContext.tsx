"use client";

import styles from "@/components/blog/Locale.module.css";
import { createContext, type ReactNode, useContext, useEffect, useState } from "react";

export type Locale = "en" | "zh";

const LocaleContext = createContext<{ locale: Locale; setLocale: (locale: Locale) => void }>({
  locale: "en",
  setLocale: () => {},
});

export const useLocale = () => useContext(LocaleContext);

const isLocale = (value: string | null): value is Locale => value === "en" || value === "zh";

function detectLocale(): Locale {
  const param = new URLSearchParams(window.location.search).get("lang");
  if (isLocale(param)) return param;
  const saved = localStorage.getItem("blog-locale");
  if (isLocale(saved)) return saved;
  return navigator.language.startsWith("zh") ? "zh" : "en";
}

/** Both languages are in the page; `data-locale` on the wrapper decides which one CSS shows. */
export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");
  const [linkedSection, setLinkedSection] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const target = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
    const linked = target?.closest("[data-lang]")?.getAttribute("data-lang") ?? null;
    setLocaleState(isLocale(linked) ? linked : detectLocale());
    setLinkedSection(target);
  }, []);

  // Runs once the language above is on screen; a hidden section has no position to scroll to.
  useEffect(() => linkedSection?.scrollIntoView(), [linkedSection]);

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    localStorage.setItem("blog-locale", next);
    const url = new URL(window.location.href);
    url.searchParams.set("lang", next);
    window.history.replaceState(null, "", url);
  };

  return (
    <LocaleContext.Provider value={{ locale, setLocale }}>
      <div className={styles.scope} data-locale={locale}>
        {children}
      </div>
    </LocaleContext.Provider>
  );
}
