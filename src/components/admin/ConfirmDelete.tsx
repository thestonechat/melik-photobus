"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Trash2 } from "lucide-react";

/** A delete button that asks for an inline confirmation before running `action`. */
export function ConfirmDelete({
  action,
  prompt,
  label,
}: {
  action: () => Promise<boolean>;
  prompt: string;
  label: string;
}) {
  const t = useTranslations("admin.confirm");
  const [confirming, setConfirming] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  const confirm = () =>
    startTransition(async () => {
      const deleted = await action();
      setFailed(!deleted);
      if (!deleted) setConfirming(false);
    });

  if (!confirming) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="flex items-center gap-1.5 rounded-full border-2 border-ink bg-paper px-3 py-1.5 text-sm font-bold text-ink hover:bg-ink hover:text-paper"
        >
          <Trash2 className="h-4 w-4" />
          {label}
        </button>
        {failed && (
          <span role="alert" className="text-sm font-bold text-ink">
            {t("failed")}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border-2 border-ink bg-primary-soft p-2">
      <span className="px-1 text-sm font-bold text-ink">{prompt}</span>
      <button
        type="button"
        onClick={confirm}
        disabled={pending}
        className="rounded-full border-2 border-ink bg-ink px-3 py-1.5 text-sm font-bold text-paper hover:bg-ink-soft disabled:opacity-60"
      >
        {t("yes")}
      </button>
      <button
        type="button"
        onClick={() => setConfirming(false)}
        disabled={pending}
        className="rounded-full border-2 border-ink bg-paper px-3 py-1.5 text-sm font-bold text-ink hover:bg-primary-soft disabled:opacity-60"
      >
        {t("cancel")}
      </button>
    </div>
  );
}
