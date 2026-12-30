"use client";

import Link from "next/link";
import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";

import { HiEnvelope, HiOutlineMagnifyingGlass, HiXMark } from "react-icons/hi2";
import {
  PiBookBookmarkDuotone,
  PiGridFourDuotone,
  PiHandshakeDuotone,
  PiHouseDuotone,
  PiImageDuotone,
} from "react-icons/pi";

import styles from "./SearchDialog.module.css";

const icons = {
  home: PiHouseDuotone,
  grid: PiGridFourDuotone,
  services: PiHandshakeDuotone,
  email: HiEnvelope,
  book: PiBookBookmarkDuotone,
  gallery: PiImageDuotone,
};

const sections = ["Pages", "Projects", "Notes"] as const;

export type SearchItem = {
  id: string;
  name: string;
  section: (typeof sections)[number];
  keywords: string;
  href: string;
  description?: string;
  icon: keyof typeof icons;
};

export function SearchDialog({ items, onClose }: { items: SearchItem[]; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = items.filter((item) => {
    const text = `${item.name} ${item.keywords}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
  const results = sections.flatMap((section) => matches.filter((item) => item.section === section));
  const activeId = results[active] && `${id}-${results[active].id}`;

  useEffect(() => {
    dialog.current?.showModal();
    input.current?.focus();
  }, []);

  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: "nearest" });
  }, [activeId]);

  const close = () => dialog.current?.close();

  const onKeyDown = (event: KeyboardEvent) => {
    // Enter and the arrows belong to the input method while it is composing Chinese.
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter") {
      event.preventDefault();
      if (activeId) document.getElementById(activeId)?.click();
    } else if ((event.key === "ArrowDown" || event.key === "ArrowUp") && results.length) {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((active + step + results.length) % results.length);
    }
  };

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: The click closes on the backdrop; Escape is native.
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-label="Search"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialog.current) close();
      }}
    >
      <div className={styles.panel}>
        <div className={styles.field}>
          <HiOutlineMagnifyingGlass className={styles.glass} aria-hidden="true" />
          <input
            ref={input}
            className={styles.input}
            type="text"
            role="combobox"
            aria-label="Search"
            aria-autocomplete="list"
            aria-expanded={results.length > 0}
            aria-controls={`${id}-list`}
            aria-activedescendant={activeId}
            placeholder="Search"
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="go"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
          />
          <button type="button" className={styles.close} aria-label="Close search" onClick={close}>
            <HiXMark aria-hidden="true" />
          </button>
        </div>
        <div className={styles.results} id={`${id}-list`} role="listbox" aria-label="Results">
          {sections.map((section) => {
            const group = results.filter((item) => item.section === section);
            if (!group.length) return null;
            return (
              <div key={section} role="group" aria-labelledby={`${id}-${section}`}>
                <div className={styles.section} id={`${id}-${section}`} role="presentation">
                  {section}
                </div>
                {group.map((item) => {
                  const index = results.indexOf(item);
                  const Icon = icons[item.icon];
                  const external = item.href.startsWith("https://");
                  const Anchor = external ? "a" : Link;
                  return (
                    <Anchor
                      key={item.id}
                      id={`${id}-${item.id}`}
                      className={styles.option}
                      href={item.href}
                      target={external ? "_blank" : undefined}
                      rel={external ? "noreferrer" : undefined}
                      role="option"
                      aria-selected={index === active}
                      tabIndex={-1}
                      onPointerMove={() => setActive(index)}
                      onClick={close}
                    >
                      <Icon className={styles.icon} aria-hidden="true" />
                      <span className={styles.text}>
                        <span className={styles.name}>{item.name}</span>
                        <span className={styles.description}>{item.description}</span>
                      </span>
                    </Anchor>
                  );
                })}
              </div>
            );
          })}
        </div>
        <div role="status">
          {!results.length && (
            <div className={styles.empty}>
              <strong>Nothing found for “{query.trim()}”</strong>
              <span>Try a shorter word, or a title in English or Chinese.</span>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
