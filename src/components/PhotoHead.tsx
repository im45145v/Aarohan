import Image from "next/image";
import type { ReactNode } from "react";
import type { PlaceholderPhoto } from "@/data/placeholders";

/**
 * Dark photo band with a slanted Anton title, used at the top of Register.
 * The photo is a placeholder until real fest photos exist (see
 * docs/PLACEHOLDER-PHOTOS.md).
 */
export function PhotoHead({
  photo,
  eyebrow,
  title,
  aside,
  position = "center 35%",
}: {
  photo: PlaceholderPhoto;
  eyebrow?: string;
  title: string;
  aside?: ReactNode;
  position?: string;
}) {
  return (
    <header className="photo-head on-photo">
      {/* PLACEHOLDER PHOTO: replace with real fest photo */}
      <Image
        src={photo.src}
        alt=""
        fill
        sizes="(min-width: 1024px) 640px, 100vw"
        style={{ objectPosition: position }}
      />
      <div className="scr" />
      <div className="inner flex items-end justify-between gap-3">
        <div>
          {eyebrow ? (
            <p className="lbl" style={{ color: "var(--on-photo-muted)", fontSize: 10 }}>
              {eyebrow}
            </p>
          ) : null}
          <h1 className="d it mt-1.5" style={{ fontSize: 40, lineHeight: 1 }}>
            {title}
          </h1>
        </div>
        {aside}
      </div>
    </header>
  );
}
