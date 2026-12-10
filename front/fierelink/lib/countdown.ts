import { daysBetween } from "./fair-time";
import { fill } from "./i18n/format";

export type CountdownLabels = {
  /** "In {days} days". */
  countdownDays: string;
  countdownTomorrow: string;
  countdownToday: string;
  countdownLive: string;
};

/** "In 12 days", "Tomorrow", "Today", "Under way", or nothing once the fair is over. */
export function countdown(start: string, end: string, today: string, t: CountdownLabels): string | undefined {
  if (today > end) return undefined;
  if (today >= start) return today === start ? t.countdownToday : t.countdownLive;
  const days = daysBetween(today, start).length - 1;
  return days === 1 ? t.countdownTomorrow : fill(t.countdownDays, { days });
}
