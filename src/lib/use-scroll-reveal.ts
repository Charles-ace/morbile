"use client";

import { useLayoutEffect } from "react";

const SELECTOR = ".in-view-gate, .reveal-up";

export function useScrollReveal(): void {
  useLayoutEffect(() => {
    const root = document.documentElement;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !("IntersectionObserver" in window)) {
      return;
    }

    root.dataset.motion = "on";

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -4% 0px" }
    );

    const targets = document.querySelectorAll(SELECTOR);
    for (const el of targets) {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92) {
        el.classList.add("in-view");
      } else {
        observer.observe(el);
      }
    }

    return () => {
      observer.disconnect();
      delete root.dataset.motion;
    };
  }, []);
}
