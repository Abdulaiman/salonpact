"use client";

import React, { useState } from "react";
import {
  Accessibility,
  CheckCircle2,
  Clock,
  Eye,
  Flame,
  Lock,
  MapPin,
  Sparkles,
  Unlock,
  X,
} from "lucide-react";
import {
  ArtworkDiagnostics,
  ArtworkRecord,
  extractConsignment,
  mmToInchesStr,
  ParsedPlacement,
} from "@/lib/photometry";
import { PersonaId } from "@/lib/amplify-client";
import {
  computePaperBleach,
  describeFrameMaterial,
  formatCatalogueNo,
  formatUsdFromCents,
  resolveFrameStyle,
} from "@/lib/curatorial-formatting";

interface ArtworkCompanionDrawerProps {
  isOpen: boolean;
  artwork: ArtworkRecord | null;
  placement: ParsedPlacement | null;
  diagnostics: ArtworkDiagnostics | null;
  activePersona: PersonaId;
  onClose: () => void;
  onQuickFixArtwork: (artworkId: string) => void;
  onOpenVisitorPov: (
    artworkId: string,
    mode: "wheelchair" | "standing"
  ) => void;
  onOpenProofDrawer: () => void;
}

const TIMELAPSE_STOPS = [
  { label: "Today", slider: 0, years: 0 },
  { label: "1 Show (6 Wks)", slider: 33, years: 0.18 },
  { label: "1 Year", slider: 67, years: 1.0 },
  { label: "5 Years", slider: 100, years: 5.0 },
];

function sliderToYears(val: number): number {
  if (val <= 0) return 0;
  if (val <= 33) return (val / 33) * 0.18;
  if (val <= 67) return 0.18 + ((val - 33) / 34) * 0.82;
  return 1.0 + ((val - 67) / 33) * 4.0;
}

export function ArtworkCompanionDrawer({
  isOpen,
  artwork,
  placement,
  diagnostics,
  activePersona,
  onClose,
  onQuickFixArtwork,
  onOpenVisitorPov,
  onOpenProofDrawer,
}: ArtworkCompanionDrawerProps) {
  const [exposureSlider, setExposureSlider] = useState<number>(33);

  if (!isOpen || !artwork) return null;

  const consignment = extractConsignment(artwork);
  const frameStyle = resolveFrameStyle(artwork);
  const pointLux = diagnostics?.pointLux ?? 42;
  const yearsEq = sliderToYears(exposureSlider);

  const currentExposure = computePaperBleach(pointLux, artwork, yearsEq, false);
  const conservationExposure = computePaperBleach(
    Math.min(38, artwork.max_lux),
    artwork,
    yearsEq,
    true
  );

  const hasRoomIssue = Boolean(diagnostics && !diagnostics.isAllSafe);

  return (
    <div className="no-print fixed inset-0 z-40 pointer-events-none flex justify-end">
      {/* Subtle click-away backdrop on mobile/tablet */}
      <div
        onClick={onClose}
        className="pointer-events-auto fixed inset-0 bg-black/20 sm:bg-transparent"
      />

      <aside
        aria-label="Artwork Curatorial Placard"
        className="surface-card pointer-events-auto relative z-10 w-full sm:w-[430px] h-full sm:mt-14 sm:h-[calc(100dvh-56px)] overflow-y-auto p-5 pb-24 border-l space-y-5 animate-velvet-enter"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        {/* Top Placard Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span
                className="font-editorial italic text-base font-semibold"
                style={{ color: "var(--accent-brass)" }}
              >
                {formatCatalogueNo(artwork.id)}
              </span>
              <span className="type-section-eyebrow">
                · Curatorial Dossier
              </span>
            </div>
            <h2 className="type-artwork-title mt-1">{artwork.title}</h2>
            <p className="type-artist-italic mt-0.5">
              {artwork.public_attribution}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close curatorial placard"
            className="p-1.5 rounded-full border cursor-pointer hover:opacity-75 shrink-0"
            style={{
              backgroundColor: "var(--bg-surface-subtle)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Material, Dimensions & Pigment Swatches */}
        <div className="surface-subtle rounded-2xl p-3.5 flex items-center gap-3.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={artwork.plate_asset}
            alt={artwork.title}
            className="w-16 h-20 object-cover rounded-lg border shrink-0"
            style={{ borderColor: "var(--border-strong)" }}
          />
          <div className="min-w-0 space-y-1 text-xs">
            <div className="font-medium leading-snug">
              {artwork.medium_class}
            </div>
            <div
              className="text-[11px]"
              style={{ color: "var(--text-secondary)" }}
            >
              {describeFrameMaterial(frameStyle)}
            </div>
            <div className="flex items-center gap-2 pt-0.5">
              <span
                className="type-caliper-mono text-[11px]"
                style={{ color: "var(--text-muted)" }}
              >
                {mmToInchesStr(artwork.width_mm)} ×{" "}
                {mmToInchesStr(artwork.height_mm)} · {artwork.weight_kg} kg
              </span>
              <div className="flex items-center gap-1 ml-auto">
                {artwork.palette_hex.map((hex, i) => (
                  <span
                    key={`${hex}-${i}`}
                    className="w-3.5 h-3.5 rounded-full border"
                    style={{
                      backgroundColor: hex,
                      borderColor: "var(--border-strong)",
                    }}
                    title={hex}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Action Strip: Visitor POV + 1-Click Soften */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenVisitorPov(artwork.id, "wheelchair")}
            className="flex-1 py-2 px-3 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-90"
            style={{
              backgroundColor: "var(--bg-surface-subtle)",
              borderColor: "var(--border-strong)",
            }}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>See Through Visitor Eyes</span>
          </button>

          {hasRoomIssue && (
            <button
              type="button"
              onClick={() => onQuickFixArtwork(artwork.id)}
              className="flex-1 py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              style={{
                backgroundColor: "var(--accent-primary)",
                color: "var(--accent-primary-fg)",
              }}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Soften &amp; Settle</span>
            </button>
          )}
        </div>

        {/* INTERACTIVE PAPER-FADE TIME-LAPSE SIMULATION */}
        <div className="surface-subtle rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Clock
                className="w-3.5 h-3.5"
                style={{ color: "var(--accent-brass)" }}
              />
              <span className="type-section-eyebrow">
                Interactive Light-Fade Time-Lapse
              </span>
            </div>
            <span className="type-caliper-mono text-[11px] font-semibold">
              {yearsEq === 0
                ? "Opening Day"
                : yearsEq < 0.5
                  ? "After 6-Week Show"
                  : `${yearsEq.toFixed(1)} Years Exposed`}
            </span>
          </div>

          {/* Split Visual Plate Comparison: Current Wall Light (Left) vs Gentle 38 lx Conservation (Right) */}
          <div className="grid grid-cols-2 gap-2.5">
            {/* Current Wall Spotlight Exposure */}
            <div
              className="rounded-xl p-2 border text-center space-y-1.5"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor:
                  currentExposure.pigmentIntegrityPct < 85
                    ? "var(--hazard-border)"
                    : "var(--border-subtle)",
              }}
            >
              <div className="text-[10px] font-semibold truncate">
                Current Light ({pointLux} lx)
              </div>
              <div
                className="relative mx-auto w-24 h-28 rounded overflow-hidden p-1.5"
                style={{ backgroundColor: "#faf7f0" }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={artwork.plate_asset}
                  alt="Current light simulation"
                  className="w-full h-full object-cover rounded-xs transition-all duration-150"
                  style={{
                    filter: `saturate(${(1 - currentExposure.fade * 0.88).toFixed(2)}) brightness(${(1 + currentExposure.fade * 0.4).toFixed(2)}) contrast(${(1 - currentExposure.fade * 0.36).toFixed(2)})`,
                  }}
                />
                {/* Bleached Cellulose Veil */}
                <div
                  className="absolute inset-1.5 pointer-events-none"
                  style={{
                    mixBlendMode: "lighten",
                    opacity: currentExposure.fade * 0.55,
                    background:
                      "radial-gradient(circle at 50% 45%, #f0e9d8 0%, #e3d9c2 75%, rgba(213,200,172,0.35) 100%)",
                  }}
                />
              </div>
              <div
                className="type-caliper-mono text-[11px] font-bold"
                style={{
                  color:
                    currentExposure.pigmentIntegrityPct < 85
                      ? "var(--hazard-fg)"
                      : "var(--safe-fg)",
                }}
              >
                {currentExposure.pigmentIntegrityPct}% Pigment Kept
              </div>
            </div>

            {/* Conservation-Capped Reference */}
            <div
              className="rounded-xl p-2 border text-center space-y-1.5"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--safe-border)",
              }}
            >
              <div className="text-[10px] font-semibold truncate">
                Conservation Cap (≤{Math.min(45, artwork.max_lux)} lx)
              </div>
              <div
                className="relative mx-auto w-24 h-28 rounded overflow-hidden p-1.5"
                style={{ backgroundColor: "#faf7f0" }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={artwork.plate_asset}
                  alt="Conservation light simulation"
                  className="w-full h-full object-cover rounded-xs transition-all duration-150"
                  style={{
                    filter: `saturate(${(1 - conservationExposure.fade * 0.85).toFixed(2)}) brightness(${(1 + conservationExposure.fade * 0.35).toFixed(2)})`,
                  }}
                />
              </div>
              <div
                className="type-caliper-mono text-[11px] font-bold"
                style={{ color: "var(--safe-fg)" }}
              >
                {conservationExposure.pigmentIntegrityPct}% Pigment Kept
              </div>
            </div>
          </div>

          {/* Time-Lapse Scrubber */}
          <div className="space-y-1.5 pt-1">
            <input
              type="range"
              min={0}
              max={100}
              value={exposureSlider}
              aria-label="Simulate years of gallery light exposure"
              onChange={(e) => setExposureSlider(Number(e.target.value))}
              className="brass-dimmer w-full"
            />
            <div className="flex justify-between text-[10px]">
              {TIMELAPSE_STOPS.map((st) => (
                <button
                  key={st.label}
                  type="button"
                  onClick={() => setExposureSlider(st.slider)}
                  className="cursor-pointer hover:underline"
                  style={{
                    color:
                      Math.abs(exposureSlider - st.slider) <= 10
                        ? "var(--text-primary)"
                        : "var(--text-muted)",
                    fontWeight:
                      Math.abs(exposureSlider - st.slider) <= 10 ? 700 : 500,
                  }}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Light & Viewing Comfort Guidance */}
        {placement && diagnostics && (
          <div className="space-y-2.5 text-xs">
            <div className="surface-subtle rounded-xl p-3 space-y-1">
              <div className="flex items-center justify-between font-semibold">
                <span className="flex items-center gap-1.5">
                  <Flame
                    className="w-3.5 h-3.5"
                    style={{
                      color: diagnostics.isPeakLuxBreach
                        ? "var(--hazard-fg)"
                        : "var(--safe-fg)",
                    }}
                  />
                  <span>Light &amp; Paper Care</span>
                </span>
                <span className="type-caliper-mono">
                  {diagnostics.pointLux} / {artwork.max_lux} lx ceiling
                </span>
              </div>
              <p
                className="text-[11px] leading-relaxed"
                style={{ color: "var(--text-secondary)" }}
              >
                {diagnostics.isPeakLuxBreach
                  ? `Receiving ${diagnostics.pointLux} lux — brighter than delicate ${artwork.medium_class.toLowerCase()} prefers (${artwork.max_lux} lux ceiling). Dimming the overhead lamps preserves its pigment.`
                  : `Resting comfortably under ${diagnostics.pointLux} lux — gentle enough for the entire 46-day exhibition run.`}
              </p>
            </div>

            <div className="surface-subtle rounded-xl p-3 space-y-1">
              <div className="flex items-center justify-between font-semibold">
                <span className="flex items-center gap-1.5">
                  <Accessibility
                    className="w-3.5 h-3.5"
                    style={{
                      color: diagnostics.isWheelchairHighBreach
                        ? "var(--warn-fg)"
                        : "var(--safe-fg)",
                    }}
                  />
                  <span>Viewing Comfort</span>
                </span>
                <span className="type-caliper-mono">
                  {mmToInchesStr(placement.centerY)} horizon
                </span>
              </div>
              <p
                className="text-[11px] leading-relaxed"
                style={{ color: "var(--text-secondary)" }}
              >
                {diagnostics.isWheelchairHighBreach ? (
                  `Centered at ${mmToInchesStr(placement.centerY)} — ${diagnostics.inchesAboveWheelchairZone}″ above a relaxed seated gaze, inviting neck tilt and overhead glass glare.`
                ) : (
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2
                      className="w-3.5 h-3.5 shrink-0"
                      style={{ color: "var(--safe-fg)" }}
                    />
                    <span>
                      Aligned with the 49.2″ shared horizon — welcoming seated
                      and standing guests equally.
                    </span>
                  </span>
                )}
              </p>
            </div>
          </div>
        )}

        {/* CONSIGNMENT & RESERVE ENVELOPE (Humanized Live PostgreSQL 17 RLS Card) */}
        <div
          className="rounded-2xl p-4 border space-y-2"
          style={
            consignment
              ? {
                  backgroundColor: "var(--safe-bg)",
                  borderColor: "var(--safe-border)",
                }
              : {
                  backgroundColor: "var(--bg-surface-subtle)",
                  borderColor: "var(--border-brass)",
                }
          }
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold">
              {consignment ? (
                <>
                  <Unlock
                    className="w-3.5 h-3.5"
                    style={{ color: "var(--safe-fg)" }}
                  />
                  <span style={{ color: "var(--safe-fg)" }}>
                    Consignment Envelope · Open to You
                  </span>
                </>
              ) : (
                <>
                  <Lock
                    className="w-3.5 h-3.5"
                    style={{ color: "var(--accent-brass)" }}
                  />
                  <span>
                    {activePersona === "juror"
                      ? "Identity & Reserve · Sealed During Judging"
                      : activePersona === "artist"
                        ? "Fellow Artist's Consignment · Private"
                        : "Collector & Acquisition Ledger · Private"}
                  </span>
                </>
              )}
            </div>
          </div>

          {consignment ? (
            <div className="space-y-2 text-xs pt-1">
              <div>
                <div className="type-section-eyebrow">
                  Artist &amp; Lending Studio
                </div>
                <div className="font-semibold mt-0.5">
                  {consignment.artist_legal_name}
                </div>
                <div
                  className="text-[11px] flex items-center gap-1 mt-0.5"
                  style={{ color: "var(--text-secondary)" }}
                >
                  <MapPin className="w-3 h-3 shrink-0" />
                  <span>{consignment.lender_address}</span>
                </div>
              </div>

              <div
                className="pt-2 border-t flex items-baseline justify-between"
                style={{ borderColor: "var(--safe-border)" }}
              >
                <span className="type-section-eyebrow">Private Reserve</span>
                <div className="text-right">
                  <span className="type-caliper-mono text-base font-bold">
                    {formatUsdFromCents(consignment.reserve_price_cents)}
                  </span>
                  <div
                    className="text-[11px]"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Insured at{" "}
                    {formatUsdFromCents(consignment.insurance_appraisal_cents)}{" "}
                    · {Math.round(consignment.coop_split_bp / 100)}% artist
                    share
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <p
                className="text-xs leading-relaxed"
                style={{ color: "var(--text-secondary)" }}
              >
                {activePersona === "juror"
                  ? "Held in a sealed curatorial envelope while ballots remain open, ensuring every work is experienced purely on its own artistic voice — free of name recognition or price anchor."
                  : activePersona === "artist"
                    ? "Reserve figures and collector addresses stay confidential between each artist and the curator. Select your own work (No. 13) to open your studio envelope."
                    : "Private lender residences and reserve figures stay quietly behind the scenes for walk-in guests."}
              </p>
              <button
                type="button"
                onClick={onOpenProofDrawer}
                className="text-[11px] font-semibold cursor-pointer hover:underline"
                style={{ color: "var(--accent-primary)" }}
              >
                Verify database privacy seal ↗
              </button>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
