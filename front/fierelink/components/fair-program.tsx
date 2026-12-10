import type { Schemas } from "@/lib/api/types";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { fill, formatDate, formatTime, localized } from "@/lib/i18n/format";

type Event = Schemas["PublicProgramEvent"];

/** Events grouped by day, in the order they happen. */
export function FairProgram({ events, locale, dict }: { events: Event[]; locale: Locale; dict: Dictionary }) {
  if (events.length === 0) return <p className="text-lg">{dict.fair.noProgram}</p>;
  const days = new Map<string, Event[]>();
  for (const event of [...events].sort((a, b) => a.starts_at.localeCompare(b.starts_at))) {
    const day = formatDate(event.starts_at, locale);
    days.set(day, [...(days.get(day) ?? []), event]);
  }
  return (
    <div className="space-y-6">
      {[...days].map(([day, dayEvents]) => (
        <div key={day}>
          <h3 className="mb-2 text-xl font-bold text-text-dark first-letter:uppercase">{day}</h3>
          <ul className="space-y-3">
            {dayEvents.map((event) => (
              <li key={event.id} className="border-l-4 border-secondary pl-4 text-lg">
                <span className="font-semibold">
                  {fill(dict.fair.time, {
                    start: formatTime(event.starts_at, locale),
                    end: formatTime(event.ends_at, locale),
                  })}
                </span>{" "}
                · {localized(event.title, locale)}{" "}
                <span className="text-base">({dict.enums.programCategory[event.category]})</span>
                {event.description && (
                  <p className="text-base">{localized(event.description, locale)}</p>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
