"use client";

import { useState } from "react";
import { Plus, Pencil, Trash2, MapPin } from "lucide-react";
import { VENUE_CATEGORIES, categorySingular } from "@/data/venues";
import { fetchVenues } from "@/lib/appwrite/data";
import { createVenue, updateVenue, deleteVenue } from "@/lib/appwrite/admin";
import type { VenueRow } from "@/lib/appwrite/types";
import { useResource } from "@/lib/useResource";
import { SlashLoader } from "@/components/SlashLoader";
import { EmptyState } from "@/components/ui";

type ViewMode = "list" | "edit";

export function AdminVenues() {
  const venues = useResource(fetchVenues);
  const [mode, setMode] = useState<ViewMode>("list");
  const [editing, setEditing] = useState<VenueRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleEdit = (venue: VenueRow) => {
    setEditing(venue);
    setMode("edit");
    setError(null);
  };

  const handleDelete = async (venue: VenueRow) => {
    if (!confirm(`Delete venue: ${venue.name}?`)) return;
    setSaving(true);
    setError(null);
    try {
      await deleteVenue(venue.$id);
      venues.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setMode("list");
    setEditing(null);
    setError(null);
  };

  if (venues.loading) return <SlashLoader label="Loading venues" />;
  if (venues.error) return <EmptyState title="Venues failed to load">{String(venues.error)}</EmptyState>;

  if (mode === "edit") {
    return (
      <VenueForm
        venue={editing}
        onSave={async (data) => {
          setSaving(true);
          setError(null);
          try {
            if (editing) {
              await updateVenue(editing.$id, data);
            } else {
              await createVenue(data);
            }
            venues.reload();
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

  const venueList = venues.data ?? [];

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-bold text-[20px]">Manage Venues</h2>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setMode("edit");
          }}
          className="btn btn-primary flex h-[42px] items-center gap-2 px-4"
        >
          <Plus size={20} />
          Add Venue
        </button>
      </div>

      {venueList.length === 0 ? (
        <EmptyState title="No venues yet">Add your first venue to get started.</EmptyState>
      ) : (
        <div className="space-y-2">
          {venueList.map((venue) => (
            <VenueCard key={venue.$id} venue={venue} onEdit={() => handleEdit(venue)} onDelete={() => handleDelete(venue)} />
          ))}
        </div>
      )}
    </div>
  );
}

function VenueCard({
  venue,
  onEdit,
  onDelete,
}: {
  venue: VenueRow;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="bg-bg-2 border-line rounded-2 border p-3">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="mb-1 flex items-center gap-2">
            <span className="text-body font-bold">{venue.name}</span>
            <span className="text-caption text-fg-3 rounded-1 border-line border px-2 py-0.5 font-bold">
              {categorySingular(venue.category)}
            </span>
          </div>
          {venue.sport ? <p className="text-fg-3 text-caption">{venue.sport}</p> : null}
          <div className="text-fg-3 text-caption mt-1 flex flex-wrap gap-x-3 gap-y-1">
            {venue.mapX != null && venue.mapY != null ? (
              <span className="flex items-center gap-1">
                <MapPin size={14} />
                Map: {venue.mapX.toFixed(0)}%, {venue.mapY.toFixed(0)}%
              </span>
            ) : null}
            {venue.mapsUrl ? (
              <a href={venue.mapsUrl} target="_blank" rel="noopener noreferrer" className="underline">
                Directions ↗
              </a>
            ) : null}
          </div>
        </div>
        <div className="flex gap-2">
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
    </div>
  );
}

function VenueForm({
  venue,
  onSave,
  onCancel,
  saving,
  error,
}: {
  venue: VenueRow | null;
  onSave: (data: {
    name: string;
    category: string;
    sport?: string;
    slug: string;
    mapX?: number | null;
    mapY?: number | null;
    mapsUrl?: string;
  }) => Promise<void>;
  onCancel: () => void;
  saving: boolean;
  error: string | null;
}) {
  const [name, setName] = useState(venue?.name ?? "");
  const [category, setCategory] = useState(venue?.category ?? VENUE_CATEGORIES[0].id);
  const [sport, setSport] = useState(venue?.sport ?? "");
  const [slug, setSlug] = useState(venue?.slug ?? "");
  const [mapX, setMapX] = useState<string>(venue?.mapX?.toString() ?? "");
  const [mapY, setMapY] = useState<string>(venue?.mapY?.toString() ?? "");
  const [mapsUrl, setMapsUrl] = useState(venue?.mapsUrl ?? "");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      name,
      category,
      sport: sport || undefined,
      slug,
      mapX: mapX ? Number(mapX) : null,
      mapY: mapY ? Number(mapY) : null,
      mapsUrl: mapsUrl || undefined,
    });
  };

  const handleNameChange = (newName: string) => {
    setName(newName);
    if (!venue) {
      const autoSlug = newName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
      setSlug(autoSlug);
    }
  };

  return (
    <div>
      <h2 className="mb-4 font-bold text-[20px]">{venue ? "Edit Venue" : "Add Venue"}</h2>
      <form onSubmit={handleSubmit} className="bg-bg-2 border-line rounded-2 border p-4">
        {error ? (
          <div className="bg-red/10 text-red border-red mb-4 rounded-1 border p-3 text-sm">{error}</div>
        ) : null}

        <div className="space-y-4">
          <div>
            <label htmlFor="name" className="lbl mb-1.5 block">
              Venue Name
            </label>
            <input
              type="text"
              id="name"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Indoor Hall"
              className="border-line bg-bg text-fg rounded-1 w-full border px-3 py-2"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="category" className="lbl mb-1.5 block">
                Category
              </label>
              <select
                id="category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="border-line bg-bg text-fg rounded-1 w-full border px-3 py-2"
                required
              >
                {VENUE_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.singular}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="slug" className="lbl mb-1.5 block">
                Slug
              </label>
              <input
                type="text"
                id="slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="indoor-hall"
                pattern="[a-z0-9-]+"
                className="border-line bg-bg text-fg rounded-1 w-full border px-3 py-2"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="sport" className="lbl mb-1.5 block">
              Sports (optional)
            </label>
            <input
              type="text"
              id="sport"
              value={sport}
              onChange={(e) => setSport(e.target.value)}
              placeholder="e.g. Badminton, Table Tennis"
              className="border-line bg-bg text-fg rounded-1 w-full border px-3 py-2"
            />
            <p className="text-fg-3 text-caption mt-1">Comma-separated list of sports hosted here</p>
          </div>

          <fieldset className="border-line rounded-1 border p-3">
            <legend className="lbl px-2">Map Position (optional)</legend>
            <div className="mt-2 grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="mapX" className="lbl mb-1.5 block text-xs">
                  X Position (0-100%)
                </label>
                <input
                  type="number"
                  id="mapX"
                  value={mapX}
                  onChange={(e) => setMapX(e.target.value)}
                  min="0"
                  max="100"
                  step="0.1"
                  placeholder="50"
                  className="border-line bg-bg text-fg rounded-1 w-full border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="mapY" className="lbl mb-1.5 block text-xs">
                  Y Position (0-100%)
                </label>
                <input
                  type="number"
                  id="mapY"
                  value={mapY}
                  onChange={(e) => setMapY(e.target.value)}
                  min="0"
                  max="100"
                  step="0.1"
                  placeholder="50"
                  className="border-line bg-bg text-fg rounded-1 w-full border px-3 py-2 text-sm"
                />
              </div>
            </div>
          </fieldset>

          <div>
            <label htmlFor="mapsUrl" className="lbl mb-1.5 block">
              Directions URL (optional)
            </label>
            <input
              type="url"
              id="mapsUrl"
              value={mapsUrl}
              onChange={(e) => setMapsUrl(e.target.value)}
              placeholder="https://maps.google.com/..."
              className="border-line bg-bg text-fg rounded-1 w-full border px-3 py-2"
            />
            <p className="text-fg-3 text-caption mt-1">Google Maps or similar link for directions</p>
          </div>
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
