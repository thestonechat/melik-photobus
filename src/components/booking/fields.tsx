import type { ComponentProps, ReactNode } from "react";
import { Check, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { MAX_FIELD_LENGTH } from "@/lib/bookingModel";

export const inputStyles =
  "w-full rounded-xl border-2 border-ink bg-white px-4 py-3 text-ink placeholder:text-ink-faint transition-colors focus:border-primary-strong focus:bg-primary-faint focus:outline-none";

export function FieldError({ id, children }: { id?: string; children?: string }) {
  if (!children) return null;
  return (
    <p id={id} className="mt-1 text-xs font-bold text-ink">
      {children}
    </p>
  );
}

interface TextFieldProps extends Omit<ComponentProps<"input">, "id" | "value" | "onChange"> {
  id: string;
  label: ReactNode;
  icon: LucideIcon;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

export function TextField({ id, label, icon: Icon, value, onChange, error, ...inputProps }: TextFieldProps) {
  const errorId = `${id}-error`;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 flex items-center gap-1.5 text-sm font-bold text-ink">
        <Icon className="h-4 w-4 text-primary-strong" />
        {label}
      </label>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={inputStyles}
        maxLength={MAX_FIELD_LENGTH}
        {...inputProps}
      />
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  );
}

interface CheckOptionProps {
  label: string;
  checked: boolean;
  onChange: () => void;
  /** "card": a full-width tile with a visible box. "chip": a compact pill. */
  variant?: "card" | "chip";
  className?: string;
}

/** A real checkbox (keyboard and screen readers work natively) drawn in the site's ink-and-yellow style. */
export function CheckOption({ label, checked, onChange, variant = "card", className }: CheckOptionProps) {
  const card = variant === "card";
  return (
    <label
      className={cn(
        "relative flex cursor-pointer select-none items-center border-2 border-ink text-sm font-bold text-ink transition-all has-focus-visible:ring-2 has-focus-visible:ring-ink has-focus-visible:ring-offset-2",
        card ? "gap-2.5 rounded-xl px-3 py-2.5" : "gap-1.5 rounded-full px-3.5 py-1.5",
        card && checked && "shadow-[3px_3px_0_0_var(--color-ink)]",
        checked && !card ? "bg-primary" : "bg-white hover:bg-primary-faint",
        className,
      )}
    >
      <input type="checkbox" checked={checked} onChange={onChange} className="sr-only" />
      {card ? (
        <span
          aria-hidden="true"
          className={cn(
            "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 border-ink transition-colors",
            checked ? "bg-primary" : "bg-white",
          )}
        >
          {checked && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
        </span>
      ) : (
        checked && <Check aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={3} />
      )}
      {label}
    </label>
  );
}
