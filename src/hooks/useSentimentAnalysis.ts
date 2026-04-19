import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { Sentiment } from "@/components/clima/SentimentBadge";

interface CommentInput {
  id: string;
  text: string;
}

// Process-level cache keyed by a stable hash of the comment text.
// Survives tab/page navigation within the SPA session.
const textCache = new Map<string, "positive" | "neutral" | "negative">();

function hashText(text: string): string {
  // Lightweight FNV-1a 32-bit hash — collisions acceptable for cache key.
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
  }
  return h.toString(16);
}

export function useSentimentAnalysis(comments: CommentInput[]) {
  const [sentiments, setSentiments] = useState<Record<string, Sentiment>>({});
  const inflightHashes = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (comments.length === 0) return;

    // Seed from cache and pick out items that need fetching
    const seed: Record<string, Sentiment> = {};
    const toFetch: { id: string; text: string; hash: string }[] = [];

    for (const c of comments) {
      const text = (c.text ?? "").trim();
      if (!text) continue;
      const hash = hashText(text);
      const cached = textCache.get(hash);
      if (cached) {
        seed[c.id] = cached;
      } else if (!inflightHashes.current.has(hash)) {
        toFetch.push({ id: c.id, text, hash });
      } else {
        seed[c.id] = "loading";
      }
    }

    setSentiments((prev) => ({ ...prev, ...seed }));

    if (toFetch.length === 0) return;

    // Mark loading
    setSentiments((prev) => {
      const next = { ...prev };
      toFetch.forEach((c) => {
        next[c.id] = "loading";
      });
      return next;
    });
    toFetch.forEach((c) => inflightHashes.current.add(c.hash));

    let cancelled = false;
    (async () => {
      try {
        const { data, error } = await supabase.functions.invoke("analyze-sentiment", {
          body: { comments: toFetch.map((c) => ({ id: c.id, text: c.text })) },
        });

        if (cancelled) return;

        if (error) {
          // supabase-js wraps non-2xx as FunctionsHttpError; surface friendly messages
          const status = (error as any).context?.status;
          if (status === 429) {
            toast.error("Limite de requisições de IA atingido. Tente novamente em instantes.");
          } else if (status === 402) {
            toast.error("Créditos de IA esgotados. Adicione créditos no workspace Lovable.");
          } else {
            toast.error("Falha ao analisar sentimento dos comentários.");
          }
          setSentiments((prev) => {
            const next = { ...prev };
            toFetch.forEach((c) => {
              next[c.id] = "error";
            });
            return next;
          });
          return;
        }

        const results = (data?.results ?? []) as { id: string; sentiment: "positive" | "neutral" | "negative" }[];
        const byId = new Map(results.map((r) => [r.id, r.sentiment]));

        setSentiments((prev) => {
          const next = { ...prev };
          for (const c of toFetch) {
            const s = byId.get(c.id);
            if (s) {
              textCache.set(c.hash, s);
              next[c.id] = s;
            } else {
              next[c.id] = "error";
            }
          }
          return next;
        });
      } catch (e) {
        if (cancelled) return;
        console.error("sentiment analysis error", e);
        toast.error("Falha ao analisar sentimento dos comentários.");
        setSentiments((prev) => {
          const next = { ...prev };
          toFetch.forEach((c) => {
            next[c.id] = "error";
          });
          return next;
        });
      } finally {
        toFetch.forEach((c) => inflightHashes.current.delete(c.hash));
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comments.map((c) => c.id).join("|")]);

  return sentiments;
}
