import { createContext } from "react";

export type AnnouncePriority = "polite" | "assertive";
export type AnnounceFn = (message: string, priority?: AnnouncePriority) => void;
export type AnnounceErrorFn = (message: string, priority?: AnnouncePriority) => void;
export type AnnounceSuccessFn = (message: string, delayMs?: number) => void;

export const LiveAnnouncerContext = createContext<{
  announce: AnnounceFn;
  announceError: AnnounceErrorFn;
  announceSuccess: AnnounceSuccessFn;
} | null>(null);
