import { forwardRef } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

interface EmptyStateProps extends React.HTMLAttributes<HTMLDivElement> {
  icon: LucideIcon;
  title: string;
  description?: string;
  cta?: string;
  link?: string;
  onAction?: () => void;
}

/**
 * Shared empty-state component used across all modules.
 * Provides consistent visuals: muted icon badge, title, description, optional CTA.
 * forwardRef so it can be used as a child of Radix `asChild` triggers.
 */
export const EmptyState = forwardRef<HTMLDivElement, EmptyStateProps>(
  ({ icon: Icon, title, description, cta, link, onAction, className, ...rest }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          "flex flex-col items-center justify-center text-center py-12 px-4 gap-3",
          className,
        )}
        role="status"
        aria-live="polite"
        {...rest}
      >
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
