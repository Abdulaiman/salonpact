"use client";

import React from "react";
import {
  Accessibility,
  CheckCircle2,
  Flame,
  Lock,
  MapPin,
  ShieldAlert,
  Sparkles,
  Unlock,
  Weight,
} from "lucide-react";
import {
  ArtworkDiagnostics,
  ArtworkRecord,
  extractConsignment,
  mmToInchesStr,
  ParsedPlacement,
} from "@/lib/photometry";
import { CANONICAL_NORTH_WALL } from "@/lib/canonical-snapshot";
import { PERSONA_SPECS, PersonaId } from "@/lib/amplify-client";

interface SelectedArtworkPanelProps {
  artwork: ArtworkRecord | null;
  placement: ParsedPlacement | null;
  diagnostics: ArtworkDiagnostics | null;
  activePersona: PersonaId;
  onQuickFixSingleArtwork: () => void;
}

function formatUsd(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

export function SelectedArtworkPanel({
  artwork,
  placement,
  diagnostics,
  activePersona,
  onQuickFixSingleArtwork,
}: SelectedArtworkPanelProps) {
  if (!artwork) {
    return (
      <div className="surface-card rounded-2xl p-5 text-xs">
        Click any framed artwork on the wall blueprint above to inspect its
        spotlight fade budget, wheelchair sightline height, and PostgreSQL 17
        RLS consignment record.
      </div>
    );
  }

  const consignment = extractConsignment(artwork);
  const personaInfo =
    activePersona === "custom"
      ? {
          shortLabel: "Custom Better Auth User",
          pgRole: "authenticated",
        }
      : PERSONA_SPECS[activePersona];

  const hasAnyHazard = Boolean(diagnostics && !diagnostics.isAllSafe);

  const touchesWallStud = placement
    ? CANONICAL_NORTH_WALL.stud_spans.some(
        ([sx0, sx1]) => placement.x0 < sx1 && sx0 < placement.x1
      )
    : false;

  const luxRatioPct = diagnostics
    ? Math.min(100, Math.round((diagnostics.pointLux / artwork.max_lux) * 100))
    : 0;
  const doseRatioPct = diagnostics
    ? Math.min(
        100,
        Math.round(
          (diagnostics.projectedTotalYtdLuxHrs / artwork.annual_lux_hr_cap) *
            100
        )
      )
    : 0;

  return (
    <div className="surface-card rounded-2xl p-4 sm:p-5 flex flex-col gap-4">
      {/* Selected Artwork Header + Plate Preview */}
      <div className="flex items-start gap-3.5">
        <div
          className="w-20 h-24 rounded-xl overflow-hidden border shrink-0 p-1.5"
          style={{
            backgroundColor: "var(--bg-surface-subtle)",
            borderColor: "var(--border-strong)",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={artwork.plate_asset}
            alt={artwork.title}
            className="w-full h-full object-cover rounded-md"
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap mb-1">
            <span
              className="text-[10px] font-mono-tabular font-semibold px-2 py-0.5 rounded-md border"
              style={{
                backgroundColor: "var(--bg-surface-subtle)",
                borderColor: "var(--border-subtle)",
              }}
            >
              {artwork.id.toUpperCase()}
            </span>
            <span
              className="text-[10px] font-semibold px-2 py-0.5 rounded-md"
              style={{
                backgroundColor:
                  artwork.iso_sensitivity_tier === 1
                    ? "var(--warn-bg)"
                    : "var(--accent-soft)",
                color:
                  artwork.iso_sensitivity_tier === 1
                    ? "var(--warn-fg)"
                    : "var(--accent-primary)",
              }}
            >
              {artwork.iso_sensitivity_tier === 1
                ? "Fragile Paper / Dye (Max 45–50 Lux)"
                : artwork.iso_sensitivity_tier === 2
                  ? "Moderate Tempera (Max 150 Lux)"
                  : "Sturdy Oil / Bronze (Max 200–300 Lux)"}
            </span>
          </div>

          <h3 className="font-editorial text-xl font-bold leading-snug">
            {artwork.title}
          </h3>
          <p
            className="text-xs font-medium"
            style={{ color: "var(--text-secondary)" }}
          >
            {artwork.public_attribution}
          </p>
          <p
            className="text-[11px] mt-0.5"
            style={{ color: "var(--text-muted)" }}
          >
            {artwork.medium_class} • {artwork.width_mm}×{artwork.height_mm}mm (
            {mmToInchesStr(artwork.width_mm)} ×{" "}
            {mmToInchesStr(artwork.height_mm)}) • {artwork.weight_kg} kg
          </p>
        </div>
      </div>

      {/* Plain-English Quick-Fix Action When Selected Artwork Has a Hazard */}
      {hasAnyHazard && (
        <div
          className="p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2.5"
          style={{
            backgroundColor: "var(--hazard-bg)",
            borderColor: "var(--hazard-border)",
            color: "var(--hazard-fg)",
          }}
        >
          <div className="text-xs">
            <div className="font-bold flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>Physical Damage &amp; Accessibility Alert Detected</span>
            </div>
            <p className="text-[11px] opacity-90 mt-0.5">
              Dim overlapping spotlights &amp; lower frame center to the 49.2&quot;
              wheelchair-friendly rail in 1 click.
            </p>
          </div>
          <button
            type="button"
            onClick={onQuickFixSingleArtwork}
            className="px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
            style={{
              backgroundColor: "#be123c",
              color: "#ffffff",
            }}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Dim Lights &amp; Lower Frame</span>
          </button>
        </div>
      )}

      {/* Physical Room Safety Meters (Light Fade + Wheelchair Sightline + Wall Stud) */}
      {placement && diagnostics && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {/* Spotlight Fade Meter */}
          <div className="surface-subtle rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold flex items-center gap-1.5">
                <Flame
                  className="w-3.5 h-3.5"
                  style={{
                    color: diagnostics.isPeakLuxBreach
                      ? "var(--hazard-fg)"
                      : "var(--safe-fg)",
                  }}
                />
                <span>Spotlight Brightness</span>
              </span>
              <span
                className="font-mono-tabular font-bold"
                style={{
                  color: diagnostics.isPeakLuxBreach
                    ? "var(--hazard-fg)"
                    : "var(--safe-fg)",
                }}
              >
                {diagnostics.pointLux} / {artwork.max_lux} Lux
              </span>
            </div>

            <div
              className="w-full h-2 rounded-full overflow-hidden"
              style={{ backgroundColor: "var(--bg-elevated)" }}
            >
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${luxRatioPct}%`,
                  backgroundColor: diagnostics.isPeakLuxBreach
                    ? "var(--hazard-fg)"
                    : "var(--safe-fg)",
                }}
              />
            </div>

            <div
              className="text-[11px] flex items-center justify-between"
              style={{ color: "var(--text-secondary)" }}
            >
              <span>46-Day Show Dose:</span>
              <span
                className="font-mono-tabular font-semibold"
                style={{
                  color: diagnostics.isAnnualDoseBreach
                    ? "var(--hazard-fg)"
                    : "var(--text-primary)",
                }}
              >
                {diagnostics.projectedTotalYtdLuxHrs.toLocaleString()} /{" "}
                {artwork.annual_lux_hr_cap.toLocaleString()} lx·h ({doseRatioPct}
                %)
              </span>
            </div>
            <p
              className="text-[10px]"
              style={{ color: "var(--text-muted)" }}
            >
              Standard: CIE 157:2004 / ISO 11799 museum paper preservation
            </p>
          </div>

          {/* Wheelchair & Standing Sightline Meter */}
          <div className="surface-subtle rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold flex items-center gap-1.5">
                <Accessibility
                  className="w-3.5 h-3.5"
                  style={{
                    color: diagnostics.isWheelchairHighBreach
                      ? "var(--warn-fg)"
                      : "var(--safe-fg)",
                  }}
                />
                <span>Wheelchair Sightline</span>
              </span>
              <span
                className="font-mono-tabular font-bold"
                style={{
                  color: diagnostics.isWheelchairHighBreach
                    ? "var(--warn-fg)"
                    : "var(--safe-fg)",
                }}
              >
                {mmToInchesStr(placement.centerY)} ({Math.round(placement.centerY)}
                mm)
              </span>
            </div>

            <div
              className="text-[11px]"
              style={{ color: "var(--text-secondary)" }}
            >
              {diagnostics.isWheelchairHighBreach ? (
                <span>
                  Hung <strong>{diagnostics.inchesAboveWheelchairZone}&quot;</strong>{" "}
                  above comfortable seated eye zone (causes neck strain &amp;
                  glass glare).
                </span>
              ) : (
                <span className="flex items-center gap-1">
                  <CheckCircle2
                    className="w-3.5 h-3.5 shrink-0"
                    style={{ color: "var(--safe-fg)" }}
                  />
                  <span>
                    Comfortable for both 43&quot; seated wheelchair &amp; 57&quot;
                    standing visitors.
                  </span>
                </span>
              )}
            </div>

            <div
              className="text-[10px] flex items-center gap-1.5 pt-0.5"
              style={{ color: "var(--text-muted)" }}
            >
              <Weight className="w-3 h-3 shrink-0" />
              <span>
                {artwork.weight_kg >= 10
                  ? touchesWallStud
                    ? `Heavy (${artwork.weight_kg} kg) — Anchored into Wall Stud ✓`
                    : `Heavy (${artwork.weight_kg} kg) — Needs Toggle Bolt or Stud!`
                  : `Light frame (${artwork.weight_kg} kg) — Standard D-ring picture hook`}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* LIVE POSTGRESQL 17 ROW-LEVEL SECURITY (RLS) SEALED CONSIGNMENT CARD */}
      <div
        className="rounded-xl p-3.5 border transition-colors"
        style={
          consignment
            ? {
                backgroundColor: "var(--safe-bg)",
                borderColor: "var(--safe-border)",
              }
            : {
                backgroundColor: "var(--bg-surface-subtle)",
                borderColor: "var(--border-strong)",
              }
        }
      >
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5 text-xs font-bold">
            {consignment ? (
              <>
                <Unlock
                  className="w-4 h-4"
                  style={{ color: "var(--safe-fg)" }}
                />
                <span style={{ color: "var(--safe-fg)" }}>
                  Sealed Collector &amp; Price Vault: UNLOCKED
                </span>
              </>
            ) : (
              <>
                <Lock
                  className="w-4 h-4"
                  style={{ color: "var(--accent-primary)" }}
                />
                <span>
                  Sealed Collector &amp; Price Vault: SCRUBBED TO{" "}
                  <code>null</code>
                </span>
              </>
            )}
          </div>
          <span
            className="text-[10px] font-mono-tabular px-2 py-0.5 rounded-md border"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-secondary)",
            }}
          >
            Role: {personaInfo.shortLabel} ({personaInfo.pgRole})
          </span>
        </div>

        {consignment ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <div>
              <div
                className="text-[10px] uppercase tracking-wider font-semibold"
                style={{ color: "var(--text-muted)" }}
              >
                Legal Artist / Lender Identity
              </div>
              <div className="font-semibold mt-0.5">
                {consignment.artist_legal_name}
              </div>
              <div
                className="text-[11px] flex items-center gap-1 mt-0.5"
                style={{ color: "var(--text-secondary)" }}
              >
                <MapPin className="w-3 h-3 shrink-0" />
                <span className="truncate">{consignment.lender_address}</span>
              </div>
            </div>

            <div className="sm:text-right">
              <div
                className="text-[10px] uppercase tracking-wider font-semibold"
                style={{ color: "var(--text-muted)" }}
              >
                Secret Reserve / Insurance Value
              </div>
              <div className="font-mono-tabular text-base font-bold mt-0.5">
                {formatUsd(consignment.reserve_price_cents)}{" "}
                <span
                  className="text-xs font-normal"
                  style={{ color: "var(--text-secondary)" }}
                >
                  reserve
                </span>
              </div>
              <div
                className="text-[11px] font-mono-tabular"
                style={{ color: "var(--text-secondary)" }}
              >
                Insured at {formatUsd(consignment.insurance_appraisal_cents)} •{" "}
                {Math.round(consignment.coop_split_bp / 100)}% artist split
              </div>
            </div>
          </div>
        ) : (
          <div
            className="text-xs leading-relaxed"
            style={{ color: "var(--text-secondary)" }}
          >
            PostgreSQL 17 Row-Level Security on{" "}
            <code>public.artwork_sealed_consignment</code> returned{" "}
            <strong>0 rows</strong> (<code>null</code> lateral join over{" "}
            <code>/rest/artworks</code>).{" "}
            {activePersona === "juror"
              ? "As Blind Judge #2, you cannot see who painted this work or its minimum price — guaranteeing 100% unbiased contest scoring."
              : activePersona === "artist"
                ? "As Artist Maya Lin-Chen, you can only read your own $18,500 consignment on ART-013 (click ART-013 on the wall to see it unlock!)."
                : "Public QR visitors never receive private collector home addresses or insurance valuations over the network."}
          </div>
        )}
      </div>
    </div>
  );
}
