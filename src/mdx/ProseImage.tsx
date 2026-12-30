import fs from "node:fs";
import path from "node:path";
import { imageSize } from "image-size";
import type { ComponentProps } from "react";

import { ZoomImage } from "./ZoomImage";

/** Local images get their real size at build time, so the text below never jumps. */
export function ProseImage({ src, alt = "", title }: ComponentProps<"img">) {
  if (typeof src !== "string" || !src) throw new Error("An image in MDX needs a src");
  if (!src.startsWith("/")) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} loading="lazy" />;
  }
  const file = path.join(process.cwd(), "public", decodeURIComponent(src.split(/[?#]/)[0]));
  const { width, height } = imageSize(fs.readFileSync(file));
  return <ZoomImage src={src} alt={alt} width={width} height={height} caption={title} />;
}
