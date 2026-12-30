"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { HiOutlineMagnifyingGlass } from "react-icons/hi2";
import { PiBookBookmarkDuotone, PiGridFourDuotone, PiHouseDuotone, PiImageDuotone } from "react-icons/pi";

import { site } from "@/site.config";
import { fullBleedFor } from "@/resources/full-bleed";

import styles from "./Header.module.css";
import type { SearchItem } from "./search/SearchDialog";
import { LiquidNavbar } from "./ui/liquid-glass-navbar";

const SearchDialog = dynamic(() => import("./search/SearchDialog").then((module) => module.SearchDialog), {
  ssr: false,
});

const icons = {
  home: PiHouseDuotone,
  grid: PiGridFourDuotone,
  book: PiBookBookmarkDuotone,
  gallery: PiImageDuotone,
};

const pageItems: SearchItem[] = site.nav.map((item) => ({
  id: "page-" + item.href,
  name: item.label,
  section: "Pages",
  keywords: item.label + " " + item.blurb,
  href: item.href,
  icon: item.icon,
  description: item.blurb,
}));

export type HeaderSearchItem = {
  id: string;
  name: string;
  section: "Projects" | "Notes";
  keywords: string;
  href: string;
  description?: string;
  icon: "grid" | "book";
};

export function Header({ contentItems = [] }: { contentItems?: HeaderSearchItem[] }) {
  const pathname = usePathname() ?? "";
  const fullBleed = fullBleedFor(pathname) ?? { top: "var(--mj-bg)", bottom: "var(--mj-bg)" };
  const [searchOpen, setSearchOpen] = useState(false);
  const searchTrigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const toggle = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "k") return;
      event.preventDefault();
      setSearchOpen((open) => !open);
    };
    document.addEventListener("keydown", toggle);
    return () => document.removeEventListener("keydown", toggle);
  }, []);

  useEffect(() => setSearchOpen(false), [pathname]);

  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !searchOpen) searchTrigger.current?.focus({ preventScroll: true });
    wasOpen.current = searchOpen;
  }, [searchOpen]);

  const active = site.nav.findIndex(({ href }) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/"),
  );

  const navItems = site.nav.map(({ label, href, icon }) => {
    const Icon = icons[icon];
    return { label, href, icon: <Icon size={18} aria-hidden="true" /> };
  });

  return (
    <>
      <style>{`html:has(header[data-full-bleed]) { --full-bleed-top: ${fullBleed.top}; --full-bleed-bottom: ${fullBleed.bottom}; }`}</style>
      <header className={styles.header} data-full-bleed="">
        <div className={styles.navigation}>
          <LiquidNavbar className={styles.glassNav} items={navItems} active={active} calm />
          <button
            ref={searchTrigger}
            type="button"
            className={styles.searchTrigger}
            aria-label="Search projects and notes"
            aria-haspopup="dialog"
            onClick={() => setSearchOpen(true)}
          >
            <HiOutlineMagnifyingGlass aria-hidden="true" />
          </button>
        </div>
      </header>
      {searchOpen && <SearchDialog items={[...pageItems, ...contentItems]} onClose={() => setSearchOpen(false)} />}
    </>
  );
}
