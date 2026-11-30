"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { vehicleIdFromSize, vehicles } from "@/data/services";
import type { GarageVehicle } from "@/lib/supabase/account";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { FormError } from "@/components/forms/parts";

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

  const sizeId = vehicleIdFromSize(vehicle?.vehicle_size) ?? "";
  const title = vehicle ? `Edit ${name(vehicle)}` : "Add a vehicle";

  return (
    <form onSubmit={onSubmit} noValidate className="acct-vform">
      <header className="acct-vform-head">
        <div><p className="acct-kicker">Garage</p><h3>{title}</h3></div>
        <button type="button" className="acct-vform-close" onClick={onDone} aria-label="Close">×</button>
      </header>

      <div className="acct-vform-row acct-vform-row-ymm">
        <Field label="Year" optional><input name="year" inputMode="numeric" maxLength={4} placeholder="2024" defaultValue={vehicle?.year ?? ""} /></Field>
        <Field label="Make"><input name="make" placeholder="Ford" required defaultValue={vehicle?.make ?? ""} /></Field>
        <Field label="Model"><input name="model" placeholder="F-150 Lightning" required defaultValue={vehicle?.model ?? ""} /></Field>
      </div>

      <fieldset className="acct-vform-group">
        <legend>Size <span>Sets your price</span></legend>
        <div className="acct-size-grid">
          {vehicles.map((v) => (
            <label key={v.id} className="acct-size">
              <input type="radio" name="size" value={v.id} defaultChecked={sizeId === v.id} required />
              <span><strong>{v.label}</strong><small>{v.hint}</small></span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="acct-vform-row">
        <Field label="Color" optional><input name="color" placeholder="White" defaultValue={vehicle?.color ?? ""} /></Field>
      </div>

      <Choice name="pet_hair" label="Pet hair" note="How much hair is in the car on a normal day" options={PET_LEVELS} value={vehicle?.pet_hair} />
      <Choice name="odor_issues" label="Odors" note="Smoke, pets, spills, anything that lingers" options={ODOR_LEVELS} value={vehicle?.odor_issues} />

      <Field label="Spots we should know about" optional>
        <textarea name="problem_areas" rows={3} placeholder="Stains, scratches, the seat that gets the most use" defaultValue={vehicle?.problem_areas ?? ""} />
      </Field>

      <label className="acct-switch">
        <input type="checkbox" name="is_primary" defaultChecked={vehicle?.is_primary} />
        <span className="acct-switch-track" aria-hidden="true" />
        <span><strong>Main vehicle</strong><small>Picked first when you book</small></span>
      </label>

      <FormError message={error} />
      <footer className="acct-vform-foot">
        <button type="button" onClick={onDone} className="acct-btn acct-btn-ghost">Cancel</button>
        <button type="submit" disabled={busy} className="acct-btn acct-btn-ink">{busy ? "Saving…" : "Save vehicle"}</button>
      </footer>
    </form>
  );
}

const PET_LEVELS = ["None", "Light", "Moderate", "Heavy"];
const ODOR_LEVELS = ["None", "Light", "Strong"];

function Field({ label, optional, children }: { label: string; optional?: boolean; children: ReactNode }) {
  return (
    <label className="acct-field">
      <span className="acct-field-label">{label}{optional && <em>Optional</em>}</span>
      {children}
    </label>
  );
}

/** Segmented choice. Keeps any value the crew typed in the Team App that isn't one of the presets. */
function Choice({ name, label, note, options, value }: { name: string; label: string; note: string; options: string[]; value?: string | null }) {
  const current = (value ?? "").trim();
  const match = options.find((o) => o.toLowerCase() === current.toLowerCase());
  const all = current && !match ? [...options, current] : options;
  const selected = match ?? (current || "");
  return (
    <fieldset className="acct-vform-group">
      <legend>{label} <span>{note}</span></legend>
      <div className="acct-seg" role="radiogroup">
        {all.map((o) => (
          <label key={o}>
            <input type="radio" name={name} value={o} defaultChecked={selected === o} />
            <span>{o}</span>
          </label>
        ))}
      </div>
    </fieldset>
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
