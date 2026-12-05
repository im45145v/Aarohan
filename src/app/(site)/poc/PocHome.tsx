"use client";

import Image from "next/image";
import { useCallback, useState, type ChangeEvent } from "react";
import { PageTitle } from "@/components/PageTitle";
import { RequireStaff } from "@/components/RequireSession";
import { CollegeBadge, EmptyState } from "@/components/ui";
import { collegeBySlug } from "@/data/colleges";
import { useAuth } from "@/lib/auth/AuthProvider";
import { fetchColleges } from "@/lib/appwrite/data";
import { logoUploadMessage, uploadCollegeLogo } from "@/lib/appwrite/set-college-logo";
import { useResource } from "@/lib/useResource";

export function PocHome() {
  const { roles } = useAuth();
  const colleges = roles.pocSlugs.map((s) => collegeBySlug(s)?.name ?? s);
  return (
    <RequireStaff next="/poc">
      <PageTitle
        title="POC approvals"
        intro={colleges.length > 0 ? colleges.join(", ") : "All colleges (admin view)"}
      />
      {roles.pocSlugs.length === 1 ? (
        <CollegeLogoCard collegeSlug={roles.pocSlugs[0]} />
      ) : roles.isAdmin ? (
        <div className="space-y-4">
          {roles.pocSlugs.map((slug) => (
            <CollegeLogoCard key={slug} collegeSlug={slug} />
          ))}
        </div>
      ) : null}
      <div className="mt-4">
        <EmptyState title="Approvals not built yet.">
          Review your college&apos;s registrations and approve or reject them here.
        </EmptyState>
      </div>
    </RequireStaff>
  );
}

function CollegeLogoCard({ collegeSlug }: { collegeSlug: string }) {
  const college = collegeBySlug(collegeSlug);
  const collegesData = useResource(fetchColleges);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<string | null>(null);

  const logoFileId =
    collegesData.data?.find((c) => c.slug === collegeSlug)?.logoFileId ?? null;

  const handleFileChange = useCallback(
    async (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
        setError("Only PNG, JPG, and WebP images are allowed.");
        return;
      }

      if (file.size > 2 * 1024 * 1024) {
        setError("The file is too large. Maximum size is 2 MB.");
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);

      setUploading(true);
      setError("");

      try {
        await uploadCollegeLogo(collegeSlug, file);
        collegesData.reload();
        setPreview(null);
      } catch (err) {
        setError(logoUploadMessage(err));
        setPreview(null);
      } finally {
        setUploading(false);
      }
    },
    [collegeSlug, collegesData],
  );

  return (
    <div className="bg-bg-2 border-line rounded-2 border p-4">
      <h2 className="text-title font-bold mb-3">College logo</h2>
      <div className="flex items-start gap-4">
        <div className="shrink-0">
          {preview ? (
            <Image
              src={preview}
              alt="Logo preview"
              width={80}
              height={80}
              className="rounded-full object-cover"
              style={{ width: 80, height: 80 }}
            />
          ) : (
            <CollegeBadge slug={collegeSlug} logoFileId={logoFileId} size={80} />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-body text-fg-2 mb-2">
            {logoFileId
              ? `Current logo for ${college?.name ?? collegeSlug}.`
              : `No logo uploaded yet for ${college?.name ?? collegeSlug}.`}
          </p>
          <label className="btn btn-primary inline-block cursor-pointer">
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              disabled={uploading}
              className="sr-only"
            />
            {uploading ? "Uploading..." : "Upload logo"}
          </label>
          <p className="text-caption text-fg-3 mt-2">PNG, JPG, or WebP • 2 MB max</p>
          {error ? <p className="text-caption text-red-600 mt-2">{error}</p> : null}
        </div>
      </div>
    </div>
  );
}
