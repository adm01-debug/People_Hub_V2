import { User, Target, MessageSquare, GraduationCap, Zap } from "lucide-react";
import type { RecentKind } from "@/hooks/useRecentSearches";

export function recentIconFor(kind: RecentKind) {
  switch (kind) {
    case "profile":
      return User;
    case "objective":
      return Target;
    case "feedback":
      return MessageSquare;
    case "training":
      return GraduationCap;
    case "command":
      return Zap;
  }
}
