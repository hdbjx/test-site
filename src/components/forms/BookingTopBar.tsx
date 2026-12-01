"use client";

import Image from "next/image";
import { site } from "@/data/site";
import { siteVehicleLabel, useVehicle } from "@/components/vehicle/VehicleContext";

export const BOOKING_STAGES = ["Detail", "Car", "Schedule", "Confirm"] as const;
const MOBILE_LABELS = ["Your detail", "Your vehicle", "Time + place", "Confirm"];

/** Compact funnel header: logo, title, text-us link, and a 4-stage progress rail. */
export function BookingTopBar({ stage = -1, onStage }: { stage?: number; onStage?: (stage: number) => void }) {
  const { vehicle, openPicker } = useVehicle();
  const showProgress = stage >= 0;
  return (
    <div className="bk-top">
      <a href="#booking-main" className="bk-skip">Skip to booking</a>
      <div className="bk-top-row">
        <a href="/" className="bk-top-logo" aria-label="Every Detail home" data-no-transition="true">
          <Image src="/brand/every-detail-logo.png" alt="Every Detail" width={120} height={120} priority />
        </a>
        <p className="bk-top-title">Book your detail</p>
        <div className="bk-top-actions">
          <button type="button" className="bk-top-vehicle" onClick={openPicker}>{vehicle ? siteVehicleLabel(vehicle) : "+ Vehicle"}</button>
          <a href={site.phone.sms} className="bk-top-help">
            <span className="bk-top-help-long">Need help? </span>Text us <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
      {showProgress && (
        <>
          <ol className="bk-progress" aria-label="Booking progress">
            {BOOKING_STAGES.map((label, index) => (
              <li
                key={label}
                className={index === stage ? "is-current" : index < stage ? "is-done" : ""}
                aria-current={index === stage ? "step" : undefined}
              >
                {onStage && index < stage ? (
                  <button type="button" className="bk-progress-btn" onClick={() => onStage(index)} aria-label={`Back to step ${index + 1}, ${label}`}>
                    <b>{index + 1}</b> {label}
                  </button>
                ) : (
                  <><b>{index + 1}</b> {label}</>
                )}
              </li>
            ))}
          </ol>
          <div className="bk-progress-mobile">
            <p>
              {onStage && stage > 0 && (
                <button type="button" className="bk-progress-back" onClick={() => onStage(stage - 1)}>← Back</button>
              )}
              <em>Step {stage + 1} of {BOOKING_STAGES.length} · {MOBILE_LABELS[stage]}</em>
            </p>
            <div className="bk-progress-segs">
              {BOOKING_STAGES.map((label, index) => (
                <button
                  key={label}
                  type="button"
                  className={index <= stage ? "is-on" : ""}
                  disabled={!onStage || index >= stage}
                  onClick={() => onStage?.(index)}
                  aria-label={`Step ${index + 1}, ${label}`}
                />
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
