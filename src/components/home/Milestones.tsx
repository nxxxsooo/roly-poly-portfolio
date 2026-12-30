"use client";

import { type CSSProperties, useEffect, useRef } from "react";
import type { About } from "@/types";
import styles from "./Milestones.module.css";

/** Progressive enhancement: the server-rendered list is visible without JavaScript. */
export function Milestones({ timeline }: { timeline: About["timeline"] }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const element = ref.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!element || reduced.matches || !("IntersectionObserver" in window)) return;
    // Never hide content that was already visible when hydration finished.
    if (element.getBoundingClientRect().top < window.innerHeight) return;
    element.dataset.motion = "pending";
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      element.dataset.motion = "playing";
      observer.disconnect();
    }, { rootMargin: "-100px 0px", threshold: 0 });
    observer.observe(element);
    const stop = () => {
      if (reduced.matches) {
        delete element.dataset.motion;
        observer.disconnect();
      }
    };
    reduced.addEventListener("change", stop);
    return () => {
      observer.disconnect();
      reduced.removeEventListener("change", stop);
      delete element.dataset.motion;
    };
  }, []);

  return (
    <section id="build-timeline" className={styles.timeline} aria-labelledby="build-timeline-title" ref={ref}>
      <div className={styles.heading}>
        <p className={styles.label}>{timeline.label}</p>
        <h3 id="build-timeline-title" className={styles.title}>{timeline.title}</h3>
      </div>
      <ol className={styles.list}>
        {timeline.items.map((item, index) => (
          <li key={`${item.year}-${item.title}`} className={styles.item} style={{ "--milestone-index": index } as CSSProperties}>
            <div className={styles.row}>
              <span className={styles.dot} aria-hidden="true" />
              <div className={styles.card}>
                <time className={styles.year} dateTime={item.year}>{item.year}</time>
                <h4 className={styles.cardTitle}>{item.title}</h4>
                <p className={styles.description}>{item.description}</p>
                {item.links?.map(({ label, href, newTab }) => (
                  <a
                    key={href}
                    className={styles.link}
                    href={href}
                    target={newTab ? "_blank" : undefined}
                    rel={newTab ? "noopener noreferrer" : undefined}
                  >
                    {label} <span aria-hidden="true">{href.startsWith("/") ? "→" : "↗"}</span>
                  </a>
                ))}
              </div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
