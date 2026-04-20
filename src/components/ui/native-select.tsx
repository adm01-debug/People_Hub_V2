import { forwardRef, SelectHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface NativeSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface NativeSelectProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "onChange"> {
  options: NativeSelectOption[];
  /** Placeholder shown as a disabled empty option when value="" */
  placeholder?: string;
  /** Simplified controlled-change handler. */
  onValueChange?: (value: string) => void;
  /** Forwarded to the underlying <select onChange>; receives the raw event. */
  onChange?: SelectHTMLAttributes<HTMLSelectElement>["onChange"];
  /** Optional leading icon rendered inside the trigger area. */
  leadingIcon?: React.ReactNode;
  /** Apply same look as shadcn SelectTrigger. */
  triggerClassName?: string;
}

/**
 * NativeSelect — drop-in replacement for Radix Select that uses the platform
 * <select> element. Avoids portal/reconciliation conflicts that caused
 * `removeChild` errors when Radix Select was rendered alongside Tabs/Cards.
 *
 * Visual parity with shadcn SelectTrigger is preserved via shared classes.
 */
export const NativeSelect = forwardRef<HTMLSelectElement, NativeSelectProps>(
  (
    {
      options,
      placeholder,
      value,
      onValueChange,
      onChange,
      className,
      triggerClassName,
      leadingIcon,
      disabled,
      "aria-label": ariaLabel,
      ...rest
    },
    ref,
  ) => {
    return (
      <div className={cn("relative w-full", className)}>
        {leadingIcon && (
          <span
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          >
            {leadingIcon}
          </span>
        )}
        <select
          ref={ref}
          value={value}
          disabled={disabled}
          aria-label={ariaLabel}
          onChange={(e) => {
            onChange?.(e);
            onValueChange?.(e.target.value);
          }}
          className={cn(
            "flex h-10 w-full appearance-none rounded-md border border-input bg-background px-3 py-2 pr-9 text-sm ring-offset-background",
            "focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
            "disabled:cursor-not-allowed disabled:opacity-50",
            leadingIcon && "pl-9",
            triggerClassName,
          )}
          {...rest}
        >
          {placeholder !== undefined && (
            <option value="" disabled={value !== ""}>
              {placeholder}
            </option>
          )}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground opacity-70"
          aria-hidden="true"
        />
      </div>
    );
  },
);
NativeSelect.displayName = "NativeSelect";
