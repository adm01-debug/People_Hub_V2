import { forwardRef } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

type Illustration = "inbox" | "chart" | "target" | "book" | "users" | "sparkles";

interface EmptyStateProps extends React.HTMLAttributes<HTMLDivElement> {
  icon: LucideIcon;
  title: string;
  description?: string;
  cta?: string;
  link?: string;
  onAction?: () => void;
  illustration?: Illustration;
}

/**
 * Inline line-art SVG illustration. Uses currentColor and respects design tokens.
 * Sized at ~120px above the icon badge to give empty states more presence.
 */
function IllustrationSvg({ kind }: { kind: Illustration }) {
  const common = "h-28 w-28 text-primary/60";
  switch (kind) {
    case "inbox":
      return (
        <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="2" className={common} aria-hidden="true">
          <path d="M20 50 L30 25 H90 L100 50" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="20" y="50" width="80" height="40" rx="4" />
          <path d="M20 60 H45 L52 70 H68 L75 60 H100" strokeLinejoin="round" />
          <circle cx="60" cy="20" r="3" fill="currentColor" />
        </svg>
      );
    case "chart":
      return (
        <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="2" className={common} aria-hidden="true">
          <path d="M20 100 H100" strokeLinecap="round" />
          <path d="M20 100 V20" strokeLinecap="round" />
          <rect x="32" y="70" width="12" height="30" rx="2" />
          <rect x="54" y="50" width="12" height="50" rx="2" />
          <rect x="76" y="35" width="12" height="65" rx="2" />
          <path d="M28 55 L48 40 L68 48 L92 25" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "target":
      return (
        <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="2" className={common} aria-hidden="true">
          <circle cx="60" cy="60" r="38" />
          <circle cx="60" cy="60" r="24" />
          <circle cx="60" cy="60" r="10" />
          <path d="M60 60 L100 20" strokeLinecap="round" />
          <path d="M88 32 L100 20 L88 20" strokeLinejoin="round" />
        </svg>
      );
    case "book":
      return (
        <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="2" className={common} aria-hidden="true">
          <path d="M22 30 C40 28 50 32 60 38 C70 32 80 28 98 30 V90 C80 88 70 92 60 98 C50 92 40 88 22 90 Z" strokeLinejoin="round" />
          <path d="M60 38 V98" />
          <path d="M30 45 H50 M30 55 H48 M30 65 H50" strokeLinecap="round" />
          <path d="M70 45 H90 M72 55 H90 M70 65 H88" strokeLinecap="round" />
        </svg>
      );
    case "users":
      return (
        <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="2" className={common} aria-hidden="true">
          <circle cx="45" cy="45" r="14" />
          <path d="M22 92 C22 75 32 67 45 67 C58 67 68 75 68 92" strokeLinecap="round" />
          <circle cx="80" cy="50" r="11" />
          <path d="M68 92 C72 80 80 76 90 76 C100 76 104 84 104 92" strokeLinecap="round" />
        </svg>
      );
    case "sparkles":
      return (
        <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="2" className={common} aria-hidden="true">
          <path d="M60 22 L66 50 L94 56 L66 62 L60 90 L54 62 L26 56 L54 50 Z" strokeLinejoin="round" />
          <path d="M92 28 L94 38 L104 40 L94 42 L92 52 L90 42 L80 40 L90 38 Z" strokeLinejoin="round" />
          <path d="M28 78 L30 86 L38 88 L30 90 L28 98 L26 90 L18 88 L26 86 Z" strokeLinejoin="round" />
        </svg>
      );
  }
}

/**
 * Shared empty-state component used across all modules.
 * Provides consistent visuals: optional line-art illustration, muted icon badge,
 * title, description, optional CTA. forwardRef so it can be used as a child of
 * Radix `asChild` triggers.
 */
export const EmptyState = forwardRef<HTMLDivElement, EmptyStateProps>(
  ({ icon: Icon, title, description, cta, link, onAction, illustration, className, ...rest }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          "flex flex-col items-center justify-center text-center py-12 px-4 gap-3 animate-fade-in",
          className,
        )}
        role="status"
        aria-live="polite"
        {...rest}
      >
        {illustration && <IllustrationSvg kind={illustration} />}
        <div className="p-3 rounded-full bg-muted">
          <Icon className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <p className="font-medium text-foreground">{title}</p>
          {description && (
            <p className="text-sm text-muted-foreground max-w-sm">{description}</p>
          )}
        </div>
        {cta && link && (
          <Button variant="outline" size="sm" asChild className="mt-2">
            <Link to={link}>{cta}</Link>
          </Button>
        )}
        {cta && onAction && !link && (
          <Button variant="outline" size="sm" onClick={onAction} className="mt-2">
            {cta}
          </Button>
        )}
      </div>
    );
  },
);

EmptyState.displayName = "EmptyState";
