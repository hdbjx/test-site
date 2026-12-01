"use client";

import { useRef, useState } from "react";
import { MAX_BOOKING_PHOTOS } from "@/lib/booking-photos";

export type BookingPhoto = { path: string; preview: string };

/** Interior photo upload, required for Maintenance bookings. */
export function BookingPhotoField({
  photos,
  onChange,
  invalid = false,
  onSwitchToPremium,
}: {
  photos: BookingPhoto[];
  onChange: (photos: BookingPhoto[]) => void;
  invalid?: boolean;
  onSwitchToPremium?: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    setBusy(true);
    const next = [...photos];
    for (const file of Array.from(files).slice(0, MAX_BOOKING_PHOTOS - photos.length)) {
      const body = new FormData();
      body.append("photo", file);
      try {
        const res = await fetch("/api/book/photo", { method: "POST", body });
        const json = (await res.json().catch(() => ({}))) as { ok?: boolean; path?: string; error?: string };
        if (!res.ok || !json.ok || !json.path) throw new Error(json.error || "That photo didn't upload. Try again.");
        next.push({ path: json.path, preview: URL.createObjectURL(file) });
      } catch (uploadError) {
        setError(uploadError instanceof Error ? uploadError.message : "That photo didn't upload. Try again.");
        break;
      }
    }
    onChange(next);
    setBusy(false);
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className={`bk-photo ${invalid && photos.length === 0 ? "is-bad" : ""}`}>
      <div className="bk-photo-copy">
        <strong>Add a photo of the interior</strong>
        <p>
          Maintenance is for cars that are already in good shape. A quick photo of the front seats and floor lets us confirm it&rsquo;s the right
          fit, so you don&rsquo;t pay for a detail that can&rsquo;t get it where you want it.
        </p>
      </div>
      <div className="bk-photo-row">
        {photos.map((photo, i) => (
          <span key={photo.path} className="bk-photo-thumb">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.preview} alt={`Interior photo ${i + 1}`} />
            <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => onChange(photos.filter((p) => p.path !== photo.path))}>×</button>
          </span>
        ))}
        {photos.length < MAX_BOOKING_PHOTOS && (
          <label className="bk-photo-add">
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => void upload(e.target.files)}
              disabled={busy}
            />
            <span>{busy ? "Uploading…" : photos.length ? "+ Add another" : "+ Take or choose a photo"}</span>
          </label>
        )}
      </div>
      {error && <p className="bk-photo-error" role="alert">{error}</p>}
      {onSwitchToPremium && (
        <p className="bk-photo-alt">
          No photo handy? <button type="button" onClick={onSwitchToPremium}>Book Premium instead</button>, no photo needed.
        </p>
      )}
    </div>
  );
}
