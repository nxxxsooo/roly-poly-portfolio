import type { Element, ElementContent, Nodes } from "hast";
import { toHtml } from "hast-util-to-html";
import type { Root } from "mdast";
import type { MdxJsxFlowElement, MdxJsxTextElement } from "mdast-util-mdx-jsx";
import remarkGfm from "remark-gfm";
import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";

import { remarkLabels } from "./editorial";

type Jsx = MdxJsxFlowElement | MdxJsxTextElement;
type State = { all: (node: Jsx) => ElementContent[] };

const parser = unified().use(remarkParse).use(remarkGfm).use(remarkMdx);
const labels = remarkLabels();

/** Plain HTML tags stay; site components leave their title and content. */
function jsx(state: State, node: Jsx): ElementContent[] {
  const children = state.all(node);
  const attributes: Record<string, string | true> = {};
  for (const item of node.attributes) {
    if (item.type === "mdxJsxAttribute" && (typeof item.value === "string" || item.value == null)) {
      attributes[item.name] = item.value ?? true;
    }
  }
  if (node.name && /^[a-z]/.test(node.name)) {
    return [{ type: "element", tagName: node.name, properties: attributes, children }];
  }
  if (typeof attributes.title !== "string") return children;
  const title: Element = {
    type: "element",
    tagName: "p",
    properties: {},
    children: [
      {
        type: "element",
        tagName: "strong",
        properties: {},
        children: [{ type: "text", value: attributes.title }],
      },
    ],
  };
  return [title, ...children];
}

const toHast = unified().use(remarkRehype, {
  handlers: { mdxJsxFlowElement: jsx, mdxJsxTextElement: jsx },
});

/** Feed readers have no base URL, so site-relative links and images become absolute. */
function absolute(node: Nodes, page: string) {
  if (node.type === "element") {
    for (const key of ["href", "src", "srcSet"]) {
      const value = node.properties[key];
      if (typeof value !== "string") continue;
      if (value.startsWith("#")) node.properties[key] = page + value;
      else if (value.startsWith("/")) node.properties[key] = new URL(value, page).href;
    }
  }
  if ("children" in node) for (const child of node.children) absolute(child, page);
}

/** One language of a post as HTML for RSS, from the same Markdown grammar the pages use. */
export function mdxToFeedHtml(source: string, lang: "en" | "cn", page: string): string {
  const tree = parser.parse(source) as Root;
  labels(tree);
  const name = lang === "cn" ? "Cn" : "En";
  const blocks = tree.children.filter(
    (node): node is MdxJsxFlowElement => node.type === "mdxJsxFlowElement" && node.name === name,
  );
  const children = blocks.length > 0 ? blocks.flatMap((block) => block.children) : tree.children;
  const hast = toHast.runSync({ type: "root", children } as Root) as Nodes;
  absolute(hast, page);
  return toHtml(hast);
}
