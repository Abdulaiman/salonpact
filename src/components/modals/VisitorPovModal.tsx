"use client";

import React, { useState } from "react";
import { Accessibility, CheckCircle2, Eye, Sparkles, User, X } from "lucide-react";
import {
  ADA_WHEELCHAIR_EYE_MM,
  ArtworkDiagnostics,
  ArtworkRecord,
  mmToInchesStr,
  ParsedPlacement,
  STANDING_EYE_MM,
} from "@/lib/photometry";
import { formatCatalogueNo } from "@/lib/curatorial-formatting";

interface VisitorPovModalProps {
  isOpen: boolean;
  initialMode: "wheelchair" | "standing";
  artwork: ArtworkRecord | null;
  placement: ParsedPlacement | null;
  diagnostics: ArtworkDiagnostics | null;
  onClose: () => void;
  onHarmonizeArtwork: (artworkId: string) => void;
}

function renderSinglePovCard(
  eyeMm: number,
  label: string,
  artwork: ArtworkRecord,
  placement: ParsedPlacement,
  diagnostics: ArtworkDiagnostics | null
) {
  const viewingDistMm = 1150; // 3.8 ft natural intimate print-study distance
  const artCenterY = placement.centerY;
  const neckTiltDeg =
    Math.round(
      ((Math.atan2(artCenterY - eyeMm, viewingDistMm) * 180) / Math.PI) * 10
    ) / 10;

  const isStrained = neckTiltDeg > 15;
  const rotateXDeg = Math.max(-22, Math.min(16, -neckTiltDeg * 0.62));
  const shiftYPx = Math.max(-68, Math.min(54, -(artCenterY - eyeMm) * 0.13));

  // Law-of-reflection overhead spotlight glare on UV glass (for glazed Tier-1 works)
  const rawMirrorY = (viewingDistMm * 3450 + 1800 * eyeMm) / (viewingDistMm + 1800);
  const effectiveGlareCenterY = rawMirrorY - 350; // accounts for 3.2 deg D-ring wire tilt
  const h = Math.max(200, placement.y1 - placement.y0);
  const glareTopPct = ((placement.y1 - effectiveGlareCenterY) / h) * 100;
  const pointLux = diagnostics?.pointLux ?? 42;
  const glareOpacity =
    artwork.iso_sensitivity_tier === 1
      ? Math.max(
          0,
          Math.min(
            0.9,
            (pointLux / 138) * (1 - Math.abs(glareTopPct - 45) / 82)
          )
        )
      : 0;

  return (
    <div
      className="rounded-2xl border p-4 flex flex-col items-center justify-between gap-3 relative overflow-hidden"
      style={{
        background:
          "linear-gradient(180deg, var(--wall-upper) 0%, var(--wall-lower) 100%)",
        borderColor: "var(--border-subtle)",
        minHeight: "340px",
      }}
    >
      {/* Top Perspective & Ergonomic Neck Gauge Badge */}
      <div className="w-full flex items-center justify-between gap-2 z-10">
        <span
          className="px-2.5 py-1 rounded-full text-xs font-semibold border"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-subtle)",
          }}
        >
          {label}
        </span>

        <span
          className="px-2.5 py-1 rounded-full text-xs font-semibold border flex items-center gap-1"
          style={
            isStrained
              ? {
                  backgroundColor: "var(--hazard-bg)",
                  borderColor: "var(--hazard-border)",
                  color: "var(--hazard-fg)",
                }
              : {
                  backgroundColor: "var(--safe-bg)",
                  borderColor: "var(--safe-border)",
                  color: "var(--safe-fg)",
                }
          }
        >
          {isStrained ? (
            <span>+{neckTiltDeg}° Upward Neck Strain</span>
          ) : (
            <>
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>
                {neckTiltDeg > 0 ? `+${neckTiltDeg}°` : `${neckTiltDeg}°`}{" "}
                Relaxed Gaze
              </span>
            </>
          )}
        </span>
      </div>

      {/* 3D Foreshortened First-Person Framed Artwork */}
      <div className="my-auto py-4 flex items-center justify-center">
        <div
          className="relative rounded-md p-2.5 transition-all duration-500 shadow-2xl"
          style={{
            backgroundColor:
              artwork.iso_sensitivity_tier === 1 ? "#b8996d" : "#4a3a2a",
            transform: `perspective(880px) rotateX(${rotateXDeg}deg) translateY(${shiftYPx}px)`,
          }}
        >
          <div
            className="p-3.5 relative overflow-hidden"
            style={{
              backgroundColor:
                artwork.iso_sensitivity_tier === 1 ? "#faf7f0" : "#1c1916",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={artwork.plate_asset}
              alt={artwork.title}
              className="w-40 h-48 sm:w-44 sm:h-52 object-cover block"
            />

            {/* Realistic Specular Overhead Track-Lamp Glass Glare */}
            {glareOpacity > 0.06 && (
              <div
                className="absolute inset-0 pointer-events-none transition-opacity duration-500"
                style={{
                  opacity: glareOpacity,
                  background: `radial-gradient(ellipse 72% 48% at 52% ${Math.max(5, Math.min(95, glareTopPct))}%, rgba(255, 253, 242, 0.96) 0%, rgba(255, 239, 188, 0.58) 38%, rgba(255, 255, 255, 0) 76%)`,
                }}
              />
            )}
          </div>
        </div>
      </div>

      {/* Visitor Eye-Line Horizon Indicator */}
      <div
        className="w-full text-center text-[11px] z-10 px-2 py-1 rounded-xl"
        style={{
          backgroundColor: "var(--bg-glass-dock)",
          color: "var(--text-secondary)",
        }}
      >
        {glareOpacity > 0.35
          ? "Overhead spotlight reflects directly off the glazing into the viewer's eyes."
          : isStrained
            ? "Frame sits high above eye level, forcing sustained upward neck tilt."
            : "Clear, glare-free sightline — comfortable for unhurried close study."}
      </div>
    </div>
  );
}

export function VisitorPovModal({
  isOpen,
  initialMode,
  artwork,
  placement,
  diagnostics,
  onClose,
  onHarmonizeArtwork,
}: VisitorPovModalProps) {
  const [viewMode, setViewMode] = useState<"split" | "wheelchair" | "standing">(
    initialMode === "standing" ? "standing" : "split"
  );

  if (!isOpen || !artwork || !placement) return null;

  const needsAdjustment = Boolean(
    diagnostics &&
      (diagnostics.isWheelchairHighBreach || diagnostics.isPeakLuxBreach)
  );

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-xs animate-velvet-enter"
      onClick={onClose}
    >
      <div
        className="surface-card w-full max-w-4xl rounded-3xl p-5 sm:p-6 relative space-y-4 max-h-[92dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Eye
                className="w-4 h-4"
                style={{ color: "var(--accent-brass)" }}
              />
              <span className="type-section-eyebrow">
                First-Person Gallery Sightline &amp; Glare Simulation
              </span>
            </div>
            <h2 className="type-exhibition-title text-2xl sm:text-3xl mt-0.5">
              {formatCatalogueNo(artwork.id)} · {artwork.title}
            </h2>
            <p className="type-artist-italic text-sm">
              {artwork.public_attribution} · Currently centered at{" "}
              <span className="type-caliper-mono not-italic font-semibold">
                {mmToInchesStr(placement.centerY)}
              </span>{" "}
              ({diagnostics?.pointLux ?? 42} lux)
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close visitor perspective"
            className="p-2 rounded-full border cursor-pointer hover:opacity-75"
            style={{
              backgroundColor: "var(--bg-surface-subtle)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switcher + 1-Click Live Fix */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            className="inline-flex items-center p-1 rounded-full border gap-1"
            style={{
              backgroundColor: "var(--bg-surface-subtle)",
              borderColor: "var(--border-subtle)",
            }}
          >
            {(
              [
                {
                  id: "split",
                  label: "Side-by-Side Comparison",
                  icon: <Eye className="w-3.5 h-3.5" />,
                },
                {
                  id: "wheelchair",
                  label: "Seated Gaze (43″)",
                  icon: <Accessibility className="w-3.5 h-3.5" />,
                },
                {
                  id: "standing",
                  label: "Standing Gaze (57″)",
                  icon: <User className="w-3.5 h-3.5" />,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewMode(tab.id)}
                className="px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                style={
                  viewMode === tab.id
                    ? {
                        backgroundColor: "var(--bg-surface)",
                        color: "var(--text-primary)",
                        boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                      }
                    : { color: "var(--text-secondary)" }
                }
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          {needsAdjustment && (
            <button
              type="button"
              onClick={() => onHarmonizeArtwork(artwork.id)}
              className="px-4 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-transform active:scale-98"
              style={{
                backgroundColor: "var(--accent-primary)",
                color: "var(--accent-primary-fg)",
              }}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Soften Lamps &amp; Settle to 49.2″ Shared Horizon</span>
            </button>
          )}
        </div>

        {/* Viewport Simulation Stage */}
        <div
          className={`grid gap-4 ${viewMode === "split" ? "grid-cols-1 md:grid-cols-2" : "grid-cols-1 max-w-xl mx-auto"}`}
        >
          {(viewMode === "split" || viewMode === "wheelchair") &&
            renderSinglePovCard(
              ADA_WHEELCHAIR_EYE_MM,
              "Seated Wheelchair Visitor · 43″ Eye Line",
              artwork,
              placement,
              diagnostics
            )}

          {(viewMode === "split" || viewMode === "standing") &&
            renderSinglePovCard(
              STANDING_EYE_MM,
              "Standing Visitor · 57″ Eye Line",
              artwork,
              placement,
              diagnostics
            )}
        </div>
      </div>
    </div>
  );
}
