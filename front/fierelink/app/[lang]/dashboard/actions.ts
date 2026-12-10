"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";

import { api } from "@/lib/api/client";
import { type ActionState, errorState, success, toErrorState } from "@/lib/api/errors";
import { registrationStatuses } from "@/lib/enums";
import { choice, text } from "@/lib/form-data";
import { defaultLocale, isLocale } from "@/lib/i18n/config";
import { authHeaders, endSession } from "@/lib/session";

export async function logout(locale: string): Promise<void> {
  await endSession();
  redirect(`/${isLocale(locale) ? locale : defaultLocale}/login`);
}

/** Status and internal notes of an exhibitor's registration. */
export async function updateFollowUp(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  const headers = await authHeaders();
  if (!headers) return errorState("not_authenticated");
  const status = choice(form, "status", registrationStatuses);
  if (!status) return errorState("invalid", { status: "missing" });
  const { error, response } = await api.PATCH("/api/v1/registrations/{item_id}", {
    headers,
    params: { path: { item_id: id } },
    body: { status, notes: text(form, "notes") ?? null },
  });
  if (!response.ok) return toErrorState(response.status, error);
  refresh();
  return success;
}
