import Link from "next/link";

import { gallery, person, social } from "@/resources";
import { iconLibrary } from "@/resources/icons";
import { isAppPageHref } from "@/utils/links";

import styles from "./Footer.module.css";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className={styles.footer}>
      <div className={styles.card}>
        <p className={styles.copyright}>
          © {year} / <strong>{person.name}</strong>
          {" · "}
          <Link href={gallery.path}>{gallery.label}</Link>
        </p>
        <div className={styles.links}>
          {social.map((item) => {
            const Icon = iconLibrary[item.icon];
            if (!Icon || !item.link) return null;
            const props = { className: styles.control, "aria-label": item.name, title: item.name };
            if (isAppPageHref(item.link)) {
              return (
                <Link key={item.name} href={item.link} {...props}>
                  <Icon aria-hidden="true" />
                </Link>
              );
            }
            const external = /^https?:\/\//.test(item.link);
            return (
              <a
                key={item.name}
                href={item.link}
                target={external ? "_blank" : undefined}
                rel={external ? "noreferrer" : undefined}
                {...props}
              >
                <Icon aria-hidden="true" />
              </a>
            );
          })}
        </div>
      </div>
    </footer>
  );
}
