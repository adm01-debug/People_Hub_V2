import type { RecentItem } from "@/hooks/useRecentSearches";

export type PinnableItem = Omit<RecentItem, "ts">;
