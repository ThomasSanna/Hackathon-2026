/** Signature FiereLink golden pennant emblem + Bricolage Grotesque wordmark (from mockup). */
export function BrandLogo({
  title,
  inverted = false,
}: {
  title: string;
  /** True on dark/purple/hero backgrounds, false on light backgrounds. */
  inverted?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-[10px]">
      <svg
        className="ic"
        viewBox="0 0 24 24"
        aria-hidden="true"
        style={{ width: 30, height: 30, color: inverted ? "#D5B57B" : "#5A3378" }}
      >
        <path d="M4 21V4M4 4h13l-3 4 3 4H4" />
      </svg>
      <span
        className={`disp text-[22px] font-extrabold ${
          inverted ? "text-white" : "text-primary"
        }`}
      >
        {title}
      </span>
    </span>
  );
}
