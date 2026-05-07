import type { RecentItem } from "@/hooks/useRecentSearches";
import type { SearchIndex } from "@/hooks/useGlobalSearchIndex";
import type { PinnableItem } from "./types";

/**
 * Normalize a `cmdk` value string for map lookup.
 *
 * `cmdk` itself lowercases and collapses whitespace when matching the
 * currently selected item via `data-value`. We replicate that here so the
 * Cmd+D shortcut can resolve the selected item back to its `PinnableItem`.
 */
export function normalizeValue(s: string): string {
  return s.toLowerCase().replace(/\s+/g, " ").trim();
}

/**
 * Build the `value` string used by each `CommandItem` in the search dialog.
 *
 * Keep these in sync with the literal templates rendered by
 * `ResultsSection.tsx` and `SortablePinnedRow.tsx` — the unit test below
 * pins that contract.
 */
export const commandValues = {
  pinned: (label: string, sublabel?: string | null) =>
    `fixado ${label} ${sublabel ?? ""}`,
  recent: (label: string, sublabel?: string | null) =>
    `recente ${label} ${sublabel ?? ""}`,
  profile: (fullName: string, jobTitle?: string | null, department?: string | null) =>
    `colaborador ${fullName} ${jobTitle ?? ""} ${department ?? ""}`,
  objective: (title: string, period: string, scope: string) =>
    `objetivo ${title} ${period} ${scope}`,
  feedback: (
    message: string,
    fromName: string | null | undefined,
    toName: string | null | undefined,
    type: string,
  ) => `feedback ${message} ${fromName ?? ""} ${toName ?? ""} ${type}`,
  training: (title: string, type: string) => `treinamento ${title} ${type}`,
} as const;

/**
 * Build a map from normalized `cmdk` value strings to `PinnableItem` objects.
 *
 * The Cmd+D / Alt+P shortcuts read `data-value` from the currently selected
 * `[cmdk-item]` and look it up here to toggle pin/unpin.
 */
export function buildPinnableMap(
  pinnedItems: RecentItem[],
  recentItems: RecentItem[],
  data: SearchIndex | null,
): Map<string, PinnableItem> {
  const map = new Map<string, PinnableItem>();
  const add = (value: string, item: PinnableItem) => {
    map.set(normalizeValue(value), item);
  };

  pinnedItems.forEach((it) =>
    add(commandValues.pinned(it.label, it.sublabel), {
      id: it.id,
      kind: it.kind,
      label: it.label,
      sublabel: it.sublabel,
      path: it.path,
    }),
  );
  recentItems.forEach((it) =>
    add(commandValues.recent(it.label, it.sublabel), {
      id: it.id,
      kind: it.kind,
      label: it.label,
      sublabel: it.sublabel,
      path: it.path,
    }),
  );

  if (data) {
    data.profiles.forEach((p) =>
      add(commandValues.profile(p.full_name, p.job_title, p.department), {
        id: p.id,
        kind: "profile",
        label: p.full_name,
        sublabel: p.job_title ?? undefined,
        path: `/feedback?to=${p.id}`,
      }),
    );
    data.objectives.forEach((o) =>
      add(commandValues.objective(o.title, o.period, o.scope), {
        id: o.id,
        kind: "objective",
        label: o.title,
        sublabel: `${o.period} · ${o.scope}`,
        path: `/metas?highlight=${o.id}`,
      }),
    );
    data.feedbacks.forEach((f) =>
      add(commandValues.feedback(f.message, f.from_name, f.to_name, f.type), {
        id: f.id,
        kind: "feedback",
        label: f.message,
        sublabel: `${f.from_name ?? "?"} → ${f.to_name ?? "?"} · ${f.type}`,
        path: `/feedback?id=${f.id}`,
      }),
    );
    data.trainings.forEach((t) =>
      add(commandValues.training(t.title, t.type), {
        id: t.id,
        kind: "training",
        label: t.title,
        sublabel: `${t.type}${t.duration_minutes ? ` · ${t.duration_minutes}min` : ""}`,
        path: `/treinamentos?id=${t.id}`,
      }),
    );
  }

  return map;
}
