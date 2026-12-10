"use client";

import { type ErrorMessages, errorsOf, useFormAction } from "@/components/forms/use-form-action";
import { ErrorSummary } from "@/components/ui/error-summary";
import { TextField } from "@/components/ui/fields";
import { Notice } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";
import type { ActionState } from "@/lib/api/errors";
import type { Dictionary } from "@/lib/i18n/dictionaries";

/**
 * Author and licence of the cover photo, shown on it on the public page. A free photo found on
 * Wikimedia Commons may only be used with this credit.
 */
export function CoverCreditForm({
  credit,
  action,
  t,
  common,
  errors,
}: {
  credit: string | null;
  action: (state: ActionState, form: FormData) => Promise<ActionState>;
  t: Dictionary["dashboard"];
  common: Dictionary["common"];
  errors: ErrorMessages;
}) {
  const { state, pending, onSubmit } = useFormAction(action);
  const { summary, field } = errorsOf(state, errors, { cover_image_credit: t.coverCredit });
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {summary && <ErrorSummary title={common.errorSummary} {...summary} />}
      {state.status === "success" && <Notice tone="success">{t.coverCreditSaved}</Notice>}
      <TextField
        name="cover_image_credit"
        id="fair-cover-credit"
        label={t.coverCredit}
        hint={t.coverCreditHint}
        optionalLabel={common.optional}
        defaultValue={credit ?? ""}
        maxLength={200}
        error={field("cover_image_credit")}
      />
      <SubmitButton pending={pending} pendingLabel={common.sending} variant="secondary">
        {t.coverCreditSave}
      </SubmitButton>
    </form>
  );
}
