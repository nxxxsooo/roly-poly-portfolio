import type { Element, Nodes, Root } from "hast";
import { slugify as transliterate } from "transliteration";

export type Heading = { id: string; text: string; level: number; lang?: "en" | "zh" };

export function textOf(node: Nodes): string {
  if (node.type === "text") return node.value;
  return "children" in node ? node.children.map((child) => textOf(child as Nodes)).join("") : "";
}

/** Same slugs as before the engine change, so existing deep links keep working. */
function slugify(text: string) {
  return transliterate(text.replace(/&/g, " and "), { lowercase: true, separator: "-" }).replace(
    /--+/g,
    "-",
  );
}

/** Gives every heading a unique id and records it, with the language block it sits in. `taken` ids belong to the page around the text. */
export function rehypeHeadings(found: Heading[], taken: string[] = []) {
  const used = new Set(taken);

  const visit = (node: Nodes, lang?: Heading["lang"]) => {
    if (node.type === "element" && /^h[1-6]$/.test(node.tagName)) {
      const element = node as Element;
      // The page title is the only h1.
      if (element.tagName === "h1") element.tagName = "h2";
      const text = textOf(element).trim();
      const slug = slugify(text) || "section";
      let id = slug;
      for (let n = 2; used.has(id); n++) id = `${slug}-${n}`;
      used.add(id);
      element.properties.id = id;
      found.push({ id, text, level: Number(element.tagName[1]), lang });
      return;
    }
    if (!("children" in node)) return;
    const name = "name" in node ? node.name : undefined;
    const inner = name === "En" ? "en" : name === "Cn" ? "zh" : lang;
    for (const child of node.children) visit(child as Nodes, inner);
  };

  return () => (tree: Root) => visit(tree);
}
