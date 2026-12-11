"use client";

import { useState } from "react";
import { Plus, Pencil, Trash2, TrendingUp } from "lucide-react";
import { SPORT_EVENTS, sportShortLabel } from "@/data/sports";
import { EVENT_STATUS } from "@/lib/appwrite/ids";
import { fetchEvents, fetchVenues, fetchColleges } from "@/lib/appwrite/data";
import { createEvent, updateEvent, deleteEvent, updateLiveScore } from "@/lib/appwrite/admin";
import type { EventRow, EventStatus, VenueRow, CollegeRow } from "@/lib/appwrite/types";
import { timeIST } from "@/lib/format";
import { useResource } from "@/lib/useResource";
import { SlashLoader } from "@/components/SlashLoader";
import { EmptyState, CollegeBadge } from "@/components/ui";

type ViewMode = "list" | "edit" | "quick-score";

export function AdminSchedule() {
  const events = useResource(fetchEvents, 10_000);
  const venues = useResource(fetchVenues);
  const colleges = useResource(fetchColleges);
  const [mode, setMode] = useState<ViewMode>("list");
  const [editing, setEditing] = useState<EventRow | null>(null);
  const [quickScoreEvent, setQuickScoreEvent] = useState<EventRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const venueList = venues.data ?? [];
  const collegeList = colleges.data ?? [];

  const handleEdit = (event: EventRow) => {
    setEditing(event);
    setMode("edit");
    setError(null);
  };

  const handleDelete = async (event: EventRow) => {
    if (!confirm(`Delete match: ${sportShortLabel(event.sport)} on ${event.day} Dec?`)) return;
    setSaving(true);
    setError(null);
    try {
      await deleteEvent(event.$id);
      events.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setSaving(false);
    }
  };

  const handleQuickScore = (event: EventRow) => {
    setQuickScoreEvent(event);
    setMode("quick-score");
    setError(null);
  };

  const handleCancel = () => {
    setMode("list");
    setEditing(null);
    setQuickScoreEvent(null);
    setError(null);
  };

  if (events.loading) return <SlashLoader label="Loading schedule" />;
  if (events.error) return <EmptyState title="Schedule failed to load">{String(events.error)}</EmptyState>;

  const eventsByDay = (events.data ?? []).reduce(
    (acc, e) => {
      if (!acc[e.day]) acc[e.day] = [];
      acc[e.day].push(e);
      return acc;
    },
    {} as Record<number, EventRow[]>,
  );

  if (mode === "edit") {
    return (
      <EventForm
        event={editing}
        venues={venueList}
        colleges={collegeList}
        onSave={async (data) => {
          setSaving(true);
          setError(null);
          try {
            if (editing) {
              await updateEvent(editing.$id, data);
            } else {
              await createEvent(data);
            }
            events.reload();
            handleCancel();
          } catch (err) {
            setError(err instanceof Error ? err.message : "Save failed");
          } finally {
            setSaving(false);
          }
        }}
        onCancel={handleCancel}
        saving={saving}
        error={error}
      />
    );
  }

  if (mode === "quick-score" && quickScoreEvent) {
    return (
      <QuickScoreForm
        event={quickScoreEvent}
        colleges={collegeList}
        onSave={async (homeScore, awayScore, progress) => {
          setSaving(true);
          setError(null);
          try {
            await updateLiveScore(quickScoreEvent.$id, homeScore, awayScore, progress);
            events.reload();
            handleCancel();
          } catch (err) {
            setError(err instanceof Error ? err.message : "Update failed");
          } finally {
            setSaving(false);
          }
        }}
        onCancel={handleCancel}
        saving={saving}
        error={error}
      />
    );
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-bold text-[20px]">Manage Schedule</h2>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setMode("edit");
          }}
          className="btn btn-primary flex h-[42px] items-center gap-2 px-4"
        >
          <Plus size={20} />
          Add Match
        </button>
      </div>

      {Object.keys(eventsByDay).length === 0 ? (
        <EmptyState title="No matches yet">Add your first match to get started.</EmptyState>
      ) : (
        Object.entries(eventsByDay)
          .sort(([a], [b]) => Number(a) - Number(b))
          .map(([day, dayEvents]) => (
            <section key={day} className="mb-6">
              <h3 className="text-fg-3 lbl mb-2.5">Day {day} · December</h3>
              <div className="space-y-2">
                {dayEvents
                  .sort((a, b) => a.start.localeCompare(b.start))
                  .map((event) => (
                    <EventCard
                      key={event.$id}
                      event={event}
                      venues={venueList}
                      colleges={collegeList}
                      onEdit={() => handleEdit(event)}
                      onDelete={() => handleDelete(event)}
                      onQuickScore={() => handleQuickScore(event)}
                    />
                  ))}
              </div>
            </section>
          ))
      )}
    </div>
  );
}

function EventCard({
  event,
  venues,
  colleges,
  onEdit,
  onDelete,
  onQuickScore,
}: {
  event: EventRow;
  venues: VenueRow[];
  colleges: CollegeRow[];
  onEdit: () => void;
  onDelete: () => void;
  onQuickScore: () => void;
}) {
  const venue = venues.find((v) => v.slug === event.venueId || v.$id === event.venueId);
  const home = colleges.find((c) => c.$id === event.homeCollegeId);
  const away = colleges.find((c) => c.$id === event.awayCollegeId);
  const isHeadToHead = event.homeCollegeId && event.awayCollegeId;

  return (
    <div className="bg-bg-2 border-line rounded-2 border p-3">
      <div className="mb-2 flex items-start justify-between">
        <div className="flex-1">
          <div className="mb-1 flex items-center gap-2">
            <span className="text-body font-bold">{sportShortLabel(event.sport)}</span>
            <StatusBadge status={event.status} />
          </div>
          <p className="text-fg-3 text-caption">
            {timeIST(event.start)}
            {venue ? ` · ${venue.name}` : ""}
            {event.round ? ` · ${event.round}` : ""}
            {event.title ? ` · ${event.title}` : ""}
          </p>
        </div>
        <div className="flex gap-2">
          {isHeadToHead && event.status !== "completed" && (
            <button
              type="button"
              onClick={onQuickScore}
              className="text-fg-2 hover:text-fg grid h-9 w-9 shrink-0 place-items-center rounded-full"
              title="Update score"
            >
              <TrendingUp size={18} />
            </button>
          )}
          <button
            type="button"
            onClick={onEdit}
            className="text-fg-2 hover:text-fg grid h-9 w-9 shrink-0 place-items-center rounded-full"
            title="Edit"
          >
            <Pencil size={18} />
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="text-fg-2 hover:text-fg grid h-9 w-9 shrink-0 place-items-center rounded-full"
            title="Delete"
          >
            <Trash2 size={18} />
          </button>
        </div>
      </div>

      {isHeadToHead && (
        <div className="bg-bg rounded-1 mt-2 p-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CollegeBadge slug={home?.slug ?? ""} logoFileId={home?.logoFileId} size={24} />
              <span className="text-body font-bold">{home?.shortName ?? "TBD"}</span>
            </div>
            <span className="font-display text-[20px]">{event.homeScore ?? "—"}</span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CollegeBadge slug={away?.slug ?? ""} logoFileId={away?.logoFileId} size={24} />
              <span className="text-body font-bold">{away?.shortName ?? "TBD"}</span>
            </div>
            <span className="font-display text-[20px]">{event.awayScore ?? "—"}</span>
          </div>
          {event.progress ? <p className="text-fg-3 text-caption mt-2 text-center">{event.progress}</p> : null}
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: EventStatus }) {
  const colors: Record<EventStatus, string> = {
    scheduled: "border-fg-3 text-fg-2 border",
    live: "bg-green text-white",
    completed: "bg-fg-3 text-bg",
    cancelled: "border-fg-3 text-fg-3 border",
  };
  return <span className={`text-caption rounded-1 px-2 py-0.5 font-bold ${colors[status]}`}>{status}</span>;
}

function EventForm({
  event,
  venues,
  colleges,
  onSave,
  onCancel,
  saving,
  error,
}: {
  event: EventRow | null;
  venues: VenueRow[];
  colleges: CollegeRow[];
  onSave: (data: {
    sport: string;
    day: number;
    start: string;
    venueId?: string;
    title?: string;
    status: EventStatus;
    homeCollegeId?: string;
    awayCollegeId?: string;
    homeScore?: number | null;
    awayScore?: number | null;
    round?: string;
    progress?: string;
  }) => Promise<void>;
  onCancel: () => void;
  saving: boolean;
  error: string | null;
}) {
  const [sport, setSport] = useState(event?.sport ?? SPORT_EVENTS[0].id);
  const [day, setDay] = useState(event?.day ?? 25);
  const [date, setDate] = useState(event ? event.start.split("T")[0] : "2026-12-25");
  const [time, setTime] = useState(event ? event.start.split("T")[1].slice(0, 5) : "09:00");
  const [venueId, setVenueId] = useState(event?.venueId ?? "");
  const [title, setTitle] = useState(event?.title ?? "");
  const [status, setStatus] = useState<EventStatus>(event?.status ?? "scheduled");
  const [homeCollegeId, setHomeCollegeId] = useState(event?.homeCollegeId ?? "");
  const [awayCollegeId, setAwayCollegeId] = useState(event?.awayCollegeId ?? "");
  const [homeScore, setHomeScore] = useState<string>(event?.homeScore?.toString() ?? "");
  const [awayScore, setAwayScore] = useState<string>(event?.awayScore?.toString() ?? "");
  const [round, setRound] = useState(event?.round ?? "");
  const [progress, setProgress] = useState(event?.progress ?? "");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const start = `${date}T${time}:00+05:30`;
    onSave({
      sport,
      day,
      start,
      venueId: venueId || undefined,
      title: title || undefined,
      status,
      homeCollegeId: homeCollegeId || undefined,
      awayCollegeId: awayCollegeId || undefined,
      homeScore: homeScore ? Number(homeScore) : null,
      awayScore: awayScore ? Number(awayScore) : null,
      round: round || undefined,
      progress: progress || undefined,
    });
  };

  return (
    <div>
      <h2 className="mb-4 font-bold text-[20px]">{event ? "Edit Match" : "Add Match"}</h2>
      <form onSubmit={handleSubmit} className="bg-bg-2 border-line rounded-2 border p-4">
        {error ? (
          <div className="bg-red/10 text-red border-red mb-4 rounded-1 border p-3 text-sm">{error}</div>
        ) : null}

        <div className="space-y-4">
          <div>
            <label htmlFor="sport" className="lbl mb-1.5 block">
              Sport
            </label>
            <select
              id="sport"
              value={sport}
              onChange={(e) => setSport(e.target.value)}
              className="border-line bg-bg text-fg rounded-1 w-full border px-3 py-2"
              required
            >
              {SPORT_EVENTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {sportShortLabel(s.id)}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="day" className="lbl mb-1.5 block">
                Day
              </label>
              <select
                id="day"
                value={day}
                onChange={(e) => {
                  const d = Number(e.target.value);
                  setDay(d);
                  setDate(`2026-12-${d}`);
                }}
                className="border-line bg-bg text-fg rounded-1 w-full border px-3 py-2"
                required
              >
                <option value={25}>25 Dec (Fri)</option>
                <option value={26}>26 Dec (Sat)</option>
                <option value={27}>27 Dec (Sun)</option>
              </select>
            </div>
            <div>
              <label htmlFor="time" className="lbl mb-1.5 block">
                Start Time
              </label>
              <input
                type="time"
                id="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="border-line bg-bg text-fg rounded-1 w-full border px-3 py-2"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="venue" className="lbl mb-1.5 block">
              Venue
            </label>
            <select
              id="venue"
              value={venueId}
              onChange={(e) => setVenueId(e.target.value)}
              className="border-line bg-bg text-fg rounded-1 w-full border px-3 py-2"
            >
              <option value="">—</option>
              {venues.map((v) => (
                <option key={v.$id} value={v.slug}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="round" className="lbl mb-1.5 block">
                Round / Group
              </label>
              <input
                type="text"
                id="round"
                value={round}
                onChange={(e) => setRound(e.target.value)}
                placeholder="e.g. Group A, QF, Semi"
                className="border-line bg-bg text-fg rounded-1 w-full border px-3 py-2"
              />
            </div>
            <div>
              <label htmlFor="title" className="lbl mb-1.5 block">
                Title (optional)
              </label>
              <input
                type="text"
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. 100m heats"
                className="border-line bg-bg text-fg rounded-1 w-full border px-3 py-2"
              />
            </div>
          </div>

          <div>
            <label htmlFor="status" className="lbl mb-1.5 block">
              Status
            </label>
            <select
              id="status"
              value={status}
              onChange={(e) => setStatus(e.target.value as EventStatus)}
              className="border-line bg-bg text-fg rounded-1 w-full border px-3 py-2"
              required
            >
              {EVENT_STATUS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <fieldset className="border-line rounded-1 border p-3">
            <legend className="lbl px-2">Head-to-head (optional)</legend>
            <div className="mt-2 space-y-3">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="home" className="lbl mb-1.5 block text-xs">
                    Home College
                  </label>
                  <select
                    id="home"
                    value={homeCollegeId}
                    onChange={(e) => setHomeCollegeId(e.target.value)}
                    className="border-line bg-bg text-fg rounded-1 w-full border px-3 py-2 text-sm"
                  >
                    <option value="">—</option>
                    {colleges.map((c) => (
                      <option key={c.$id} value={c.$id}>
                        {c.shortName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="away" className="lbl mb-1.5 block text-xs">
                    Away College
                  </label>
                  <select
                    id="away"
                    value={awayCollegeId}
                    onChange={(e) => setAwayCollegeId(e.target.value)}
                    className="border-line bg-bg text-fg rounded-1 w-full border px-3 py-2 text-sm"
                  >
                    <option value="">—</option>
                    {colleges.map((c) => (
                      <option key={c.$id} value={c.$id}>
                        {c.shortName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label htmlFor="homeScore" className="lbl mb-1.5 block text-xs">
                    Home Score
                  </label>
                  <input
                    type="number"
                    id="homeScore"
                    value={homeScore}
                    onChange={(e) => setHomeScore(e.target.value)}
                    min="0"
                    className="border-line bg-bg text-fg rounded-1 w-full border px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="awayScore" className="lbl mb-1.5 block text-xs">
                    Away Score
                  </label>
                  <input
                    type="number"
                    id="awayScore"
                    value={awayScore}
                    onChange={(e) => setAwayScore(e.target.value)}
                    min="0"
                    className="border-line bg-bg text-fg rounded-1 w-full border px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="progress" className="lbl mb-1.5 block text-xs">
                    Progress
                  </label>
                  <input
                    type="text"
                    id="progress"
                    value={progress}
                    onChange={(e) => setProgress(e.target.value)}
                    placeholder="Q3, Set 2..."
                    className="border-line bg-bg text-fg rounded-1 w-full border px-3 py-2 text-sm"
                  />
                </div>
              </div>
            </div>
          </fieldset>
        </div>

        <div className="mt-6 flex gap-3">
          <button type="submit" disabled={saving} className="btn btn-primary flex-1">
            {saving ? "Saving..." : "Save"}
          </button>
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="border-fg-3 text-body rounded-1 flex-1 border font-bold"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

function QuickScoreForm({
  event,
  colleges,
  onSave,
  onCancel,
  saving,
  error,
}: {
  event: EventRow;
  colleges: CollegeRow[];
  onSave: (homeScore: number, awayScore: number, progress?: string) => Promise<void>;
  onCancel: () => void;
  saving: boolean;
  error: string | null;
}) {
  const [homeScore, setHomeScore] = useState(event.homeScore?.toString() ?? "0");
  const [awayScore, setAwayScore] = useState(event.awayScore?.toString() ?? "0");
  const [progress, setProgress] = useState(event.progress ?? "");

  const home = colleges.find((c) => c.$id === event.homeCollegeId);
  const away = colleges.find((c) => c.$id === event.awayCollegeId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(Number(homeScore), Number(awayScore), progress || undefined);
  };

  return (
    <div>
      <div className="mb-4">
        <h2 className="font-bold text-[20px]">Update Live Score</h2>
        <p className="text-fg-3 text-caption mt-1">{sportShortLabel(event.sport)} · {event.round}</p>
      </div>
      <form onSubmit={handleSubmit} className="bg-bg-2 border-line rounded-2 border p-4">
        {error ? (
          <div className="bg-red/10 text-red border-red mb-4 rounded-1 border p-3 text-sm">{error}</div>
        ) : null}

        <div className="space-y-4">
          <div className="bg-bg rounded-1 p-4">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <CollegeBadge slug={home?.slug ?? ""} logoFileId={home?.logoFileId} size={32} />
                <span className="text-body font-bold">{home?.shortName ?? "TBD"}</span>
              </div>
              <input
                type="number"
                value={homeScore}
                onChange={(e) => setHomeScore(e.target.value)}
                min="0"
                className="border-line bg-bg-2 text-fg font-display rounded-1 w-20 border px-3 py-2 text-center text-[24px]"
                required
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <CollegeBadge slug={away?.slug ?? ""} logoFileId={away?.logoFileId} size={32} />
                <span className="text-body font-bold">{away?.shortName ?? "TBD"}</span>
              </div>
              <input
                type="number"
                value={awayScore}
                onChange={(e) => setAwayScore(e.target.value)}
                min="0"
                className="border-line bg-bg-2 text-fg font-display rounded-1 w-20 border px-3 py-2 text-center text-[24px]"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="progress" className="lbl mb-1.5 block">
              Progress (optional)
            </label>
            <input
              type="text"
              id="progress"
              value={progress}
              onChange={(e) => setProgress(e.target.value)}
              placeholder="e.g. Q3, Set 2, HT"
              className="border-line bg-bg text-fg rounded-1 w-full border px-3 py-2"
            />
          </div>
        </div>

        <div className="mt-6 flex gap-3">
          <button type="submit" disabled={saving} className="btn btn-primary flex-1 h-[48px] text-[16px]">
            {saving ? "Updating..." : "Update Score"}
          </button>
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="border-fg-3 text-body rounded-1 h-[48px] flex-1 border font-bold"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
