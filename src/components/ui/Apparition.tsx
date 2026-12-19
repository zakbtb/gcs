"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Fait apparaître un bloc quand il entre dans l'écran (une fois).
 * Les enfants portant `data-cascade` montent les uns après les autres (délais courts, non uniformes).
 * Respecte prefers-reduced-motion via le CSS global (.apparition).
 */
export function Apparition({ children, className = "", as: Tag = "div" }: { children: ReactNode; className?: string; as?: "div" | "section" | "ul" | "ol" | "li" }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) { el.dataset.visible = "1"; return; }
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { el.dataset.visible = "1"; io.disconnect(); }
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.08 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const T = Tag as any;
  return <T ref={ref} className={`apparition ${className}`}>{children}</T>;
}
