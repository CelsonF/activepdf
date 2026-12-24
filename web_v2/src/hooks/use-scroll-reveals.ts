import { useEffect } from "react";

/** Sections rise into place as they are scrolled to; each group cascades on its own. */
export function useScrollReveals() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let cancelled = false;
    let cleanup: (() => void) | undefined;
    (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);

      const ctx = gsap.context(() => {
        const reveal = (targets: Element | Element[], trigger: Element, stagger = 0) =>
          gsap.from(targets, {
            y: 28,
            opacity: 0,
            duration: 0.7,
            stagger,
            ease: "power3.out",
            // Leave no inline transform behind, so hover effects keep working.
            clearProps: "transform,opacity",
            scrollTrigger: { trigger, start: "top 85%", once: true },
          });
        const below = (el: Element) => el.getBoundingClientRect().top > window.innerHeight * 0.85;
        gsap.utils
          .toArray<HTMLElement>("[data-reveal]")
          .filter(below)
          .forEach((el) => reveal(el, el));
        gsap.utils
          .toArray<HTMLElement>("[data-stagger]")
          .filter(below)
          .forEach((group) => reveal(Array.from(group.children), group, 0.09));
      });
      cleanup = () => ctx.revert();
    })();
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);
}
