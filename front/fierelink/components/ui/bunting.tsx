/*
 * Garland of flags hung along the top of festive banners (doc/maquette-ui-ux). Pure decoration:
 * hidden from screen readers, and still when the device asks for reduced motion (globals.css).
 */
const palettes = {
  /** On a photo or a violet background. */
  festive: ["#5a3378", "#d5b57b", "#b4532a", "#2f6b4f"],
  /** On a dark veil, where violet would vanish. */
  light: ["#d5b57b", "#ffffff", "#b4532a", "#c7a8dc"],
} as const;

export function Bunting({
  count = 24,
  size = "md",
  palette = "festive",
  className = "",
}: {
  count?: number;
  size?: "sm" | "md" | "lg";
  palette?: keyof typeof palettes;
  className?: string;
}) {
  const colors = palettes[palette];
  const [half, height] = size === "sm" ? [10, 22] : size === "lg" ? [15, 32] : [12, 26];
  return (
    <div aria-hidden="true" className={`pointer-events-none flex justify-around overflow-hidden ${className}`}>
      {Array.from({ length: count }, (_, index) => (
        <span
          key={index}
          className="block origin-top animate-sway drop-shadow-[0_2px_2px_rgb(0_0_0/0.3)]"
          style={{
            // Hangs lower in the middle, like a real garland.
            marginTop: Math.round(10 * Math.sin((Math.PI * index) / Math.max(count - 1, 1))),
            borderLeft: `${half}px solid transparent`,
            borderRight: `${half}px solid transparent`,
            borderTop: `${height}px solid ${colors[index % colors.length]}`,
            animationDelay: `${(index % 6) * -0.45}s`,
          }}
        />
      ))}
    </div>
  );
}
