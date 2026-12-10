"use client";

import { useState } from "react";

import { CrudForm } from "@/components/dashboard/crud-form";
import type { ErrorMessages } from "@/components/forms/use-form-action";
import { Button } from "@/components/ui/button";
import { type Option, SelectField, TextField } from "@/components/ui/fields";
import type { ActionState } from "@/lib/api/errors";

type Labels = {
  email: string;
  emailHint: string;
  phone: string;
  phoneHint: string;
  locale: string;
  sent: string;
  link: string;
  linkHint: string;
  copy: string;
  copied: string;
  optional: string;
};

/**
 * Invites someone to the association. The personal link is shown once, so it can also be
 * passed on by text message to people who do not use e-mail.
 */
export function InvitationForm({
  action,
  locales,
  defaultLocale,
  labels,
  errors,
  errorTitle,
  submitLabel,
  pendingLabel,
}: {
  action: (state: ActionState, form: FormData) => Promise<ActionState>;
  locales: Option[];
  defaultLocale: string;
  labels: Labels;
  errors: ErrorMessages;
  errorTitle: string;
  submitLabel: string;
  pendingLabel: string;
}) {
  const [copied, setCopied] = useState<string | null>(null);
  return (
    <CrudForm
      action={action}
      labels={{ email: labels.email, phone: labels.phone }}
      errors={errors}
      errorTitle={errorTitle}
      submitLabel={submitLabel}
      pendingLabel={pendingLabel}
    >
      {(field, state) => (
        <>
          {state.status === "success" && state.message && (
            <div role="status" className="space-y-3 rounded-xl border-l-8 border-success bg-success-light p-5 text-lg">
              <p className="font-bold">{labels.sent}</p>
              <label htmlFor="invitation-link" className="block font-semibold">
                {labels.link}
              </label>
              <p id="invitation-link-hint">{labels.linkHint}</p>
              <input
                id="invitation-link"
                readOnly
                value={state.message}
                aria-describedby="invitation-link-hint"
                onFocus={(event) => event.currentTarget.select()}
                className="min-h-12 w-full rounded-lg border-2 border-text-dark bg-bg-main px-3 text-base"
              />
              <div className="flex flex-wrap items-center gap-4">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={async () => {
                    await navigator.clipboard.writeText(state.message ?? "");
                    setCopied(state.message ?? "");
                  }}
                >
                  {labels.copy}
                </Button>
                {copied === state.message && <span>{labels.copied}</span>}
              </div>
            </div>
          )}
          <div className="grid gap-6 sm:grid-cols-2">
            <TextField
              name="email"
              type="email"
              label={labels.email}
              hint={labels.emailHint}
              autoComplete="off"
              optionalLabel={labels.optional}
              error={field("email")}
            />
            <TextField
              name="phone"
              type="tel"
              label={labels.phone}
              hint={labels.phoneHint}
              autoComplete="off"
              optionalLabel={labels.optional}
              error={field("phone")}
            />
            <SelectField name="locale" label={labels.locale} options={locales} defaultValue={defaultLocale} />
          </div>
        </>
      )}
    </CrudForm>
  );
}
