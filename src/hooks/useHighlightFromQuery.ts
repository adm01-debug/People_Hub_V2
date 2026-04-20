import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";

/**
 * Highlights an element with id `hl-{id}` when one of the given query params is present.
 * Smoothly scrolls into view, applies `.ring-highlight` for ~2.5s, then clears the param.
 */
export function useHighlightFromQuery(paramNames: string[] = ["highlight", "id"]) {
  const [searchParams, setSearchParams] = useSearchParams();

  let foundParam: string | null = null;
  let foundValue: string | null = null;
  for (const p of paramNames) {
    const v = searchParams.get(p);
    if (v) {
      foundParam = p;
      foundValue = v;
      break;
    }
  }

  useEffect(() => {
    if (!foundValue) return;
    const id = foundValue;

    let timeoutId: number | undefined;
    let removed = false;

    const tryHighlight = (attempt = 0) => {
      const el = document.getElementById(`hl-${id}`);
      if (!el) {
        if (attempt < 10) {
          timeoutId = window.setTimeout(() => tryHighlight(attempt + 1), 150);
        }
        return;
      }
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.classList.add("ring-highlight");
      timeoutId = window.setTimeout(() => {
        el.classList.remove("ring-highlight");
        removed = true;
      }, 2600);
    };

    const raf = window.requestAnimationFrame(() => tryHighlight(0));

    // Clear the param so it doesn't re-trigger
    if (foundParam) {
      const next = new URLSearchParams(searchParams);
      next.delete(foundParam);
      setSearchParams(next, { replace: true });
    }

    return () => {
      window.cancelAnimationFrame(raf);
      if (timeoutId) window.clearTimeout(timeoutId);
      if (!removed) {
        const el = document.getElementById(`hl-${id}`);
        el?.classList.remove("ring-highlight");
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [foundValue]);
}
