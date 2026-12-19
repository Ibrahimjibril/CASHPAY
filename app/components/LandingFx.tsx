"use client";
import { useEffect } from "react";
import s from "../landing.module.css";

// Scroll-triggered reveals. Without JS, or with reduced motion, everything is simply visible.
export default function LandingFx() {
  useEffect(() => {
    const root = document.getElementById("cp-landing");
    if (!root) return;
    const els = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]"));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !("IntersectionObserver" in window)) {
      els.forEach((e) => e.setAttribute("data-in", "1"));
      return;
    }
    root.classList.add(s.fx);
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          if (en.isIntersecting) {
            (en.target as HTMLElement).setAttribute("data-in", "1");
            io.unobserve(en.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);
  return null;
}
