"use client";

import Lightbox, { type SlideImage } from "yet-another-react-lightbox";
import Zoom from "yet-another-react-lightbox/plugins/zoom";
import "yet-another-react-lightbox/styles.css";

type Props = { slides: SlideImage[]; index: number; onClose: () => void };

/** Full-screen image viewer: swipe, arrow keys, pinch or double-click to zoom, Escape to close. */
export default function Viewer({ slides, index, onClose }: Props) {
  const single = slides.length === 1;
  return (
    <Lightbox
      open
      close={onClose}
      index={index}
      slides={slides}
      plugins={[Zoom]}
      carousel={{ finite: single }}
      controller={{ closeOnBackdropClick: true }}
      render={single ? { buttonPrev: () => null, buttonNext: () => null } : undefined}
      styles={{ container: { backgroundColor: "rgb(20 16 58 / 96%)" } }}
    />
  );
}
