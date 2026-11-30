"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { vehicleIdFromSize, vehicles } from "@/data/services";
import type { GarageVehicle } from "@/lib/supabase/account";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { FormError, SelectField, TextArea, TextField } from "@/components/forms/parts";

const name = (v: GarageVehicle) => [v.year, v.make, v.model].filter(Boolean).join(" ") || "Vehicle";
const sizeLabel = (s: string | null) => vehicles.find((v) => v.id === vehicleIdFromSize(s))?.label;

function VehicleForm({ vehicle, onDone }: { vehicle?: GarageVehicle; onDone: () => void }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const get = (k: string) => String(fd.get(k) ?? "").trim();
    const year = Number(get("year")) || null;
    if (!get("make") || !get("model") || !get("size")) return setError("Add the make, model and size.");
    setBusy(true);
    setError(null);
    const { error } = await supabaseBrowser().rpc("save_my_vehicle", {
      p_id: vehicle?.id ?? null,
      p_year: year,
      p_make: get("make"),
      p_model: get("model"),
      p_color: get("color"),
      p_vehicle_size: vehicles.find((v) => v.id === get("size"))?.label ?? null,
      p_pet_hair: get("pet_hair"),
      p_odor_issues: get("odor_issues"),
      p_problem_areas: get("problem_areas"),
      p_is_primary: fd.get("is_primary") === "on",
    });
    setBusy(false);
    if (error) return setError("Couldn't save that vehicle. Try again.");
    onDone();
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} noValidate className="acct-car-form space-y-5">
      <div className="grid grid-cols-[5.5rem_1fr] gap-3 sm:grid-cols-[6.5rem_1fr_1fr]">
        <TextField label="Year" name="year" inputMode="numeric" maxLength={4} optional defaultValue={vehicle?.year ?? ""} />
        <TextField label="Make" name="make" defaultValue={vehicle?.make ?? ""} />
        <div className="col-span-2 sm:col-span-1">
          <TextField label="Model" name="model" defaultValue={vehicle?.model ?? ""} />
        </div>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField label="Size" name="size" defaultValue={vehicleIdFromSize(vehicle?.vehicle_size) ?? ""} hint="Sets your price.">
          <option value="" disabled>
            Choose one
          </option>
          {vehicles.map((v) => (
            <option key={v.id} value={v.id}>
              {v.label} ({v.hint.toLowerCase()})
            </option>
          ))}
        </SelectField>
        <TextField label="Color" name="color" optional defaultValue={vehicle?.color ?? ""} />
      </div>
      <TextField label="Pets in the car?" name="pet_hair" optional defaultValue={vehicle?.pet_hair ?? ""} hint="e.g. golden retriever, rides in the back" />
      <TextField label="Any odors?" name="odor_issues" optional defaultValue={vehicle?.odor_issues ?? ""} />
      <TextArea label="Spots we should know about" name="problem_areas" optional defaultValue={vehicle?.problem_areas ?? ""} hint="Stains, scratches, a seat that gets the most use." />
      <label className="flex items-center gap-3">
        <input type="checkbox" name="is_primary" defaultChecked={vehicle?.is_primary} className="h-5 w-5 accent-[var(--color-red)]" />
        <span>Main vehicle (selected first when you book)</span>
      </label>
      <FormError message={error} />
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={busy} className="btn btn-primary btn-sm disabled:opacity-60">
          {busy ? "Saving…" : "Save vehicle"}
        </button>
        <button type="button" onClick={onDone} className="btn btn-secondary btn-sm">
          Cancel
        </button>
      </div>
    </form>
  );
}

export function VehicleManager({ garage }: { garage: GarageVehicle[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | "new" | null>(garage.length === 0 ? "new" : null);
  const [error, setError] = useState<string | null>(null);

  async function remove(v: GarageVehicle) {
    if (!confirm(`Remove ${name(v)}?`)) return;
    setError(null);
    const { error } = await supabaseBrowser().rpc("delete_my_vehicle", { p_id: v.id });
    if (error) {
      setError(error.message.includes("vehicle_has_history") ? `${name(v)} has service history with us, so we keep it on file. Call us if it's no longer yours.` : "Couldn't remove that vehicle.");
      return;
    }
    router.refresh();
  }

  return (
    <div>
      <ul className="acct-garage">
        {garage.map((v) => (
          <li key={v.id} className={editing === v.id ? "acct-garage-editing" : undefined}>
            {editing === v.id ? (
              <VehicleForm vehicle={v} onDone={() => setEditing(null)} />
            ) : (
              <article className="acct-car">
                <div className="acct-car-top">
                  <p className="acct-car-year">{v.year ?? "—"}</p>
                  <div className="acct-car-tags">
                    {v.is_primary && <span>Main</span>}
                    {v.ceramic_installed && <span>Ceramic</span>}
                  </div>
                </div>
                <h3>{[v.make, v.model].filter(Boolean).join(" ") || name(v)}</h3>
                <p className="acct-car-sub">{[v.color, sizeLabel(v.vehicle_size) ?? "Size not set"].filter(Boolean).join(" · ")}</p>
                {v.recommended_next && <p className="acct-car-rec"><span>Tech recommends next</span>{recommendedLabel(v.recommended_next)}</p>}
                <div className="acct-car-actions">
                  <button type="button" onClick={() => setEditing(v.id)}>Edit</button>
                  <button type="button" onClick={() => remove(v)}>Remove</button>
                </div>
              </article>
            )}
          </li>
        ))}
        {editing !== "new" && (
          <li>
            <button type="button" onClick={() => setEditing("new")} className="acct-car-add">
              <span aria-hidden="true">+</span>
              Add a vehicle
            </button>
          </li>
        )}
      </ul>
      <FormError message={error} />
      {editing === "new" && <VehicleForm onDone={() => setEditing(null)} />}
    </div>
  );
}

/** Techs store the next service as an id or free text; show the service name when it's an id. */
function recommendedLabel(value: string) {
  const key = value.toLowerCase().replace(/[^a-z]/g, "");
  if (key === "maintenance") return "Maintenance Detail";
  if (key === "premium") return "Premium Detail";
  if (key === "factoryreset") return "Factory Reset";
  return value;
}
