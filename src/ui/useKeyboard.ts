import { useEffect, useState } from "react";

/** The part of the screen left in view above the on-screen keyboard. */
export interface VisibleArea {
  top: number;
  height: number;
}

// Browser bars also come and go, but no keyboard is this short.
const BARS = 100;

function measure(): VisibleArea | null {
  const view = window.visualViewport;
  // Zooming in also shrinks the view, and that is not a keyboard.
  if (!view || view.scale > 1.01) return null;
  const covered =
    Math.max(window.innerHeight, document.documentElement.clientHeight) -
    view.height;
  return covered > BARS
    ? { top: Math.round(view.offsetTop), height: Math.floor(view.height) }
    : null;
}

/** What is left of the screen while a keyboard covers the page, or null when none does.
 *  Phones do not shrink the page for the keyboard. They may also slide the view down it to reach the box being
 *  typed in, which puts the top of the page out of sight, so both the height and the slide matter. */
export function useKeyboard(on = true): VisibleArea | null {
  const [area, setArea] = useState<VisibleArea | null>(null);
  useEffect(() => {
    const view = window.visualViewport;
    if (!on || !view) return;
    const check = () => {
      const next = measure();
      setArea((now) =>
        now?.top === next?.top && now?.height === next?.height ? now : next,
      );
    };
    check();
    view.addEventListener("resize", check);
    view.addEventListener("scroll", check);
    return () => {
      view.removeEventListener("resize", check);
      view.removeEventListener("scroll", check);
      setArea(null);
    };
  }, [on]);
  return area;
}
