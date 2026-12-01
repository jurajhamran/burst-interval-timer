import { useEffect } from "react";

/**
 * iOS standalone web apps keep their layout at the large viewport height when
 * the on-screen keyboard opens. The browser pans the visual viewport instead,
 * which leaves the app shell (and its bottom navigation) offset after the
 * keyboard closes. Track the visual viewport so the shell always fits the
 * visible area, and snap the visual viewport back once the keyboard is gone.
 */
export function useVisualViewportHeight(): void {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;

    const root = document.documentElement;
    let frame = 0;

    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const layoutHeight = root.clientHeight;
        const visibleBottom = Math.min(
          viewport.offsetTop + viewport.height,
          layoutHeight,
        );

        if (visibleBottom > 0) {
          root.style.setProperty("--app-height", `${Math.round(visibleBottom)}px`);
        }

        // iOS can keep the visual viewport panned up after the keyboard is
        // dismissed. Once the keyboard is closed, reset it to the top.
        if (viewport.height >= layoutHeight - 1 && viewport.offsetTop > 0) {
          const active = document.activeElement;
          if (active instanceof HTMLElement) active.blur();
          window.scrollTo(0, 0);
        }
      });
    };

    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    window.addEventListener("orientationchange", update);

    return () => {
      cancelAnimationFrame(frame);
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
      window.removeEventListener("orientationchange", update);
      root.style.removeProperty("--app-height");
    };
  }, []);
}
