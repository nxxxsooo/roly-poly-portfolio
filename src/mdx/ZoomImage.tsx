"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useState } from "react";

import styles from "./Prose.module.css";

const Viewer = dynamic(() => import("@/components/gallery/Viewer"), { ssr: false });

type Props = { src: string; alt: string; width: number; height: number; caption?: string };

export function ZoomImage({ src, alt, width, height, caption }: Props) {
  const [open, setOpen] = useState(false);
  const animated = /\.(?:gif|svg)$/i.test(src);

  return (
    <>
      <button
        type="button"
        className={styles.zoom}
        onClick={() => setOpen(true)}
        style={{ maxWidth: `min(${width}px, ${((width / height) * 85).toFixed(1)}vh)` }}
        aria-label={alt ? `Enlarge image: ${alt}` : "Enlarge image"}
      >
        <Image
          src={src}
          alt={alt}
          width={width}
          height={height}
          sizes="(max-width: 1000px) 100vw, 976px"
          unoptimized={animated}
        />
      </button>
      {caption && <span className={styles.caption}>{caption}</span>}
      {open && (
        <Viewer slides={[{ src, alt, width, height }]} index={0} onClose={() => setOpen(false)} />
      )}
    </>
  );
}
