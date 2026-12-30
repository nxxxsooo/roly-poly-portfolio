import { evaluate } from "@mdx-js/mdx";
import type { ReactNode } from "react";
import * as runtime from "react/jsx-runtime";
import remarkGfm from "remark-gfm";

import { components } from "./components";
import { rehypeEditorial, rehypeMinutes, remarkLabels } from "./editorial";
import { type Heading, rehypeHeadings } from "./headings";
import styles from "./Prose.module.css";

/** Compiles a post or case study at build time. The table of contents comes from the same pass. */
export async function renderMdx(
  source: string,
  taken: string[] = [],
): Promise<{ content: ReactNode; headings: Heading[]; minutes: { en: number; zh: number } }> {
  const headings: Heading[] = [];
  const minutes = { en: 1, zh: 1 };
  const { default: Content } = await evaluate(source, {
    ...runtime,
    remarkPlugins: [remarkGfm, remarkLabels],
    rehypePlugins: [rehypeHeadings(headings, taken), rehypeMinutes(minutes), rehypeEditorial],
  });

  return {
    headings,
    minutes,
    content: (
      <div className={styles.prose}>
        <Content components={components} />
      </div>
    ),
  };
}
