import type { ReactNode } from "react";
import { normalize } from "./normalize";

/**
 * Destaca trechos de `text` correspondentes a `query` (case/acento-insensitive),
 * preservando a capitalização original. Retorna ReactNode com <mark> nos matches.
 */
export function highlightMatch(text: string, query?: string): ReactNode {
  if (!query) return text;
  const q = normalize(query.trim());
  if (!q) return text;

  const normalized = normalize(text);
  if (q.length > normalized.length) return text;

  const parts: ReactNode[] = [];
  let cursor = 0;
  let searchFrom = 0;
  let key = 0;

  while (searchFrom < normalized.length) {
    const idx = normalized.indexOf(q, searchFrom);
    if (idx === -1) break;
    if (idx > cursor) {
      parts.push(<span key={`t-${key++}`}>{text.slice(cursor, idx)}</span>);
    }
    parts.push(
      <mark
        key={`m-${key++}`}
        className="bg-primary/20 text-foreground rounded-sm px-0.5"
      >
        {text.slice(idx, idx + q.length)}
      </mark>,
    );
    cursor = idx + q.length;
    searchFrom = cursor;
  }

  if (cursor === 0) return text;
  if (cursor < text.length) {
    parts.push(<span key={`t-${key++}`}>{text.slice(cursor)}</span>);
  }
  return parts;
}
