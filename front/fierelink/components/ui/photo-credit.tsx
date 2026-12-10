import type { Photo } from "@/lib/photos";

/**
 * Credit line that the Creative Commons licence of a background photo requires: title, author
 * and licence, each linked to its source. Laid on the photo's dark veil, in light text.
 */
export function PhotoCredit({ photo, label, className = "" }: { photo: Photo; label: string; className?: string }) {
  return (
    <p className={`text-sm text-text-light/90 ${className}`}>
      {label}{" "}
      <a href={photo.sourceUrl} className="underline hover:text-secondary">
        {photo.title}
      </a>
      {`, ${photo.author}, `}
      <a href={photo.licenseUrl} className="underline hover:text-secondary">
        {photo.license}
      </a>
    </p>
  );
}
