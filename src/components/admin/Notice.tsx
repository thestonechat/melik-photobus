/** A boxed message for empty states and storage errors. */
export function Notice({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-2xl border-2 border-dashed border-ink bg-paper p-6 text-center font-semibold text-ink-soft">
      {children}
    </p>
  );
}
