import { Bell, Calendar, ClipboardCheck, GraduationCap, MessageSquare, Target } from "lucide-react";
import type { AppNotification } from "@/hooks/useNotifications";
import type { Category } from "./types";

export const iconForType = (type: string) => {
  if (type.startsWith("feedback")) return MessageSquare;
  if (type.startsWith("oneonone") || type.includes("1:1") || type.startsWith("one_on_one"))
    return Calendar;
  if (type.startsWith("evaluation")) return ClipboardCheck;
  if (type.startsWith("training")) return GraduationCap;
  if (type.startsWith("objective")) return Target;
  return Bell;
};

export const categoryOf = (type: string): Category => {
  if (type.startsWith("feedback")) return "feedback";
  if (type.startsWith("oneonone") || type.startsWith("one_on_one") || type.includes("1:1"))
    return "oneonone";
  if (type.startsWith("evaluation")) return "evaluation";
  return "other";
};

export const matchesQuery = (n: AppNotification, q: string) => {
  if (!q) return true;
  return `${n.title} ${n.message ?? ""}`.toLowerCase().includes(q);
};
