import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function StatCard({
  Icon,
  label,
  value,
  highlight = false,
}: {
  Icon: LucideIcon;
  label: string;
  value: number;
  highlight?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border-2 border-ink p-4 shadow-[3px_3px_0_0_var(--color-ink)]",
        highlight ? "bg-primary" : "bg-paper",
      )}
    >
      <Icon className="h-5 w-5 text-ink" aria-hidden="true" />
      <p className="mt-3 font-display text-3xl font-bold text-ink">{value}</p>
      <p className="text-sm font-semibold text-ink-soft">{label}</p>
    </div>
  );
}
