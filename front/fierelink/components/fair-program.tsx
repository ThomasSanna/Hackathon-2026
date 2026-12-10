import { Icon, type IconName } from "@/components/ui/icon";
import type { Schemas } from "@/lib/api/types";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { fill, formatDate, formatTime, localized } from "@/lib/i18n/format";

type Event = Schemas["PublicProgramEvent"];
type Category = Event["category"];

/*
 * Each kind of event has its festive colour and its icon (doc/maquette-ui-ux, Foire). The
 * category is also written in words on the card: colour is never the only cue.
 */
const themes: Record<Category, { block: string; icon: IconName }> = {
  concert: { block: "bg-primary text-text-light", icon: "megaphone" },
  demo: { block: "bg-maquis text-text-light", icon: "star" },
  kids: { block: "bg-secondary text-text-dark", icon: "heart" },
  meal: { block: "bg-terracotta text-text-light", icon: "flame" },
  ceremony: { block: "bg-night text-text-light", icon: "flag" },
  other: { block: "bg-primary-light text-primary", icon: "calendar" },
};

/** Events grouped by day, in the order they happen, as coloured cards. */
export function FairProgram({ events, locale, dict }: { events: Event[]; locale: Locale; dict: Dictionary }) {
  if (events.length === 0) return <p className="text-lg">{dict.fair.noProgram}</p>;
  const days = new Map<string, Event[]>();
  for (const event of [...events].sort((a, b) => a.starts_at.localeCompare(b.starts_at))) {
    const day = formatDate(event.starts_at, locale);
    days.set(day, [...(days.get(day) ?? []), event]);
  }
  return (
    <div className="space-y-8">
      {[...days].map(([day, dayEvents]) => (
        <div key={day}>
          <h3 className="mb-3 font-display text-2xl font-extrabold text-text-dark first-letter:uppercase">{day}</h3>
          <ul className="grid gap-4 sm:grid-cols-2">
            {dayEvents.map((event) => {
              const theme = themes[event.category];
              return (
                <li
                  key={event.id}
                  className="lift flex overflow-hidden rounded-2xl border-2 border-line bg-bg-main shadow-card"
                >
                  <p
                    className={`flex w-24 shrink-0 flex-col items-center justify-center gap-1 px-2 py-4 text-center ${theme.block}`}
                  >
                    <Icon name={theme.icon} className="size-6" />
                    <span aria-hidden="true" className="font-display text-xl leading-tight font-extrabold">
                      {formatTime(event.starts_at, locale)}
                    </span>
                    <span className="sr-only">
                      {fill(dict.fair.time, {
                        start: formatTime(event.starts_at, locale),
                        end: formatTime(event.ends_at, locale),
                      })}
                    </span>
                  </p>
                  <div className="min-w-0 space-y-1 p-4 text-lg">
                    <p className="text-base font-bold text-primary">{dict.enums.programCategory[event.category]}</p>
                    <p className="font-display text-xl font-extrabold text-text-dark">{localized(event.title, locale)}</p>
                    <p aria-hidden="true" className="text-base text-text-body">
                      {fill(dict.fair.time, {
                        start: formatTime(event.starts_at, locale),
                        end: formatTime(event.ends_at, locale),
                      })}
                    </p>
                    {event.description && <p className="text-base">{localized(event.description, locale)}</p>}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
