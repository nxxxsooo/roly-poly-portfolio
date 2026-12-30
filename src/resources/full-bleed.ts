import { site } from "@/site.config";

type Edges = { top: string; bottom: string };

const edges: Record<string, Edges> = {
  "/": { top: "#ff6a3d", bottom: "#ffe9cf" },
  "/work": { top: "#c9f13d", bottom: "#ffe9cf" },
  "/blog": { top: "#ff9ecb", bottom: "#ffe9cf" },
  "/gallery": { top: "#2a1f66", bottom: "#ffe9cf" },
};

export const fullBleedRoutes = edges;

export const projectColours: Record<string, string> = site.projectColours;

export function fullBleedFor(pathname: string): Edges | undefined {
  const section = pathname.replace(/^\/(work|blog)\/.+$/, "/$1");
  const base = edges[section];
  if (!base) return undefined;
  const slug = pathname.match(/^\/work\/([^/]+)\/?$/)?.[1];
  const own = slug ? projectColours[slug] : undefined;
  return own ? { top: own, bottom: base.bottom } : base;
}
