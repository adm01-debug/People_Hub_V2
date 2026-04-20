import { createContext } from "react";

export type AnnouncePriority = "polite" | "assertive";
export type AnnounceFn = (message: string, priority?: AnnouncePriority) => void;

export const LiveAnnouncerContext = createContext<{ announce: AnnounceFn } | null>(null);
