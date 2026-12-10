/*
 * Stroke icons drawn on a 24px grid (doc/maquette-ui-ux). Always decorative: the text next to an
 * icon carries the meaning, so icons are hidden from screen readers. Icon-only buttons must have
 * their own aria-label.
 */
const paths = {
  alert: "M12 3 2 20h20zM12 10v4M12 17h.01",
  arrowRight: "M5 12h14M13 6l6 6-6 6",
  bell: "M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21h4",
  bot: "M12 3v3M5 8h14v11H5zM9 13h.01M15 13h.01M9 17h6M2 12v3M22 12v3",
  calendar: "M3 5h18v16H3zM3 10h18M8 3v4M16 3v4",
  calendarPlus: "M3 5h18v16H3zM3 10h18M8 3v4M16 3v4M12 13v5M9.5 15.5h5",
  cart: "M2 3h3l2.5 12h12L22 7H6M9 20h.01M18 20h.01",
  chart: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  check: "m5 12 5 5 9-10",
  checkSquare: "M3 3h18v18H3zM8 12l3 3 5-6",
  chevronLeft: "m15 6-6 6 6 6",
  chevronRight: "m9 6 6 6-6 6",
  clipboard: "M9 3h6v4H9zM7 5H5v16h14V5h-2M9 12h6M9 16h6",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2",
  document: "M14 3H6v18h12V7zM14 3v4h4M9 13h6M9 17h6",
  euro: "M18 7a7 7 0 1 0 0 10M4 10h10M4 14h10",
  flag: "M4 21V4M4 4h13l-3 4 3 4H4",
  flame: "M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-7 1 2 2 3 3 3 0-3-1-5 0-8z",
  handshake: "M2 12l5-5 4 2 3-2 5 5-7 7-3-3M7 7l5 5M10 15l-3-3M2 12l4 4",
  heart: "M12 20s-8-4.6-8-10.2A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.8C20 15.4 12 20 12 20z",
  home: "M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z",
  list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  lock: "M5 11h14v10H5zM8 11V8a4 4 0 0 1 8 0v3",
  map: "M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14",
  megaphone: "M3 10v4h4l7 5V5L7 10zM18 9a4 4 0 0 1 0 6",
  phone:
    "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z",
  pin: "M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 7.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z",
  plus: "M12 5v14M5 12h14",
  report: "M4 4h16v16H4zM8 16v-4M12 16V8M16 16v-6",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4",
  settings:
    "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z",
  star: "m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z",
  store: "M3 9 5 4h14l2 5M3 9v11h18V9M3 9h18M9 20v-6h6v6",
  ticket: "M3 7h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4zM14 7v12",
  trophy: "M7 3h10v5a5 5 0 0 1-10 0zM5 4H3v2a4 4 0 0 0 4 4M19 4h2v2a4 4 0 0 1-4 4M12 13v4M8 21h8M9 17h6",
  user: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c0-4 3.5-6 8-6s8 2 8 6",
  users: "M9 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM2 21c0-4 3-6 7-6s7 2 7 6M16 4a4 4 0 0 1 0 8M22 21c0-3-2-5-4-5.5",
  wheelchair: "M12 2.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM12 7v6h5l2 6M12 10H8M9 13a5 5 0 1 0 6 6",
  x: "M6 6l12 12M18 6 6 18",
} as const;

export type IconName = keyof typeof paths;

export function Icon({ name, className = "" }: { name: IconName; className?: string }) {
  // A class list that sets no size keeps the default one: an unsized SVG fills its container.
  const sized = /(^|\s)(size|w|h)-/.test(className) ? className : `size-6 ${className}`;
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className={`shrink-0 ${sized}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
