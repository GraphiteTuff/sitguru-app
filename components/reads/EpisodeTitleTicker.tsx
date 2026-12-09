"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import styles from "./EpisodeTitleTicker.module.css";

export default function EpisodeTitleTicker({ title }: { title: string }) {
  const viewport = useRef<HTMLSpanElement>(null);
  const firstCopy = useRef<HTMLSpanElement>(null);
  const [layout, setLayout] = useState({ width: 0, copies: 2 });

  useEffect(() => {
    const frame = viewport.current;
    const copy = firstCopy.current;
    if (!frame || !copy) return;

    function measure() {
      if (!frame || !copy) return;
      const width = copy.getBoundingClientRect().width;
      if (width > 0) setLayout({ width, copies: Math.ceil(frame.clientWidth / width) + 1 });
    }

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    observer.observe(copy);
    return () => observer.disconnect();
  }, [title]);

  return (
    <span className={styles.viewport} ref={viewport} title={title}>
      <span className="sr-only">{title}</span>
      <span aria-hidden="true" className={styles.track} style={{
        "--period": -layout.width + "px",
        animationDuration: Math.max(1, layout.width / 32) + "s",
      } as CSSProperties}>
        {Array.from({ length: layout.copies }, (_, index) => (
          <span key={index} ref={index === 0 ? firstCopy : undefined} className={styles.copy}>{title}</span>
        ))}
      </span>
    </span>
  );
}
