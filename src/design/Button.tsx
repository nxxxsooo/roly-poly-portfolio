import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./Button.module.css";

type ButtonLinkProps = {
  href: string;
  children: ReactNode;
  variant?: "primary" | "secondary";
  size?: "default" | "small";
  className?: string;
  /** Extra attributes for the anchor, e.g. aria-label or analytics data attributes. */
  [attr: `data-${string}`]: string | undefined;
};

const isExternal = (href: string) => /^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(href) || href.startsWith("mailto:");

/** Pill link in the personal design language. Internal paths use next/link, everything else a plain anchor. */
export function ButtonLink({
  href,
  children,
  variant = "secondary",
  size = "default",
  className,
  ...rest
}: ButtonLinkProps) {
  const classes = [
    styles.button,
    variant === "primary" ? styles.primary : "",
    size === "small" ? styles.small : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  if (isExternal(href) || href.startsWith("#")) {
    return (
      <a className={classes} href={href} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <Link className={classes} href={href} {...rest}>
      {children}
    </Link>
  );
}
