import type { MDXComponents } from "mdx/types";
import Link from "next/link";
import type { ComponentProps, ReactElement } from "react";

import { CodeBlock } from "@/components/blog/CodeBlock";
import { MermaidDiagram } from "@/components/blog/MermaidDiagram";
import { GradientCard, GradientCardArrow, GradientCardGroup } from "@/components/GradientCard";
import { isAppPageHref } from "@/utils/links";

import { ProseImage } from "./ProseImage";
import styles from "./Prose.module.css";

function Anchor({ href = "", children, ...props }: ComponentProps<"a">) {
  if (href.startsWith("/") && isAppPageHref(href)) {
    return (
      <Link href={href} {...props}>
        {children}
      </Link>
    );
  }
  const external = !href.startsWith("/") && !href.startsWith("#");
  return (
    <a

      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      {...props}
    >
      {children}
    </a>
  );
}

function heading(Tag: "h2" | "h3" | "h4" | "h5" | "h6") {
  return function ProseHeading({ id, children }: ComponentProps<"h2">) {
    return (
      <Tag id={id}>
        <span>{children}</span>
        <a className={styles.anchor} href={`#${id}`} aria-label="Link to this section">
          #
        </a>
      </Tag>
    );
  };
}

function Pre({ children }: ComponentProps<"pre">) {
  const { className = "", children: code = "" } = (
    children as ReactElement<{ className?: string; children?: string }>
  ).props;
  const language = className.replace("language-", "");
  if (language === "mermaid") return <MermaidDiagram code={code} />;
  return <CodeBlock code={code} language={language || "text"} />;
}

function Table(props: ComponentProps<"table">) {
  return (
    <div className={styles.table}>
      <table {...props} />
    </div>
  );
}

export const components: MDXComponents = {
  a: Anchor,
  h2: heading("h2"),
  h3: heading("h3"),
  h4: heading("h4"),
  h5: heading("h5"),
  h6: heading("h6"),
  img: ProseImage,
  pre: Pre,
  table: Table,
  En: ({ children }) => <div data-lang="en">{children}</div>,
  Cn: ({ children }) => (
    <div data-lang="zh" lang="zh-CN">
      {children}
    </div>
  ),
  GradientCard,
  GradientCardGroup,
  GradientCardArrow,
};
