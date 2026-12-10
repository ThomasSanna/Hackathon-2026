import type { Metadata } from "next";
import { Suspense } from "react";

import { InvitationForm } from "@/components/admin/invitation-form";
import { DashboardSection, DetailCard, EmptyState, StatusBadge } from "@/components/dashboard/shell";
import { ConfirmActionButton } from "@/components/forms/confirm-action-button";
import { api } from "@/lib/api/client";
import { expired } from "@/lib/document-expiry";
import { locales } from "@/lib/enums";
import { getDictionary, getLocale } from "@/lib/i18n/dictionaries";
import { fill, formatShortDate } from "@/lib/i18n/format";
import { expectData, requireUser } from "@/lib/session";

import { inviteMember, removeMember, revokeInvitation } from "./actions";

type Props = PageProps<"/[lang]/dashboard/organizations/[id]/members">;

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).members.title };
}

async function Members({ params }: Props) {
  const [{ id }, locale, dict] = await Promise.all([params, getLocale(), getDictionary()]);
  const t = dict.members;
  const { user, headers } = await requireUser(locale);
  const path = { organization_id: id };
  const [members, invitations] = await Promise.all([
    api.GET("/api/v1/organizations/{organization_id}/members", { headers, params: { path } }).then((r) => expectData(r, locale)),
    api.GET("/api/v1/organizations/{organization_id}/invitations", { headers, params: { path } }).then((r) => expectData(r, locale)),
  ]);
  const pending = invitations.filter((invitation) => !invitation.accepted_at);
  const actionProps = { pendingLabel: dict.common.sending, errors: dict.errors, errorTitle: dict.common.errorSummary };

  return (
    <>
      <DashboardSection id="members" title={t.title} intro={t.intro}>
        {members.length === 0 ? (
          <EmptyState message={t.empty} />
        ) : (
          <ul className="space-y-4">
            {members.map((member) => {
              const isMe = member.user_id === user.id;
              // The API lets an organizer leave; removing someone else is for platform admins.
              const canRemove = user.is_platform_admin || isMe;
              return (
                <li key={member.membership_id}>
                  <DetailCard
                    title={member.full_name}
                    badge={isMe ? <StatusBadge tone="primary">{t.you}</StatusBadge> : undefined}
                    actions={
                      canRemove ? (
                        <ConfirmActionButton
                          action={removeMember.bind(null, member.membership_id)}
                          label={isMe ? t.leave : t.remove}
                          accessibleLabel={isMe ? t.leave : fill(t.removeNamed, { name: member.full_name })}
                          question={isMe ? t.leaveQuestion : fill(t.removeQuestion, { name: member.full_name })}
                          confirmLabel={isMe ? t.confirmLeave : t.confirmRemove}
                          cancelLabel={dict.records.cancel}
                          {...actionProps}
                        />
                      ) : undefined
                    }
                  >
                    <ul className="flex flex-wrap gap-x-6 gap-y-1 text-lg">
                      <li>
                        <a href={`mailto:${member.email}`} className="underline">
                          {member.email}
                        </a>
                      </li>
                      {member.phone && (
                        <li>
                          <a href={`tel:${member.phone.replace(/[^+\d]/g, "")}`} className="underline">
                            {member.phone}
                          </a>
                        </li>
                      )}
                      <li>{fill(t.joinedOn, { date: formatShortDate(member.joined_at, locale) })}</li>
                    </ul>
                  </DetailCard>
                </li>
              );
            })}
          </ul>
        )}
      </DashboardSection>

      <DashboardSection id="invite" title={t.inviteTitle} intro={t.inviteIntro}>
        <InvitationForm
          action={inviteMember.bind(null, id)}
          locales={locales.map((value) => ({ value, label: dict.enums.locale[value] }))}
          defaultLocale={locale}
          labels={{
            email: t.email,
            emailHint: t.emailHint,
            phone: t.phone,
            phoneHint: t.phoneHint,
            locale: t.locale,
            sent: t.sent,
            link: t.link,
            linkHint: t.linkHint,
            copy: t.copy,
            copied: t.copied,
            optional: dict.common.optional,
          }}
          errors={dict.errors}
          errorTitle={dict.common.errorSummary}
          submitLabel={t.invite}
          pendingLabel={dict.common.sending}
        />
      </DashboardSection>

      <DashboardSection id="pending-invitations" title={t.pendingTitle}>
        {pending.length === 0 ? (
          <EmptyState message={t.noPending} />
        ) : (
          <ul className="space-y-4">
            {pending.map((invitation) => {
              const contact = invitation.email ?? invitation.phone ?? "";
              const isExpired = expired(invitation.expires_at);
              return (
                <li key={invitation.id}>
                  <DetailCard
                    title={contact}
                    badge={
                      isExpired ? (
                        <StatusBadge tone="danger">{t.expired}</StatusBadge>
                      ) : (
                        <StatusBadge tone="warning">
                          {fill(t.expiresOn, { date: formatShortDate(invitation.expires_at, locale) })}
                        </StatusBadge>
                      )
                    }
                    actions={
                      <ConfirmActionButton
                        action={revokeInvitation.bind(null, invitation.id)}
                        label={t.revoke}
                        accessibleLabel={fill(t.revokeNamed, { name: contact })}
                        question={fill(t.revokeQuestion, { name: contact })}
                        confirmLabel={t.confirmRevoke}
                        cancelLabel={dict.records.cancel}
                        {...actionProps}
                      />
                    }
                  >
                    <p className="text-base">{fill(t.invitedOn, { date: formatShortDate(invitation.created_at, locale) })}</p>
                  </DetailCard>
                </li>
              );
            })}
          </ul>
        )}
      </DashboardSection>
    </>
  );
}

export default async function MembersPage(props: Props) {
  const dict = await getDictionary();
  return (
    <Suspense fallback={<p className="text-lg">{dict.common.loading}</p>}>
      <Members {...props} />
    </Suspense>
  );
}
