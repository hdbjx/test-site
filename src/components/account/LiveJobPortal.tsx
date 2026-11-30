"use client";

import { createContext, useContext, useEffect, useMemo, useState, type CSSProperties } from "react";
import { CancelJobButton } from "@/components/account/CancelJobButton";
import { site } from "@/data/site";
import { usd } from "@/lib/format";
import { supabaseBrowser } from "@/lib/supabase/browser";
import type { PortalJob, PortalVehicle, ProgressEvent } from "@/lib/client-portal";

const TZ = "America/New_York";
const CANCEL_NOTICE_MS = 24 * 3600 * 1000;
const REFRESH_MS = 15_000;

function dateTime(iso: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: TZ,
    weekday: "long",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

function timeOnly(iso: string) {
  return new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" }).format(new Date(iso));
}

function norm(value: string) {
  return value.trim().toLowerCase();
}

// Same rules as public.ed_stage_ladder (Van HQ, Team App, Live Activities).
function productionStages(serviceName: string) {
  const service = serviceName.toLowerCase();
  const hasInterior = /interior/.test(service);
  const hasExterior = /exterior/.test(service);
  if (hasInterior && hasExterior) return ["Interior", "Exterior", "Final inspection", "Done"];
  if (hasInterior) return ["Interior", "Final inspection", "Done"];
  if (hasExterior) return ["Exterior", "Final inspection", "Done"];
  if (/ceramic|coating/.test(service)) return ["Wash", "Decontamination", "Paint Correction", "Panel Prep", "Coating", "Final Inspection", "Done"];
  if (/enhancement|polish|correction/.test(service)) return ["Wash", "Decontamination", "Paint Correction", "Final Inspection", "Done"];
  return ["Interior", "Exterior", "Final inspection", "Done"];
}

function latest(events: ProgressEvent[]) {
  return [...events].sort((a, b) => Date.parse(a.at) - Date.parse(b.at)).at(-1) ?? null;
}

function roleLabel(role: string) {
  const key = role.toLowerCase();
  if (key === "admin" || key === "manager") return "Manager";
  if (key === "technician") return "Technician";
  return role ? role.charAt(0).toUpperCase() + role.slice(1) : "Technician";
}

// Ladders from the database (public.get_my_portal_stage_ladders), keyed by car
// id and job id — the same steps the crew sees, including Detail+ plan scope.
const LaddersContext = createContext<Record<string, string[]>>({});

function StageTracker({ job, vehicle }: { job: PortalJob; vehicle?: PortalVehicle }) {
  const ladders = useContext(LaddersContext);
  const travel = job.jobProgress.filter((event) => ["on the way", "arrived"].includes(norm(event.stage)));
  const production = vehicle?.progress ?? job.jobProgress.filter((event) => !["on the way", "arrived"].includes(norm(event.stage)));
  const events = [...travel, ...production];
  const reached = new Map(events.map((event) => [norm(event.stage), event]));
  const current = latest(events);
  const stages = ["Booked", "On the Way", "Arrived", ...((vehicle && ladders[vehicle.id]) || ladders[job.id] || productionStages(vehicle?.serviceName ?? job.serviceName))];
  const finished = job.status === "complete" || norm(current?.stage ?? "") === "done";
  const currentKey = finished ? "done" : norm(current?.stage ?? "booked");
  const currentIndex = Math.max(0, stages.findIndex((stage) => norm(stage) === currentKey));

  return (
    <ol className="acct-stages" style={{ "--stage-count": stages.length, "--stage-progress": currentIndex / Math.max(1, stages.length - 1) } as CSSProperties}>
      {stages.map((stage) => {
        const key = norm(stage);
        const event = reached.get(key);
        const isCurrent = key === currentKey;
        const isDone = key === "booked" ? currentKey !== "booked" : Boolean(event) && !isCurrent;
        return (
          <li key={stage} data-state={isCurrent ? "current" : isDone ? "done" : "todo"} aria-current={isCurrent ? "step" : undefined}>
            <span className="acct-stage-dot" aria-hidden="true">{isDone ? "✓" : ""}</span>
            <span className="acct-stage-name">{stage}</span>
            <span className="acct-stage-time">{isCurrent && !finished ? "Now" : event ? timeOnly(event.at) : ""}</span>
          </li>
        );
      })}
    </ol>
  );
}

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");
}

function JobCard({ job, primary }: { job: PortalJob; primary: boolean }) {
  const now = Date.now();
  const canCancel = Date.parse(job.scheduledStart) - now > CANCEL_NOTICE_MS && job.status !== "in_progress";
  const multiVehicle = job.vehicles.length > 1;
  const live = job.status === "in_progress" || job.jobProgress.length > 0 || job.vehicles.some((vehicle) => vehicle.progress.length > 0);
  const dark = primary && live;
  const statusLabel = live ? (job.status === "in_progress" ? "In progress" : latest(job.jobProgress)?.stage ?? "Booked") : "Booked";

  return (
    <article className={`acct-job${dark ? " acct-job-live" : ""}${primary ? " acct-job-primary" : ""}`}>
      <header className="acct-job-head">
        <p className="acct-job-kicker">
          {live && <span className="acct-live-dot" aria-hidden="true" />}
          {live ? "Live now" : primary ? "Next appointment" : "Upcoming"}
        </p>
        <span className="acct-job-status">{statusLabel}</span>
      </header>
      <h3>{job.serviceName}</h3>
      <dl className="acct-job-facts">
        <div><dt>When</dt><dd>{dateTime(job.scheduledStart)}</dd></div>
        <div><dt>Vehicle</dt><dd>{job.vehicle}{job.price ? ` · ${usd(Number(job.price))}` : ""}</dd></div>
        {job.address && <div><dt>Where</dt><dd>{job.address}</dd></div>}
      </dl>

      {primary && (
        multiVehicle ? (
          <div className="acct-job-vehicles">
            {job.vehicles.map((vehicle) => (
              <div key={vehicle.id} className="acct-job-vehicle">
                <p><strong>{vehicle.label}</strong><span>{vehicle.serviceName}</span></p>
                <StageTracker job={job} vehicle={vehicle} />
              </div>
            ))}
          </div>
        ) : (
          <StageTracker job={job} vehicle={job.vehicles[0]} />
        )
      )}

      {job.crew.length > 0 ? (
        <div className="acct-crew">
          <p>Your crew</p>
          <ul>
            {job.crew.map((person) => (
              <li key={person.id}><span className="acct-avatar" aria-hidden="true">{initials(person.name)}</span><span><strong>{person.name}</strong><small>{roleLabel(person.role)}</small></span></li>
            ))}
          </ul>
        </div>
      ) : primary ? (
        <p className="acct-job-note">Your technicians will show here once the crew is assigned.</p>
      ) : null}

      {primary && !live && (
        <div className="acct-prep">
          <p>Before we arrive</p>
          <ul>
            <li>Park with room to work around the vehicle.</li>
            <li>Take out valuables or paperwork you don&apos;t want moved.</li>
            <li>Leave it unlocked, or the keys where we can get them.</li>
          </ul>
        </div>
      )}

      {(canCancel || job.status !== "in_progress") && (
        <footer className="acct-job-foot">
          {canCancel ? (
            <CancelJobButton jobId={job.id} label={`${job.serviceName} on ${dateTime(job.scheduledStart)}`} />
          ) : (
            <a href={site.phone.href}>Call or text to change</a>
          )}
        </footer>
      )}
    </article>
  );
}

export function LiveJobPortal({ initialJobs, initialLoadFailed = false }: { initialJobs: PortalJob[]; initialLoadFailed?: boolean }) {
  const [jobs, setJobs] = useState(initialJobs);
  const [refreshError, setRefreshError] = useState(initialLoadFailed);
  const [ladders, setLadders] = useState<Record<string, string[]>>({});

  useEffect(() => {
    setJobs(initialJobs);
  }, [initialJobs]);

  const sorted = useMemo(
    () => [...jobs].filter((job) => job.status !== "cancelled" && job.status !== "complete").sort((a, b) => Date.parse(a.scheduledStart) - Date.parse(b.scheduledStart)),
    [jobs],
  );

  useEffect(() => {
    let active = true;
    async function refresh() {
      const [{ data, error }, ladderResult] = await Promise.all([
        supabaseBrowser().rpc("get_my_client_portal_jobs"),
        supabaseBrowser().rpc("get_my_portal_stage_ladders"),
      ]);
      if (active && !ladderResult.error && ladderResult.data) setLadders(ladderResult.data as Record<string, string[]>);
      if (!active) return;
      if (error) {
        setRefreshError(true);
        return;
      }
      setRefreshError(false);
      setJobs((data as PortalJob[]) ?? []);
    }
    void refresh();
    const timer = window.setInterval(refresh, REFRESH_MS);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  if (!sorted.length) {
    return (
      <div>
        <div className="acct-section-head"><div><p className="acct-kicker">Bookings</p><h2>Upcoming</h2></div></div>
        {refreshError ? (
          <div className="acct-empty">
            <strong>We couldn&apos;t load your bookings.</strong>
            <p>You&apos;re signed in, but the live booking feed is down. Refresh in a moment, or contact Every Detail if it keeps happening.</p>
          </div>
        ) : (
          <div className="acct-empty">
            <strong>Nothing booked right now.</strong>
            <p>Pick a service and a time and it&apos;ll show up here, with your crew and live progress on the day.</p>
            <a href="/book" className="acct-btn acct-btn-ink">Book a detail <span aria-hidden="true">↗</span></a>
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="acct-section-head">
        <div><p className="acct-kicker">Bookings</p><h2>Your detail</h2></div>
        {refreshError ? <span>Live refresh paused</span> : <span className="acct-live-label"><span className="acct-live-dot" aria-hidden="true" />Updates live</span>}
      </div>
      <LaddersContext.Provider value={ladders}>
        <div className="acct-jobs">
          {sorted.map((job, index) => <JobCard key={job.id} job={job} primary={index === 0} />)}
        </div>
      </LaddersContext.Provider>
      <p className="acct-fine">Need to reschedule? Cancel at least 24 hours ahead, or call or text {site.phone.display}.</p>
    </div>
  );
}
