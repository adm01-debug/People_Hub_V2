import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Badge de contagem reutilizável para as abas e switches; renderiza um
 * skeleton enquanto `loading` é true (evita layout shift).
 */
export function CountBadge({ count, loading }: { count: number; loading: boolean }) {
  if (loading) {
    return (
      <Skeleton
        className="ml-1.5 h-5 w-6 rounded-full"
        aria-hidden="true"
        data-testid="unread-badge-skeleton"
      />
    );
  }
  if (count <= 0) return null;
  return (
    <Badge
      variant="secondary"
      className="ml-1.5 h-5 min-w-5 px-1.5 text-overline tabular-nums"
      aria-hidden="true"
    >
      {count}
    </Badge>
  );
}
