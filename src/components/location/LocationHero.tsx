"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import styles from "./LocationHero.module.css";

/** The location buttons sit at the foot of the first screen. Keep the
 * floating consent controls above them until there's room below them. */
export function LocationHero({ children }: { children: ReactNode }) {
  const hero = useRef<HTMLElement>(null);
  const [position, setPosition] = useState<"intro" | "scrolled" | "past">("intro");

  useEffect(() => {
    if (!hero.current || typeof IntersectionObserver === "undefined") return;
    // Once a third has scrolled away, the bottom of a portrait phone is
    // clear. In landscape wait for the entire hero to leave the viewport.
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) setPosition("past");
      else setPosition(entry.intersectionRatio < 2 / 3 ? "scrolled" : "intro");
    }, { threshold: [0, 2 / 3] });
    observer.observe(hero.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={hero}
      data-location-hero={position}
      className={`${styles.hero} relative -mt-[72px] flex min-h-[100svh] items-end overflow-hidden bg-charcoal text-white lg:-mt-[84px]`}
    >
      {children}
    </section>
  );
}
