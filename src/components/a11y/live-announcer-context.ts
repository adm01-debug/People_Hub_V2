import { createContext } from "react";

export type AnnouncePriority = "polite" | "assertive";
export type AnnounceFn = (message: string, priority?: AnnouncePriority) => void;
export type AnnounceErrorFn = (message: string, priority?: AnnouncePriority) => void;

export const LiveAnnouncerContext = createContext<{
  announce: AnnounceFn;
  announceError: AnnounceErrorFn;
} | null>(null);
