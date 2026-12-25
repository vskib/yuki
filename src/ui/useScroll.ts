import { useEffect, useRef, useState } from "react";

/** How far down the page is. An iPhone goes past both ends and springs back, which is not scrolling. */
const height = () => {
  const end = document.documentElement.scrollHeight - window.innerHeight;
  return Math.max(0, Math.min(window.scrollY, end));
};

/** Whether the page has moved from its top. */
export function useScrolled(): boolean {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const check = () => setScrolled(height() > 8);
    check();
    window.addEventListener("scroll", check, { passive: true });
    return () => window.removeEventListener("scroll", check);
  }, []);
  return scrolled;
}

/** True while reading down the page, false after scrolling back up a little or reaching the top.
 *  `page` is what is open: a new one starts out false, even when it opens part of the way down. */
export function useReadingDown(page: string): [boolean, () => void] {
  const [down, setDown] = useState(false);
  const quietUntil = useRef(0);
  const last = useRef(0);
  const show = () => {
    last.current = height();
    setDown(false);
  };
  useEffect(() => {
    show();
    quietUntil.current = performance.now() + 500;
  }, [page]);
  useEffect(() => {
    const check = () => {
      const now = height();
      if (now < 40) setDown(false);
      else if (performance.now() >= quietUntil.current) {
        // Small wobbles of a finger change nothing.
        if (Math.abs(now - last.current) < 10) return;
        setDown(now > last.current);
      }
      last.current = now;
    };
    window.addEventListener("scroll", check, { passive: true });
    return () => window.removeEventListener("scroll", check);
  }, []);
  return [down, show];
}
