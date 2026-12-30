import type { Element, ElementContent, Nodes, Root, RootContent } from "hast";
import type { Blockquote, Root as MdastRoot, Nodes as MdastNodes } from "mdast";

import { sectionColors } from "./colors";
import { textOf } from "./headings";

const isElement = (node: Nodes | undefined, tag?: string): node is Element =>
  node?.type === "element" && (tag === undefined || node.tagName === tag);

const isBlank = (node: Nodes) => node.type === "text" && node.value.trim() === "";

const has = (node: Nodes, tag: string): boolean =>
  isElement(node, tag) || ("children" in node && node.children.some((child) => has(child, tag)));

/** A quote that opens with a bold label is a highlight block; a short one without code or links is set large. */
function quoteKind(quote: Element) {
  const blocks = quote.children.filter((child) => !isBlank(child));
  const first = blocks[0];
  if (isElement(first, "p") && isElement(first.children[0], "strong")) return "note";
  const width = widthOf(textOf(quote).trim());
  return blocks.length === 1 && width <= 170 && !has(quote, "code") && !has(quote, "a") ? "pull" : "quote";
}

/** Characters, with Han counted double because each takes twice the room. */
const widthOf = (text: string) => text.length + (text.match(/\p{Script=Han}/gu)?.length ?? 0);

/** The opening quote or short first paragraph is set large; the first long paragraph gets a drop cap. */
function markOpening(blocks: RootContent[]) {
  const [first, second] = blocks;
  let text = first;
  if (isElement(first, "blockquote") && first.properties.dataKind !== "note") {
    first.properties.dataKind = "lead";
    text = second;
  } else if (isElement(first, "p") && !has(first, "img") && widthOf(textOf(first)) <= 320) {
    first.properties.dataLead = "";
    text = second;
  }
  if (!isElement(text, "p") || widthOf(textOf(text)) < 180) return;
  const [start] = text.children;
  if (start?.type === "text" && /^\p{L}/u.test(start.value)) text.properties.dataCap = "";
}

/** Wraps each h2 and what follows it in a section that carries the next colour. */
function sections(children: RootContent[]): RootContent[] {
  const result: RootContent[] = [];
  let section: Element | undefined;
  let count = 0;
  for (const child of children) {
    if (isElement(child, "h2")) {
      section = {
        type: "element",
        tagName: "section",
        properties: { dataColor: sectionColors[count++ % sectionColors.length] },
        children: [],
      };
      result.push(section);
    }
    if (section) section.children.push(child as ElementContent);
    else result.push(child);
  }
  // The next heading already marks the break, so a rule right before it says it twice.
  const last = result.length;
  result.forEach((node, index) => {
    const siblings = isElement(node, "section") && index < last - 1 ? node.children : undefined;
    const tail = siblings?.findLast((child) => !isBlank(child));
    if (siblings && isElement(tail, "hr")) siblings.splice(siblings.indexOf(tail), 1);
  });
  return result;
}

/** Only a quote that stands alone in its section is set large; a run of them is a list of examples. */
function calmPulls(blocks: Nodes[]) {
  const pulls = blocks.filter(
    (block): block is Element => isElement(block, "blockquote") && block.properties.dataKind === "pull",
  );
  if (pulls.length > 1) for (const pull of pulls) pull.properties.dataKind = "quote";
}

/** Magazine structure from plain Markdown: opening, coloured sections and kinds of quote. */
export function rehypeEditorial() {
  const visit = (node: Nodes) => {
    if (isElement(node, "blockquote")) node.properties.dataKind = quoteKind(node);
    if ("children" in node) for (const child of node.children) visit(child as Nodes);
  };
  const arrange = (parent: { children: RootContent[] }) => {
    markOpening(parent.children.filter((child) => !isBlank(child)));
    parent.children = sections(parent.children);
    calmPulls(parent.children);
    for (const child of parent.children) if (isElement(child, "section")) calmPulls(child.children);
  };

  return (tree: Root) => {
    visit(tree);
    for (const child of tree.children as Nodes[]) {
      if ("name" in child && (child.name === "En" || child.name === "Cn")) {
        arrange(child as unknown as { children: RootContent[] });
      }
    }
    arrange(tree);
  };
}

function label(quote: Blockquote) {
  const [first] = quote.children;
  if (first?.type !== "paragraph" || first.children[0]?.type !== "text") return;
  const [text] = first.children;
  const match = /^\[!([^\]]+)\]\s*/.exec(text.value);
  if (!match) return;
  const name = /^[A-Z]+$/.test(match[1]) ? match[1][0] + match[1].slice(1).toLowerCase() : match[1];
  text.value = text.value.slice(match[0].length);
  if (!text.value) first.children.shift();
  if (first.children.length === 0) quote.children.shift();
  quote.children.unshift({
    type: "paragraph",
    children: [{ type: "strong", children: [{ type: "text", value: name }] }],
  });
}

/** `> [!TIP]`, as on GitHub, with any label in either language. Pages and RSS share it. */
export function remarkLabels() {
  const visit = (node: MdastNodes) => {
    if (node.type === "blockquote") label(node);
    if ("children" in node) for (const child of node.children) visit(child);
  };
  return (tree: MdastRoot) => visit(tree);
}

/** Minutes of reading per language, leaving code out. */
export function rehypeMinutes(minutes: { en: number; zh: number }) {
  return () => (tree: Root) => {
    const text = { en: "", zh: "", both: "" };
    const visit = (node: Nodes, lang: keyof typeof text) => {
      if (isElement(node, "pre")) return;
      if (node.type === "text") text[lang] += ` ${node.value}`;
      const name = "name" in node ? node.name : undefined;
      const inner = name === "En" ? "en" : name === "Cn" ? "zh" : lang;
      if ("children" in node) for (const child of node.children) visit(child as Nodes, inner);
    };
    visit(tree, "both");
    for (const lang of ["en", "zh"] as const) {
      const read = text[lang] + text.both;
      const han = read.match(/\p{Script=Han}/gu)?.length ?? 0;
      const words = read.match(/[\p{Script=Latin}\d][\p{Script=Latin}\d'’.-]*/gu)?.length ?? 0;
      // Without language blocks, a page that says everything twice is read once.
      const time = text[lang] ? han / 400 + words / 230 : Math.max(han / 400, words / 230);
      minutes[lang] = Math.max(1, Math.round(time));
    }
  };
}
