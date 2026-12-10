import { Icon, type IconName } from "@/components/ui/icon";

export type VolunteerBadge = {
  icon: IconName;
  title: string;
  /** How it was earned, or what is left to earn it. */
  detail: string;
  earned: boolean;
};

/**
 * Thanks, made visible: hours given and small badges worked out from the shifts done. A badge
 * not yet earned says so in words, and is not only greyed out.
 */
export function VolunteerBadges({
  hours,
  hoursLabel,
  badges,
  earnedLabel,
  lockedLabel,
}: {
  hours: string;
  hoursLabel: string;
  badges: VolunteerBadge[];
  earnedLabel: string;
  lockedLabel: string;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-[12rem_minmax(0,1fr)]">
      <p className="flex flex-col justify-center rounded-2xl bg-primary p-5 text-text-light shadow-card">
        <span className="font-display text-5xl leading-none font-extrabold text-secondary">{hours}</span>
        <span className="mt-2 text-lg font-bold">{hoursLabel}</span>
      </p>
      <ul className="grid gap-3 min-[30rem]:grid-cols-2">
        {badges.map((badge, index) => (
          <li
            key={badge.title}
            className={`flex items-center gap-3 rounded-2xl border-2 p-3 ${
              badge.earned ? "animate-pop border-secondary bg-secondary-light/40" : "border-dashed border-line bg-bg-main"
            }`}
            style={badge.earned ? { animationDelay: `${index * 80}ms` } : undefined}
          >
            <span
              className={`grid size-12 shrink-0 place-items-center rounded-full ${
                badge.earned ? "bg-secondary text-text-dark" : "bg-sand text-text-muted"
              }`}
            >
              <Icon name={badge.earned ? badge.icon : "lock"} />
            </span>
            <span className="min-w-0">
              <span className="block text-lg font-bold text-text-dark">{badge.title}</span>
              <span className="block text-base text-text-body">
                <span className="sr-only">{badge.earned ? earnedLabel : lockedLabel} — </span>
                {badge.detail}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
