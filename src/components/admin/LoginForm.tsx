"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { login } from "@/app/[locale]/admin/actions";
import { Button } from "@/components/ui/Button";

export function LoginForm() {
  const t = useTranslations("admin.login");
  const [state, action, pending] = useActionState(login, null);

  return (
    <form action={action} className="space-y-4">
      <label className="block">
        <span className="text-sm font-bold text-ink">{t("password")}</span>
        <input
          type="password"
          name="password"
          required
          autoFocus
          autoComplete="current-password"
          aria-invalid={state?.error ? true : undefined}
          className="mt-1.5 w-full rounded-xl border-2 border-ink bg-white px-4 py-3 text-ink focus:border-primary-strong focus:bg-primary-faint focus:outline-none"
        />
      </label>
      {state?.error && (
        <p role="alert" className="text-sm font-bold text-ink">
          {t("invalid")}
        </p>
      )}
      <Button type="submit" disabled={pending} className="w-full disabled:opacity-60">
        {t("submit")}
      </Button>
    </form>
  );
}
