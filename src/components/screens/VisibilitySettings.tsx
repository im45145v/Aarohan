"use client";

import { useRef, useState } from "react";
import { saveVisibility } from "@/lib/appwrite/set-visibility";
import { useNavState } from "@/lib/VisibilityProvider";
import {
  GATED_PAGES,
  LEVEL_LABEL,
  LEVEL_REACH,
  VISIBILITY_LEVELS,
  type PageKey,
  type Visibility,
  type VisibilityLevel,
} from "@/lib/visibility";
import { NavIcon } from "@/components/NavIcon";
import { LevelIcon } from "@/components/VisibilityIcons";
import { SlashLoader } from "@/components/SlashLoader";

/**
 * Admin settings: one card per page with a four-option control and a line
 * saying who the level reaches. Nothing changes until "Save visibility", and
 * switching a page to Public asks first.
 */
export function VisibilitySettings() {
  const nav = useNavState();
  const [draft, setDraft] = useState<Partial<Visibility>>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const confirmRef = useRef<HTMLDialogElement>(null);

  if (!nav.ready) return <SlashLoader label="Loading settings" />;

  const saved = nav.visibility;
  const current = (k: PageKey): VisibilityLevel => draft[k] ?? saved[k];
  const changes = GATED_PAGES.filter((p) => current(p.key) !== saved[p.key]);
  const newlyPublic = changes.filter((p) => current(p.key) === "public");

  const pick = (k: PageKey, level: VisibilityLevel) => {
    setMessage("");
    setDraft((d) => ({ ...d, [k]: level }));
  };

  const commit = async () => {
    confirmRef.current?.close();
    setBusy(true);
    setMessage("");
    try {
      await saveVisibility({
        timeline: current("timeline"),
        medals: current("medals"),
        venues: current("venues"),
      });
      await nav.refresh();
      setDraft({});
      setMessage("Saved. The menus and page access are updated.");
    } catch {
      setMessage("Couldn't save. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const onSave = () => {
    if (newlyPublic.length > 0) confirmRef.current?.showModal();
    else void commit();
  };

  const names = newlyPublic.map((p) => p.label);
  const confirmTitle = `Make ${names.join(" and ")} public?`;

  return (
    <div className="pb-28">
      <p className="text-fg-2 text-body mb-4">
        Choose who can open each page. Below that level the page doesn&apos;t exist: no menu item, no links,
        and its URL is a 404.
      </p>

      <div className="space-y-3">
        {GATED_PAGES.map((p) => {
          const level = current(p.key);
          return (
            <section key={p.key} className="bg-bg-2 border-line rounded-2 border p-4" aria-label={p.label}>
              <div className="flex items-center gap-2.5">
                <NavIcon route={p.href} size={20} />
                <p className="text-body font-bold">{p.label}</p>
                <span className="text-fg-3 text-caption ml-auto">{p.href}</span>
              </div>
              <div
                role="radiogroup"
                aria-label={`Who can see ${p.label}`}
                className="border-fg-3 rounded-1 mt-3 grid grid-cols-4 overflow-hidden border"
              >
                {VISIBILITY_LEVELS.map((l, i) => (
                  <label
                    key={l}
                    className={`text-caption flex cursor-pointer flex-col items-center gap-1 px-1 pt-2 pb-1.5 font-bold has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-[var(--fg)] ${
                      i > 0 ? "border-fg-3 border-l" : ""
                    } ${level === l ? "bg-fg text-bg" : "text-fg-2"}`}
                  >
                    <input
                      type="radio"
                      name={`vis-${p.key}`}
                      value={l}
                      checked={level === l}
                      onChange={() => pick(p.key, l)}
                      className="sr-only"
                    />
                    <LevelIcon level={l} />
                    {LEVEL_LABEL[l]}
                  </label>
                ))}
              </div>
              <p className="text-fg-2 text-caption mt-2.5 leading-[1.5]">{LEVEL_REACH[level]}</p>
            </section>
          );
        })}
      </div>

      {message ? (
        <p role="status" className="text-body mt-4 font-bold">
          {message}
        </p>
      ) : null}

      <div className="glass fixed inset-x-3 bottom-[100px] z-30 rounded-[20px] px-4 py-3 lg:inset-x-auto lg:bottom-5 lg:left-1/2 lg:w-[640px] lg:-translate-x-1/2">
        <div>
          <p className="text-fg-3 text-caption mb-2.5">
            {changes.length === 0
              ? "No unsaved changes"
              : `${changes.length} unsaved ${changes.length === 1 ? "change" : "changes"} · ${changes
                  .map((p) => `${p.label}: ${LEVEL_LABEL[saved[p.key]]} → ${LEVEL_LABEL[current(p.key)]}`)
                  .join(", ")}`}
          </p>
          <button
            type="button"
            onClick={onSave}
            disabled={busy || changes.length === 0}
            className="btn btn-primary w-full"
          >
            {busy ? "Saving…" : "Save visibility"}
          </button>
        </div>
      </div>

      <dialog
        ref={confirmRef}
        aria-labelledby="confirm-title"
        className="bg-bg-2 text-fg border-line rounded-2 m-auto w-[min(92vw,380px)] border p-5 backdrop:bg-black/60"
      >
        <p id="confirm-title" className="text-body mb-1 font-bold">
          {confirmTitle}
        </p>
        <p className="text-fg-2 text-body mb-4">Everyone will see {names.length === 1 ? "it" : "them"}.</p>
        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={() => confirmRef.current?.close()}
            className="btn btn-ghost h-11 flex-1"
          >
            Cancel
          </button>
          <button type="button" onClick={() => void commit()} className="btn btn-primary h-11 flex-1">
            Make public
          </button>
        </div>
      </dialog>
    </div>
  );
}
