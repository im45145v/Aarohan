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

  if (!nav.ready) return <p className="text-text-2 text-body">Loading…</p>;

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
      <p className="text-text-2 text-body mb-4">
        Choose who can open each page. Below that level the page doesn&apos;t exist: no menu item, no links,
        and its URL is a 404.
      </p>

      <div className="space-y-3">
        {GATED_PAGES.map((p) => {
          const level = current(p.key);
          return (
            <section
              key={p.key}
              className="bg-charcoal-2 border-line-dark rounded-2 border p-4"
              aria-label={p.label}
            >
              <div className="flex items-center gap-2.5">
                <NavIcon route={p.href} size={20} />
                <h2 className="text-body font-bold">{p.label}</h2>
                <span className="text-text-3 text-caption ml-auto">{p.href}</span>
              </div>
              <div
                role="radiogroup"
                aria-label={`Who can see ${p.label}`}
                className="border-text-3 rounded-1 mt-3 grid grid-cols-4 overflow-hidden border"
              >
                {VISIBILITY_LEVELS.map((l, i) => (
                  <label
                    key={l}
                    className={`text-caption flex cursor-pointer flex-col items-center gap-1 px-1 pt-2 pb-1.5 font-bold has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-[var(--color-focus)] ${
                      i > 0 ? "border-text-3 border-l" : ""
                    } ${level === l ? "bg-paper text-ink" : "text-text-2"}`}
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
              <p className="text-text-2 text-caption mt-2.5 leading-[1.5]">{LEVEL_REACH[level]}</p>
            </section>
          );
        })}
      </div>

      {message ? (
        <p role="status" className="text-body mt-4 font-bold">
          {message}
        </p>
      ) : null}

      <div className="border-line-dark bg-charcoal fixed inset-x-0 bottom-0 z-40 border-t px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:left-[248px]">
        <div className="mx-auto max-w-3xl md:px-3">
          <p className="text-text-3 text-caption mb-2.5">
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
            className="btn-primary h-[50px] w-full disabled:opacity-60"
          >
            {busy ? "Saving…" : "Save visibility"}
          </button>
        </div>
      </div>

      <dialog
        ref={confirmRef}
        aria-labelledby="confirm-title"
        className="bg-charcoal-2 text-paper border-line-dark rounded-2 m-auto w-[min(92vw,380px)] border p-5 backdrop:bg-black/60"
      >
        <h2 id="confirm-title" className="text-body mb-1 font-bold">
          {confirmTitle}
        </h2>
        <p className="text-text-2 text-body mb-4">Everyone will see {names.length === 1 ? "it" : "them"}.</p>
        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={() => confirmRef.current?.close()}
            className="border-text-3 rounded-1 text-body h-11 flex-1 border font-bold"
          >
            Cancel
          </button>
          <button type="button" onClick={() => void commit()} className="btn-primary h-11 flex-1">
            Make public
          </button>
        </div>
      </dialog>
    </div>
  );
}
