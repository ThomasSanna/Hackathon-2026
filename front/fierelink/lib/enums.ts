import type { Schemas } from "./api/types";

// Choices offered in forms, in display order; the API schema keeps them in sync.
export const activityCategories = [
  "food",
  "wood_craft",
  "misc_craft",
  "cosmetics",
  "forestry",
  "institution",
  "other",
] as const satisfies readonly Schemas["ActivityCategory"][];

export const legalIdTypes = [
  "siret",
  "partita_iva",
  "codice_fiscale",
  "other",
] as const satisfies readonly Schemas["LegalIdType"][];

export const sponsorshipTypes = [
  "booklet_ad",
  "donation",
  "raffle_prize",
  "in_kind",
] as const satisfies readonly Schemas["SponsorshipType"][];

export const registrationStatuses = [
  "draft",
  "submitted",
  "incomplete",
  "to_call_back",
  "complete",
  "confirmed",
  "rejected",
  "cancelled",
] as const satisfies readonly Schemas["RegistrationStatus"][];

export const countries = ["FR", "IT"] as const;

export const fairStatuses = [
  "draft",
  "registrations_open",
  "registrations_closed",
  "live",
  "archived",
] as const satisfies readonly Schemas["FairStatus"][];

export const zoneTypes = [
  "stands",
  "kitchen",
  "bar",
  "stage",
  "kids",
  "parking",
  "first_aid",
  "toilets",
  "reception",
  "security",
] as const satisfies readonly Schemas["ZoneType"][];

export const standStatuses = [
  "unassigned",
  "suggested",
  "assigned",
] as const satisfies readonly Schemas["StandStatus"][];

export const shiftAssignmentStatuses = [
  "proposed",
  "accepted",
  "declined",
  "done",
  "no_show",
] as const satisfies readonly Schemas["ShiftAssignmentStatus"][];

export const memberRoles = ["volunteer", "organizer"] as const satisfies readonly Schemas["MemberRole"][];

export const taskStatuses = ["todo", "doing", "done"] as const satisfies readonly Schemas["TaskStatus"][];

export const surveyChannels = [
  "link",
  "qr_code",
  "volunteer_tablet",
] as const satisfies readonly Schemas["SurveyChannel"][];

export const supplyCategories = [
  "drinks",
  "food",
  "tent_rental",
  "toilet_rental",
  "kids_entertainment",
  "security",
  "sound_light",
  "other",
] as const satisfies readonly Schemas["SupplyCategory"][];

export const orderStatuses = [
  "to_order",
  "ordered",
  "confirmed",
  "delivered",
  "returned",
  "cancelled",
] as const satisfies readonly Schemas["OrderStatus"][];

export const orderDocumentTypes = [
  "quote",
  "invoice",
  "delivery_note",
] as const satisfies readonly Schemas["OrderDocumentType"][];

export const funderTypes = ["public", "private", "eu"] as const satisfies readonly Schemas["FunderType"][];

export const grantApplicationStatuses = [
  "to_prepare",
  "in_progress",
  "submitted",
  "granted",
  "partially_granted",
  "rejected",
  "report_due",
  "closed",
] as const satisfies readonly Schemas["GrantApplicationStatus"][];

export const documentScopes = [
  "exhibitor",
  "organization",
  "grant",
] as const satisfies readonly Schemas["DocumentScope"][];

export const paymentMethods = [
  "cheque",
  "transfer",
  "cash",
  "klarna",
] as const satisfies readonly Schemas["PaymentMethod"][];

export const paymentStatuses = [
  "pending",
  "paid",
  "failed",
  "refunded",
] as const satisfies readonly Schemas["PaymentStatus"][];

export const payableTypes = [
  "registration",
  "sponsorship",
  "booking",
  "grant",
] as const satisfies readonly Schemas["PayableType"][];

export const locales = ["fr", "it", "co"] as const satisfies readonly Schemas["Locale"][];

export const assistantTasks = [
  "announcement",
  "volunteer_call",
  "social_post",
  "grant_summary",
  "free",
] as const satisfies readonly Schemas["AssistantTask"][];
