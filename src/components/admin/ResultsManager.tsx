"use client";

import { useState, useEffect } from "react";
import { SPORT_EVENTS, sportShortLabel } from "@/data/sports";
import { COLLEGES } from "@/data/colleges";
import { fetchAllResults, saveEventResults, publishEventResults, deleteEventResults } from "@/lib/appwrite/admin";
import { validateEventResults, groupResultsByEvent, draftToResultRows, type EventResultDraft } from "@/lib/appwrite/results";
import { SlashLoader } from "@/components/SlashLoader";

export function ResultsManager() {
  const [drafts, setDrafts] = useState<Map<string, EventResultDraft>>(new Map());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [publishingAll, setPublishingAll] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    loadResults();
  }, []);

  async function loadResults() {
    setLoading(true);
    setError(null);
    try {
      const results = await fetchAllResults();
      const grouped = groupResultsByEvent(results);
      
      const allDrafts = new Map<string, EventResultDraft>();
      for (const event of SPORT_EVENTS) {
        allDrafts.set(
          event.id,
          grouped.get(event.id) || {
            eventId: event.id,
            gold: null,
            silver: null,
            bronze: null,
          },
        );
      }
      
      setDrafts(allDrafts);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load results");
    } finally {
      setLoading(false);
    }
  }

  function updateDraft(eventId: string, medal: "gold" | "silver" | "bronze", collegeId: string | null) {
    setDrafts((prev) => {
      const newDrafts = new Map(prev);
      const draft = newDrafts.get(eventId);
      if (draft) {
        draft[medal] = collegeId;
        newDrafts.set(eventId, { ...draft });
      }
      return newDrafts;
    });
    setSuccessMessage(null);
  }

  async function handleSaveDraft(eventId: string) {
    const draft = drafts.get(eventId);
    if (!draft) return;

    const errors = validateEventResults([draft]);
    if (errors.length > 0) {
      setError(errors[0].message);
      return;
    }

    setSaving(eventId);
    setError(null);
    try {
      const rows = draftToResultRows(draft, false);
      const result = await saveEventResults(eventId, rows);
      
      if (result.success) {
        setSuccessMessage(`Draft saved for ${sportShortLabel(eventId)}`);
        await loadResults();
      } else {
        setError(result.error || "Failed to save draft");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save draft");
    } finally {
      setSaving(null);
    }
  }

  async function handlePublishEvent(eventId: string) {
    const draft = drafts.get(eventId);
    if (!draft) return;

    const errors = validateEventResults([draft]);
    if (errors.length > 0) {
      setError(errors[0].message);
      return;
    }

    setSaving(eventId);
    setError(null);
    try {
      const rows = draftToResultRows(draft, true);
      const saveResult = await saveEventResults(eventId, rows);
      
      if (!saveResult.success) {
        setError(saveResult.error || "Failed to save results");
        return;
      }

      const publishResult = await publishEventResults(eventId);
      if (publishResult.success) {
        setSuccessMessage(`Published results for ${sportShortLabel(eventId)}`);
        await loadResults();
      } else {
        setError(publishResult.error || "Failed to publish results");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to publish results");
    } finally {
      setSaving(null);
    }
  }

  async function handleDeleteEvent(eventId: string) {
    if (!confirm(`Delete all results for ${sportShortLabel(eventId)}?`)) {
      return;
    }

    setSaving(eventId);
    setError(null);
    try {
      const result = await deleteEventResults(eventId);
      if (result.success) {
        setSuccessMessage(`Deleted results for ${sportShortLabel(eventId)}`);
        await loadResults();
      } else {
        setError(result.error || "Failed to delete results");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete results");
    } finally {
      setSaving(null);
    }
  }

  async function handlePublishAll() {
    const allDraftsArray = Array.from(drafts.values());
    const errors = validateEventResults(allDraftsArray);
    
    if (errors.length > 0) {
      setError(`Cannot publish: ${errors.map((e) => `${sportShortLabel(e.eventId)} - ${e.message}`).join("; ")}`);
      return;
    }

    if (!confirm("Publish ALL results? This will make them visible to the public.")) {
      return;
    }

    setPublishingAll(true);
    setError(null);
    try {
      for (const [eventId, draft] of drafts.entries()) {
        const rows = draftToResultRows(draft, true);
        if (rows.length > 0) {
          await saveEventResults(eventId, rows);
          await publishEventResults(eventId);
        }
      }
      
      setSuccessMessage("All results published successfully");
      await loadResults();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to publish all results");
    } finally {
      setPublishingAll(false);
    }
  }

  if (loading) {
    return (
      <div className="pt-6">
        <SlashLoader label="Loading results" />
      </div>
    );
  }

  const hasAnyResults = Array.from(drafts.values()).some(
    (d) => d.gold || d.silver || d.bronze,
  );

  return (
    <div>
      {error && (
        <div className="bg-bg-2 border-line mb-4 rounded-2 border p-4">
          <p className="text-body font-bold text-red-600">{error}</p>
        </div>
      )}
      
      {successMessage && (
        <div className="bg-bg-2 border-line mb-4 rounded-2 border p-4">
          <p className="text-body font-bold text-green-600">{successMessage}</p>
        </div>
      )}

      {hasAnyResults && (
        <div className="mb-4 flex justify-end">
          <button
            type="button"
            onClick={handlePublishAll}
            disabled={publishingAll}
            className="btn btn-primary"
          >
            {publishingAll ? "Publishing..." : "Publish All Results"}
          </button>
        </div>
      )}

      <div className="space-y-4">
        {SPORT_EVENTS.map((event) => {
          const draft = drafts.get(event.id);
          if (!draft) return null;

          const isSaving = saving === event.id;
          const hasResults = draft.gold || draft.silver || draft.bronze;

          return (
            <div key={event.id} className="bg-bg-2 border-line rounded-2 border p-4">
              <div className="mb-3 flex items-start justify-between">
                <div>
                  <h3 className="text-title font-bold">{sportShortLabel(event.id)}</h3>
                  <p className="text-fg-2 text-caption">{event.format}</p>
                </div>
              </div>

              <div className="space-y-3">
                <MedalPicker
                  label="Gold"
                  medal="gold"
                  value={draft.gold}
                  onChange={(collegeId) => updateDraft(event.id, "gold", collegeId)}
                  disabled={isSaving}
                />
                <MedalPicker
                  label="Silver"
                  medal="silver"
                  value={draft.silver}
                  onChange={(collegeId) => updateDraft(event.id, "silver", collegeId)}
                  disabled={isSaving}
                />
                <MedalPicker
                  label="Bronze"
                  medal="bronze"
                  value={draft.bronze}
                  onChange={(collegeId) => updateDraft(event.id, "bronze", collegeId)}
                  disabled={isSaving}
                />
              </div>

              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => handleSaveDraft(event.id)}
                  disabled={isSaving || !hasResults}
                  className="btn btn-secondary flex-1"
                >
                  {isSaving ? "Saving..." : "Save Draft"}
                </button>
                <button
                  type="button"
                  onClick={() => handlePublishEvent(event.id)}
                  disabled={isSaving || !hasResults}
                  className="btn btn-primary flex-1"
                >
                  {isSaving ? "Publishing..." : "Publish"}
                </button>
                {hasResults && (
                  <button
                    type="button"
                    onClick={() => handleDeleteEvent(event.id)}
                    disabled={isSaving}
                    className="btn btn-ghost"
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MedalPicker({
  label,
  medal,
  value,
  onChange,
  disabled,
}: {
  label: string;
  medal: "gold" | "silver" | "bronze";
  value: string | null;
  onChange: (value: string | null) => void;
  disabled: boolean;
}) {
  const colorClass = {
    gold: "text-yellow-600",
    silver: "text-gray-500",
    bronze: "text-orange-700",
  }[medal];

  return (
    <div className="flex items-center gap-3">
      <label className={`text-body w-20 font-bold ${colorClass}`}>{label}</label>
      <select
        value={value || ""}
        onChange={(e) => onChange(e.target.value || null)}
        disabled={disabled}
        className="bg-bg border-line text-body flex-1 rounded-1 border px-3 py-2"
      >
        <option value="">— None —</option>
        {COLLEGES.map((college) => (
          <option key={college.slug} value={college.slug}>
            {college.name}
          </option>
        ))}
      </select>
    </div>
  );
}
