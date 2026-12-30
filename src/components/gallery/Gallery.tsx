"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useState } from "react";
import { type Photo, RowsPhotoAlbum } from "react-photo-album";
import "react-photo-album/rows.css";

import type { GalleryGroup } from "@/types";

import styles from "./Gallery.module.css";

const Viewer = dynamic(() => import("./Viewer"), { ssr: false });

type Group = Pick<GalleryGroup, "title" | "note"> & { photos: (Photo & { alt: string })[] };

/** Photos in justified rows at their own proportions; any photo opens the full-screen viewer. */
export function Gallery({ groups }: { groups: Group[] }) {
  const [index, setIndex] = useState(-1);
  const all = groups.flatMap(({ photos }) => photos);

  return (
    <div className={styles.body}>
      {groups.map(({ title, photos, note }, groupIndex) => (
        <section key={title} aria-label={title}>
          <h2 className={styles.title}>{title}</h2>
          <RowsPhotoAlbum
            photos={photos}
            spacing={12}
            targetRowHeight={(width) => (width < 600 ? 180 : 300)}
            rowConstraints={{ singleRowMaxHeight: 560 }}
            defaultContainerWidth={1080}
            sizes={{
              size: "1080px",
              sizes: [{ viewport: "(max-width: 1160px)", size: "calc(100vw - 48px)" }],
            }}
            onClick={({ photo }) => setIndex(all.findIndex(({ src }) => src === photo.src))}
            componentsProps={{
              button: ({ photo }) => ({
                className: styles.photo,
                "aria-label": `Open photo: ${photo.alt}`,
              }),
            }}
            render={{
              image: ({ alt = "", sizes }, { photo, index: photoIndex }) => (
                <Image
                  src={photo.src}
                  alt={alt}
                  width={photo.width}
                  height={photo.height}
                  sizes={sizes}
                  priority={groupIndex === 0 && photoIndex < 2}
                  className={styles.image}
                />
              ),
            }}
          />
          {note && (
            <p className={styles.note}>
              {note.text}
              {note.links.map(({ label, href }) => (
                <a key={href} href={href} target="_blank" rel="noopener noreferrer">
                  {label}
                </a>
              ))}
            </p>
          )}
        </section>
      ))}
      {index >= 0 && <Viewer slides={all} index={index} onClose={() => setIndex(-1)} />}
    </div>
  );
}
