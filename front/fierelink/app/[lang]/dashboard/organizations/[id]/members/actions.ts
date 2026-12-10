"use server";

import { refresh } from "next/cache";

import { api } from "@/lib/api/client";
import { type ActionState, errorState, toErrorState } from "@/lib/api/errors";
import { locales } from "@/lib/enums";
import { choice, text } from "@/lib/form-data";
import { organizerCall } from "@/lib/organizer-action";
import { authHeaders } from "@/lib/session";

/** Sends the invitation by e-mail if one is given; the link also comes back, to pass on by SMS. */
export async function inviteMember(organizationId: string, _: ActionState, form: FormData): Promise<ActionState> {
  const email = text(form, "email")?.toLowerCase();
  const phone = text(form, "phone");
  if (!email && !phone) return errorState("invalid", { email: "contact_required" });
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return errorState("invalid", { email: "value_error" });
  const headers = await authHeaders();
  if (!headers) return errorState("not_authenticated");
  const { data, error, response } = await api.POST("/api/v1/organizations/{organization_id}/invitations", {
    headers,
    params: { path: { organization_id: organizationId } },
    body: { email: email ?? null, phone: phone ?? null, locale: choice(form, "locale", locales) ?? "fr" },
  });
  if (!response.ok || !data) return toErrorState(response.status, error);
  refresh();
  return { status: "success", message: data.link };
}

export async function revokeInvitation(id: string): Promise<ActionState> {
  return organizerCall((headers) =>
    api.DELETE("/api/v1/invitations/{invitation_id}", { headers, params: { path: { invitation_id: id } } }),
  );
}

export async function removeMember(membershipId: string): Promise<ActionState> {
  return organizerCall((headers) =>
    api.DELETE("/api/v1/memberships/{membership_id}", {
      headers,
      params: { path: { membership_id: membershipId } },
    }),
  );
}
