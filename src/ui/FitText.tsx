import { useLayoutEffect, useRef, type ReactNode } from "react";

/** One line of text that gets smaller when it is a little too wide. Below `min` it wraps instead, so it stays readable.
 *  Sizes are in pixels. */
export function FitText({
  as: Tag = "p",
  text,
  max,
  min,
  className = "",
  children,
}: {
  as?: "h1" | "p" | "span";
  text: string;
  max: number;
  min: number;
  className?: string;
  /** The same text with parts of it styled. */
  children?: ReactNode;
}) {
  const ref = useRef<HTMLParagraphElement & HTMLHeadingElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      el.style.whiteSpace = "nowrap";
      el.style.fontSize = `${max}px`;
      // Unlike getBoundingClientRect, these ignore the bubble's pop-in scaling.
      if (el.scrollWidth <= el.clientWidth) return;
      const size =
        Math.floor((max * el.clientWidth * 10) / el.scrollWidth) / 10;
      el.style.fontSize = `${Math.max(min, size)}px`;
      if (el.scrollWidth > el.clientWidth) el.style.whiteSpace = "normal";
    };
    fit();
    const resized = new ResizeObserver(fit);
    resized.observe(el);
    // The app's font can arrive after the first drawing, and has other widths.
    document.fonts.addEventListener("loadingdone", fit);
    return () => {
      resized.disconnect();
      document.fonts.removeEventListener("loadingdone", fit);
    };
  }, [text, max, min]);

  return (
    <Tag ref={ref} className={className}>
      {children ?? text}
    </Tag>
  );
}
