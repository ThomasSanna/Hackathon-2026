import type { Schemas } from "./api/types";
import { toLocalInput } from "./fair-time";

type MyShift = Schemas["MyShiftRead"];

/** A shift counts as given once it is marked done, or accepted and over. */
function isGiven(shift: MyShift, now: number): boolean {
  return shift.status === "done" || (shift.status === "accepted" && Date.parse(shift.ends_at) < now);
}

function hoursOf(shift: MyShift): number {
  if (shift.hours_done !== null) return Number(shift.hours_done);
  return (Date.parse(shift.ends_at) - Date.parse(shift.starts_at)) / 3_600_000;
}

/** Shifts done before the "Pillar" badge. */
export const PILLAR_SHIFTS = 5;
/** Shifts starting before this hour (fair time) earn the "Early bird" badge. */
export const EARLY_HOUR = 9;

/**
 * What a volunteer has given, worked out from their whole shift history: the hours, and the
 * facts behind each badge. Nothing is stored: the badges follow the real shifts.
 */
export function volunteerStats(history: MyShift[], now: number) {
  const given = history.filter((shift) => isGiven(shift, now));
  const committed = history.filter((shift) => shift.status !== "declined" && shift.status !== "no_show");
  const hours = given.reduce((sum, shift) => sum + hoursOf(shift), 0);
  return {
    /** Rounded to the half hour. */
    hours: Math.round(hours * 2) / 2,
    given: given.length,
    fairs: new Set(given.map((shift) => shift.fair_id)).size,
    early: committed.some((shift) => Number(toLocalInput(shift.starts_at).slice(11, 13)) < EARLY_HOUR),
  };
}

/** The next shift still to come that the volunteer has not turned down. */
export function nextShift(shifts: MyShift[], now: number): MyShift | undefined {
  return shifts
    .filter((shift) => Date.parse(shift.ends_at) >= now && (shift.status === "accepted" || shift.status === "proposed"))
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))[0];
}
