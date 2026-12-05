"use client";

import Link from "next/link";
import { useNavState } from "@/lib/VisibilityProvider";
import { adminBarText, type PageKey } from "@/lib/visibility";
import { LevelIcon } from "./VisibilityIcons";

/** Shown to admins on a page others can't fully see, with a link to change it. Nothing for anyone else. */
export function VisibilityBar({ page }: { page: PageKey }) {
  const nav = useNavState();
  if (!nav.ready || nav.role !== "admin") return null;
  const level = nav.visibility[page];
  const text = adminBarText(level);
  if (!text) return null;
  return (
    <div className="bg-paper text-ink rounded-1 text-caption mb-4 flex items-center gap-2 px-3 py-2.5 font-bold">
      <LevelIcon level={level} />
      <span>{text}</span>
      <Link href="/admin/settings" prefetch={false} className="ml-auto whitespace-nowrap underline">
        Change
      </Link>
    </div>
  );
}
