import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  value: number;
  onChange?: (v: number) => void;
  size?: number;
  readOnly?: boolean;
  className?: string;
}

export function StarRating({ value, onChange, size = 20, readOnly, className }: Props) {
  return (
    <div className={cn("flex items-center gap-1", className)} role="radiogroup" aria-label="Avaliação">
      {[1, 2, 3, 4, 5].map((n) => {
        const active = n <= value;
        return (
          <button
            key={n}
            type="button"
            disabled={readOnly}
            onClick={() => onChange?.(n)}
            className={cn(
              "transition-transform",
              !readOnly && "hover:scale-110 cursor-pointer",
              readOnly && "cursor-default"
            )}
            aria-checked={active}
            role="radio"
            aria-label={`${n} de 5`}
          >
            <Star
              style={{ width: size, height: size }}
              className={cn(
                "transition-colors",
                active ? "fill-warning text-warning" : "text-muted-foreground/40"
              )}
            />
          </button>
        );
      })}
    </div>
  );
}
