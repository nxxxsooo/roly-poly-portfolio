"use client";

import { useEffect, useState } from "react";

import { useLocale } from "@/contexts/LocaleContext";
import { sectionColors } from "@/mdx/colors";
import type { Heading } from "@/mdx/headings";

import styles from "./Contents.module.css";

/** Table of contents of an article: beside it on wide screens, folded above it on small ones, in the language being read. */
export function Contents({ headings }: { headings: Heading[] }) {
  const { locale } = useLocale();
  const [active, setActive] = useState("");
  const items = headings.filter(
    ({ level, lang }) => level <= 3 && (lang === undefined || lang === locale),
  );
  const ids = items.map(({ id }) => id).join(" ");

  useEffect(() => {
    const targets = ids
      .split(" ")
      .map((id) => document.getElementById(id))
      .filter((element) => element !== null);
    const update = () => {
      const passed = targets.filter((element) => element.getBoundingClientRect().top < 160);
      setActive((passed.at(-1) ?? targets[0])?.id ?? "");
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [ids]);

  if (items.length < 2) return null;

  const label = locale === "zh" ? "目录" : "In this article";
  let section = -1;
  const list = (
    <ol>
      {items.map(({ id, text, level }) => {
        if (level === 2) section++;
        return (
          <li key={id} data-level={level} data-color={sectionColors[Math.max(section, 0) % 4]}>
            <a
              className={styles.link}
              href={`#${id}`}
              aria-current={id === active ? "location" : undefined}
            >
              {text}
            </a>
          </li>
        );
      })}
    </ol>
  );

  return (
    <>
      <nav className={styles.contents} aria-label={label}>
        {list}
      </nav>
      <details className={styles.folded}>
        <summary>{label}</summary>
        {list}
      </details>
    </>
  );
}
