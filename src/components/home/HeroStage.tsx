"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { navSlideDone } from "@/utils/navMotion";
import styles from "./Hero.module.css";
import { POSTER } from "./poster";

type Mounted = { destroy: () => void };

const HINT = "Grab me. Throw things. Swap my hat.";
const EMPTY_POSTER = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

/**
 * Who waits for a tap: a coarse primary pointer on a narrow viewport (a phone).
 * Everything else (mouse or trackpad, or any wide viewport) loads the scene by itself after the first paint.
 * This is capability plus viewport, no user-agent sniffing; the CSS in Hero.module.css uses the same media query to show the poster.
 */
export const TAP_TO_LOAD = "(pointer: coarse) and (max-width: 760px)";

/**
 * The 3D layer in front of the hero text. The server renders only a shell: the hero is complete without it.
 * three and Rapier load as separate chunks. Reduced motion mounts a static pose (or, on a phone, just the poster).
 */
export function HeroStage() {
  const hostRef = useRef<HTMLDivElement>(null);
  const resetRef = useRef<HTMLButtonElement>(null);
  const hintRef = useRef<HTMLSpanElement>(null);
  const wakeRef = useRef<HTMLButtonElement>(null);
  const [waking, setWaking] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    const resetBtn = resetRef.current;
    const hintEl = hintRef.current;
    const wakeBtn = wakeRef.current;
    if (!host || !resetBtn || !hintEl || !wakeBtn) return;

    const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const tapQuery = window.matchMedia(TAP_TO_LOAD);
    const debug = /[?&](debug|tune)\b/.test(location.search);
    let cancelled = false;
    let mounted: Mounted | null = null;
    let starting = false;
    let woken = false;
    let idleHandle: number | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let frame = 0;

    const start = async (settled: boolean) => {
      if (cancelled || starting || mounted) return;
      starting = true;
      try {
        const [{ mountFigure }] = await Promise.all([import("./figure/mount.js"), navSlideDone()]);
        if (cancelled) return;
        mounted = mountFigure({
          host,
          resetBtn,
          hintEl,
          reduced: reducedQuery.matches,
          canvasClass: styles.canvas,
          debug,
          settled,
        });
      } catch (error) {
        console.error("home figure failed to load", error);
        host.dataset.mode = "static";
        setWaking(false);
      } finally {
        starting = false;
      }
    };

    // Phones: the poster stands in until the figure is tapped; the simulation then starts from the pose in the poster.
    const onWake = () => {
      if (reducedQuery.matches || woken) return;
      woken = true;
      setWaking(true);
      void start(true);
    };
    wakeBtn.addEventListener("click", onWake);
    wakeBtn.dataset.ready = "1"; // the optional player can be activated once its listener is bound

    // Desktop: after the first paint (two frames), then when the main thread is idle. Not tied to `load`, which waits on third-party scripts.
    const schedule = () => {
      if (cancelled || tapQuery.matches || mounted) return;
      if (typeof window.requestIdleCallback === "function") {
        idleHandle = window.requestIdleCallback(() => void start(false), { timeout: 2000 });
      } else {
        timer = setTimeout(() => void start(false), 300);
      }
    };
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(schedule);
    });

    const onTapChange = () => schedule(); // a window resized from phone to desktop width stops waiting for a tap
    tapQuery.addEventListener("change", onTapChange);

    const onPreferenceChange = () => {
      mounted?.destroy();
      mounted = null;
      hintEl.textContent = HINT;
      if (tapQuery.matches && !woken) return; // the poster stays
      void start(woken && tapQuery.matches);
    };
    reducedQuery.addEventListener("change", onPreferenceChange);

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      wakeBtn.removeEventListener("click", onWake);
      delete wakeBtn.dataset.ready;
      tapQuery.removeEventListener("change", onTapChange);
      reducedQuery.removeEventListener("change", onPreferenceChange);
      if (idleHandle !== undefined) window.cancelIdleCallback(idleHandle);
      if (timer) clearTimeout(timer);
      mounted?.destroy();
      mounted = null;
    };
  }, []);

  return (
    <div ref={hostRef} className={styles.stage} data-mode="loading" data-waking={waking ? "1" : undefined}>
      {/* Phones only (CSS media query): the composed pose as a picture; a tap wakes the simulation */}
      <button ref={wakeRef} type="button" className={styles.wake} aria-label="Play with the figure">
        <picture>
          <source media={TAP_TO_LOAD} srcSet={POSTER.src} />
          {/* The phone's LCP image is eager/high-priority; desktop selects an inline pixel, not an unused download. */}
          <Image className={styles.poster} src={EMPTY_POSTER} alt="" width={POSTER.width} height={POSTER.height} loading="eager" fetchPriority="high" unoptimized />
        </picture>
        <span className={styles.wakeBar} aria-hidden="true">
          <span>{waking ? "Waking it up…" : "Tap the figure to play"}</span>
          <span className={styles.wakePill}>
            <span className={styles.wakeIcon} />
            {waking ? "Loading" : "Play"}
          </span>
        </span>
      </button>
      <div className={styles.hud}>
        <span ref={hintRef} className={styles.hint}>
          {HINT}
        </span>
        <div className={styles.hudActions}>
          <button ref={resetRef} type="button" className={styles.reset}>
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}
