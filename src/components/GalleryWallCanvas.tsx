"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Accessibility,
  AlertTriangle,
  CheckCircle2,
  EyeOff,
  Flame,
  Lightbulb,
  Magnet,
  RotateCcw,
  Ruler,
  Sparkles,
} from "lucide-react";
import {
  ADA_WHEELCHAIR_EYE_MM,
  ArtworkDiagnostics,
  ArtworkRecord,
  evaluatePlacementSafety,
  findHaloCollisions,
  FRAME_HALO_PAD_MM,
  mmToInchesStr,
  mmToMetersStr,
  ParsedPlacement,
  STANDING_EYE_MM,
  TrackSpotlight,
  UNIVERSAL_COMFORT_CENTER_MM,
} from "@/lib/photometry";
import {
  CANONICAL_NORTH_WALL,
  CANONICAL_PLACEMENTS,
  CANONICAL_SALON,
} from "@/lib/canonical-snapshot";
import { PersonaId } from "@/lib/amplify-client";

interface GalleryWallCanvasProps {
  artworksById: Map<string, ArtworkRecord>;
  placements: ParsedPlacement[];
  spotlights: TrackSpotlight[];
  selectedArtworkId: string;
  onSelectArtwork: (artworkId: string) => void;
  activePersona: PersonaId;
  reboundPlacementId: string | null;
  conflictBanner: string | null;
  lastSolverSummary: string | null;
  isBusySolver: boolean;
  onCommitPlacement: (
    placementId: string,
    x0: number,
    x1: number,
    y0: number,
    y1: number
  ) => Promise<void>;
  onUpdateSpotlightLocal: (
    spotlightId: string,
    patch: Partial<TrackSpotlight>
  ) => void;
  onCommitSpotlight: (
    spotlightId: string,
    patch: Partial<
      Pick<
        TrackSpotlight,
        "rail_x_mm" | "aim_x_mm" | "aim_y_mm" | "dimmer_pct" | "beam_half_deg"
      >
    >
  ) => Promise<void>;
  onAutoArrange: () => void;
  onResetDemo: () => void;
}

type DragMode =
  | {
      kind: "artwork";
      placementId: string;
      artworkId: string;
      widthMm: number;
      heightMm: number;
      origX0: number;
      origY0: number;
      grabOffsetX: number;
      grabOffsetY: number;
      currX0: number;
      currY0: number;
    }
  | {
      kind: "spot-rail";
      spotlightId: string;
      currRailX: number;
    }
  | {
      kind: "spot-aim";
      spotlightId: string;
      currAimX: number;
      currAimY: number;
    };

const WALL_W = CANONICAL_NORTH_WALL.width_mm; // 9000
const WALL_H = CANONICAL_NORTH_WALL.height_mm; // 3600
const FLOOR_SVG_Y = WALL_H; // 3600

function toSvgY(yMmFromFloor: number): number {
  return FLOOR_SVG_Y - yMmFromFloor;
}

export function GalleryWallCanvas({
  artworksById,
  placements,
  spotlights,
  selectedArtworkId,
  onSelectArtwork,
  activePersona,
  reboundPlacementId,
  conflictBanner,
  lastSolverSummary,
  isBusySolver,
  onCommitPlacement,
  onUpdateSpotlightLocal,
  onCommitSpotlight,
  onAutoArrange,
  onResetDemo,
}: GalleryWallCanvasProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [showSightlines, setShowSightlines] = useState(true);
  const [showSpotlights, setShowSpotlights] = useState(true);
  const [showHalosAndStuds, setShowHalosAndStuds] = useState(false);
  const [snapToComfortRail, setSnapToComfortRail] = useState(true);
  const [showRedactedGhosts, setShowRedactedGhosts] = useState(true);
  const [drag, setDrag] = useState<DragMode | null>(null);

  const clientToWallMm = (
    clientX: number,
    clientY: number
  ): { xMm: number; yMm: number } | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return null;
    const loc = pt.matrixTransform(ctm.inverse());
    return {
      xMm: loc.x,
      yMm: FLOOR_SVG_Y - loc.y,
    };
  };

  // Apply live 60-FPS drag preview coordinates without hitting the network until pointerup
  const effectivePlacements = useMemo(() => {
    if (!drag || drag.kind !== "artwork") return placements;
    return placements.map((p) => {
      if (p.id !== drag.placementId) return p;
      const x0 = drag.currX0;
      const x1 = x0 + drag.widthMm;
      const y0 = drag.currY0;
      const y1 = y0 + drag.heightMm;
      return {
        ...p,
        x0,
        x1,
        y0,
        y1,
        centerX: (x0 + x1) / 2,
        centerY: (y0 + y1) / 2,
      };
    });
  }, [placements, drag]);

  const diagnosticsByPlacement = useMemo(() => {
    const map = new Map<string, ArtworkDiagnostics>();
    for (const p of effectivePlacements) {
      const art = artworksById.get(p.artwork_id);
      if (!art) continue;
      map.set(
        p.id,
        evaluatePlacementSafety(
          art,
          p.x0,
          p.x1,
          p.y0,
          p.y1,
          CANONICAL_NORTH_WALL.ambient_lux,
          CANONICAL_NORTH_WALL.open_hrs_per_day,
          CANONICAL_SALON.show_days,
          spotlights
        )
      );
    }
    return map;
  }, [effectivePlacements, artworksById, spotlights]);

  const summaryCounts = useMemo(() => {
    let peakLuxBreaches = 0;
    let doseOnlyBreaches = 0;
    let wheelchairBreaches = 0;
    for (const d of diagnosticsByPlacement.values()) {
      if (d.isPeakLuxBreach) peakLuxBreaches += 1;
      else if (d.isAnnualDoseBreach) doseOnlyBreaches += 1;
      if (d.isWheelchairHighBreach || d.isTooLowBreach) wheelchairBreaches += 1;
    }
    return {
      luxBreaches: peakLuxBreaches + doseOnlyBreaches,
      peakLuxBreaches,
      wheelchairBreaches,
    };
  }, [diagnosticsByPlacement]);

  // Pick at most one primary floating banner on the wall (selected frame if hazardous, else worst peak-lux frame) so pills never stack or collide
  const primaryBannerPlacementId = useMemo(() => {
    const selectedPl = effectivePlacements.find(
      (p) => p.artwork_id === selectedArtworkId
    );
    if (selectedPl) {
      const d = diagnosticsByPlacement.get(selectedPl.id);
      if (d && !d.isAllSafe) return selectedPl.id;
    }
    let worstId: string | null = null;
    let worstLux = -1;
    for (const p of effectivePlacements) {
      const d = diagnosticsByPlacement.get(p.id);
      if (d && (d.isPeakLuxBreach || d.isWheelchairHighBreach)) {
        if (d.pointLux > worstLux) {
          worstLux = d.pointLux;
          worstId = p.id;
        }
      }
    }
    return worstId;
  }, [effectivePlacements, diagnosticsByPlacement, selectedArtworkId]);

  const activeDragCollisions = useMemo(() => {
    if (!drag || drag.kind !== "artwork") return new Set<string>();
    const hits = findHaloCollisions(
      drag.placementId,
      drag.currX0,
      drag.currX0 + drag.widthMm,
      drag.currY0,
      drag.currY0 + drag.heightMm,
      effectivePlacements
    );
    const ids = new Set<string>();
    if (hits.length > 0) {
      ids.add(drag.placementId);
      hits.forEach((h) => ids.add(h.id));
    }
    return ids;
  }, [drag, effectivePlacements]);

  // Identify any COI-redacted slots when viewing as Blind Judge #2
  const redactedGhostSlots = useMemo(() => {
    if (activePersona !== "juror") return [];
    const presentArtIds = new Set(placements.map((p) => p.artwork_id));
    return CANONICAL_PLACEMENTS.filter(
      (cp) => cp.wall_id === "wall-north" && !presentArtIds.has(cp.artwork_id)
    ).map((cp) => {
      const mX = cp.x_frame_mm.match(/\[(\d+),(\d+)\)/);
      const mY = cp.y_frame_mm.match(/\[(\d+),(\d+)\)/);
      const x0 = mX ? Number(mX[1]) : 3180;
      const x1 = mX ? Number(mX[2]) : 3660;
      const y0 = mY ? Number(mY[1]) : 940;
      const y1 = mY ? Number(mY[2]) : 1520;
      return {
        artworkId: cp.artwork_id,
        x0,
        y0,
        w: x1 - x0,
        h: y1 - y0,
        hopShort:
          cp.artwork_id === "art-013" ? "2-Hop Studio COI" : "1-Hop Advisor COI",
      };
    });
  }, [activePersona, placements]);

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!drag) return;
    const coords = clientToWallMm(e.clientX, e.clientY);
    if (!coords) return;

    if (drag.kind === "artwork") {
      const rawX0 = Math.round(coords.xMm - drag.grabOffsetX);
      let rawY0 = Math.round(coords.yMm - drag.grabOffsetY);

      const clampedX0 = Math.max(
        80,
        Math.min(WALL_W - drag.widthMm - 80, rawX0)
      );
      rawY0 = Math.max(300, Math.min(WALL_H - drag.heightMm - 180, rawY0));

      if (snapToComfortRail) {
        const candidateCenterY = rawY0 + drag.heightMm / 2;
        if (Math.abs(candidateCenterY - UNIVERSAL_COMFORT_CENTER_MM) <= 85) {
          rawY0 = Math.round(UNIVERSAL_COMFORT_CENTER_MM - drag.heightMm / 2);
        }
      }

      setDrag({
        ...drag,
        currX0: clampedX0,
        currY0: rawY0,
      });
    } else if (drag.kind === "spot-rail") {
      const nextRailX = Math.max(
        300,
        Math.min(WALL_W - 300, Math.round(coords.xMm))
      );
      setDrag({ ...drag, currRailX: nextRailX });
      onUpdateSpotlightLocal(drag.spotlightId, { rail_x_mm: nextRailX });
    } else if (drag.kind === "spot-aim") {
      const nextAimX = Math.max(
        200,
        Math.min(WALL_W - 200, Math.round(coords.xMm))
      );
      const nextAimY = Math.max(500, Math.min(3100, Math.round(coords.yMm)));
      setDrag({ ...drag, currAimX: nextAimX, currAimY: nextAimY });
      onUpdateSpotlightLocal(drag.spotlightId, {
        aim_x_mm: nextAimX,
        aim_y_mm: nextAimY,
      });
    }
  };

  const handlePointerUp = async () => {
    if (!drag) return;
    const finished = drag;
    setDrag(null);

    if (finished.kind === "artwork") {
      if (
        finished.currX0 === finished.origX0 &&
        finished.currY0 === finished.origY0
      ) {
        return;
      }
      await onCommitPlacement(
        finished.placementId,
        finished.currX0,
        finished.currX0 + finished.widthMm,
        finished.currY0,
        finished.currY0 + finished.heightMm
      );
    } else if (finished.kind === "spot-rail") {
      await onCommitSpotlight(finished.spotlightId, {
        rail_x_mm: finished.currRailX,
      });
    } else if (finished.kind === "spot-aim") {
      await onCommitSpotlight(finished.spotlightId, {
        aim_x_mm: finished.currAimX,
        aim_y_mm: finished.currAimY,
      });
    }
  };

  return (
    <div className="surface-card rounded-2xl overflow-hidden">
      {/* Top Architectural Wall Header & Action Bar */}
      <div
        className="px-3.5 sm:px-5 py-2.5 border-b flex flex-wrap items-center justify-between gap-2"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        <div className="flex items-center gap-2 flex-wrap">
          <h2 className="font-editorial text-lg sm:text-xl font-bold">
            North Limestone Wall Blueprint
          </h2>
          <span
            className="text-[11px] font-mono-tabular px-2 py-0.5 rounded-md border"
            style={{
              backgroundColor: "var(--bg-surface-subtle)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-secondary)",
            }}
          >
            9.00m × 3.60m (29.5ft × 11.8ft) • {placements.length} Visible Works
          </span>

          {/* Live Plain-English Safety Status Pills */}
          {summaryCounts.luxBreaches > 0 ? (
            <span
              className="text-xs font-semibold px-2.5 py-0.5 rounded-full border flex items-center gap-1"
              style={{
                backgroundColor: "var(--hazard-bg)",
                borderColor: "var(--hazard-border)",
                color: "var(--hazard-fg)",
              }}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>
                {summaryCounts.luxBreaches} Paper Light-Fade Risks (
                {summaryCounts.peakLuxBreaches} Over Peak Lux)
              </span>
            </span>
          ) : (
            <span
              className="text-xs font-semibold px-2.5 py-0.5 rounded-full border flex items-center gap-1"
              style={{
                backgroundColor: "var(--safe-bg)",
                borderColor: "var(--safe-border)",
                color: "var(--safe-fg)",
              }}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>All Spotlights Safe for Paper (CIE 157)</span>
            </span>
          )}

          {summaryCounts.wheelchairBreaches > 0 ? (
            <span
              className="text-xs font-semibold px-2.5 py-0.5 rounded-full border flex items-center gap-1"
              style={{
                backgroundColor: "var(--warn-bg)",
                borderColor: "var(--warn-border)",
                color: "var(--warn-fg)",
              }}
            >
              <Accessibility className="w-3.5 h-3.5" />
              <span>
                {summaryCounts.wheelchairBreaches} Hung Too High for Wheelchairs
              </span>
            </span>
          ) : (
            <span
              className="text-xs font-semibold px-2.5 py-0.5 rounded-full border flex items-center gap-1"
              style={{
                backgroundColor: "var(--safe-bg)",
                borderColor: "var(--safe-border)",
                color: "var(--safe-fg)",
              }}
            >
              <Accessibility className="w-3.5 h-3.5" />
              <span>100% Wheelchair &amp; Standing Accessible</span>
            </span>
          )}

          {activePersona === "juror" && redactedGhostSlots.length > 0 && (
            <button
              type="button"
              onClick={() => setShowRedactedGhosts((v) => !v)}
              className="text-xs font-semibold px-2.5 py-0.5 rounded-full border flex items-center gap-1 cursor-pointer"
              style={{
                backgroundColor: "var(--accent-soft)",
                borderColor: "var(--border-strong)",
                color: "var(--accent-primary)",
              }}
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span>
                {redactedGhostSlots.length} Conflicted Works Vanished in PG17
                (14 → 12)
              </span>
            </button>
          )}
        </div>

        {/* Overlay Toggles & Solver Actions */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setShowSightlines((v) => !v)}
            className="px-2.5 py-1 rounded-lg text-xs font-medium border flex items-center gap-1 cursor-pointer"
            style={
              showSightlines
                ? {
                    backgroundColor: "var(--accent-soft)",
                    borderColor: "var(--accent-primary)",
                    color: "var(--accent-primary)",
                  }
                : {
                    backgroundColor: "var(--bg-surface-subtle)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-secondary)",
                  }
            }
            title="Show 43-inch Wheelchair & 57-inch Standing eye-level zones"
          >
            <Accessibility className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Wheelchair Zone</span>
          </button>

          <button
            type="button"
            onClick={() => setShowSpotlights((v) => !v)}
            className="px-2.5 py-1 rounded-lg text-xs font-medium border flex items-center gap-1 cursor-pointer"
            style={
              showSpotlights
                ? {
                    backgroundColor: "var(--accent-brass-soft)",
                    borderColor: "var(--warn-fg)",
                    color: "var(--warn-fg)",
                  }
                : {
                    backgroundColor: "var(--bg-surface-subtle)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-secondary)",
                  }
            }
            title="Toggle ceiling spotlight cones & dimmer controls"
          >
            <Lightbulb className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Spotlights</span>
          </button>

          <button
            type="button"
            onClick={() => setShowHalosAndStuds((v) => !v)}
            className="px-2.5 py-1 rounded-lg text-xs font-medium border flex items-center gap-1 cursor-pointer"
            style={
              showHalosAndStuds
                ? {
                    backgroundColor: "var(--accent-soft)",
                    borderColor: "var(--accent-primary)",
                    color: "var(--accent-primary)",
                  }
                : {
                    backgroundColor: "var(--bg-surface-subtle)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-secondary)",
                  }
            }
            title="Show mandatory 6-inch (150mm) frame clearance halos & structural wall studs"
          >
            <Ruler className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">6&quot; Halos &amp; Studs</span>
          </button>

          <button
            type="button"
            onClick={() => setSnapToComfortRail((v) => !v)}
            className="px-2.5 py-1 rounded-lg text-xs font-medium border flex items-center gap-1 cursor-pointer"
            style={
              snapToComfortRail
                ? {
                    backgroundColor: "var(--safe-bg)",
                    borderColor: "var(--safe-border)",
                    color: "var(--safe-fg)",
                  }
                : {
                    backgroundColor: "var(--bg-surface-subtle)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-secondary)",
                  }
            }
            title="Magnetically snap dragged frames to the 49.2-inch universal wheelchair + standing comfort centerline"
          >
            <Magnet className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Snap 49.2&quot;</span>
          </button>

          <button
            type="button"
            disabled={isBusySolver}
            onClick={onAutoArrange}
            className="px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-transform active:scale-98 disabled:opacity-60"
            style={{
              backgroundColor: "var(--accent-primary)",
              color: "var(--accent-primary-fg)",
            }}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {isBusySolver
                ? "Solving in PG17..."
                : "Auto-Arrange Wall (<9ms PG17)"}
            </span>
          </button>

          <button
            type="button"
            disabled={isBusySolver}
            onClick={onResetDemo}
            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1 cursor-pointer hover:opacity-85"
            style={{
              backgroundColor: "var(--bg-surface-subtle)",
              borderColor: "var(--border-strong)",
              color: "var(--text-primary)",
            }}
            title="Reset wall & spotlights back to initial hazard scenario"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </div>

      {/* Live Conflict / Solver Telemetry Banner */}
      {(conflictBanner || lastSolverSummary) && (
        <div
          className="px-4 py-2 border-b text-xs flex items-center justify-between gap-2"
          style={
            conflictBanner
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
          <div className="flex items-center gap-2 font-medium">
            {conflictBanner ? (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{conflictBanner ?? lastSolverSummary}</span>
          </div>
          <span className="font-mono-tabular text-[11px] shrink-0 opacity-85">
            {conflictBanner
              ? "SQLSTATE 23P01 → HTTP 409 WRITE_CONFLICT"
              : "int4multirange + halfvec(256) HNSW"}
          </span>
        </div>
      )}

      {/* Interactive Ceiling Spotlight Dimmer Strip */}
      {showSpotlights && (
        <div
          className="px-3.5 sm:px-5 py-2 border-b grid grid-cols-1 md:grid-cols-3 gap-2.5"
          style={{
            backgroundColor: "var(--bg-surface-subtle)",
            borderColor: "var(--border-subtle)",
          }}
        >
          {spotlights.map((sp) => (
            <div
              key={sp.id}
              className="flex items-center justify-between gap-2.5 px-2.5 py-1.5 rounded-xl border text-xs"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <div className="min-w-0">
                <div className="font-semibold truncate flex items-center gap-1.5">
                  <Lightbulb className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>{sp.label}</span>
                </div>
                <div
                  className="text-[10px] font-mono-tabular"
                  style={{ color: "var(--text-muted)" }}
                >
                  Rail {mmToMetersStr(sp.rail_x_mm)} → Aim (
                  {mmToMetersStr(sp.aim_x_mm)}, {mmToInchesStr(sp.aim_y_mm)})
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={sp.dimmer_pct}
                  aria-label={`${sp.label} dimmer percentage`}
                  onChange={(e) => {
                    onUpdateSpotlightLocal(sp.id, {
                      dimmer_pct: Number(e.target.value),
                    });
                  }}
                  onPointerUp={(e) => {
                    void onCommitSpotlight(sp.id, {
                      dimmer_pct: Number(
                        (e.target as HTMLInputElement).value
                      ),
                    });
                  }}
                  className="w-20 sm:w-24 accent-amber-500 cursor-pointer"
                />
                <span className="font-mono-tabular font-semibold w-9 text-right">
                  {sp.dimmer_pct}%
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Main 9.0m x 3.6m True-Scale SVG Architectural Gallery Elevation with Dedicated Left Scale & Right Sightline Margins */}
      <div
        className="relative w-full select-none overflow-hidden"
        style={{ backgroundColor: "var(--bg-surface-subtle)" }}
      >
        <svg
          ref={svgRef}
          viewBox="-360 0 10180 3880"
          preserveAspectRatio="xMidYMid meet"
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="w-full h-auto max-h-[470px] xl:max-h-[520px] block touch-none"
          role="group"
          aria-label="Interactive 9.0m by 3.6m Gallery Wall Elevation Blueprint"
        >
          <defs>
            <linearGradient id="wallSurfaceGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--wall-upper)" />
              <stop offset="100%" stopColor="var(--wall-lower)" />
            </linearGradient>

            <linearGradient id="beamConeGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--beam-stop-0)" />
              <stop offset="58%" stopColor="var(--beam-stop-1)" />
              <stop offset="100%" stopColor="var(--beam-stop-2)" />
            </linearGradient>

            <radialGradient id="spotHotspotGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="var(--beam-stop-0)" />
              <stop offset="60%" stopColor="var(--beam-stop-1)" />
              <stop offset="100%" stopColor="var(--beam-stop-2)" />
            </radialGradient>

            <pattern
              id="archGridPattern"
              width="500"
              height="500"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 500 0 L 0 0 0 500"
                fill="none"
                stroke="var(--wall-grid)"
                strokeWidth="5"
              />
            </pattern>

            <clipPath id="wallBoundsClip">
              <rect x={0} y={0} width={WALL_W} height={WALL_H} />
            </clipPath>

            <filter
              id="museumFrameShadow"
              x="-15%"
              y="-15%"
              width="135%"
              height="140%"
            >
              <feDropShadow
                dx="0"
                dy="22"
                stdDeviation="18"
                floodColor="#000000"
                floodOpacity="0.28"
              />
            </filter>
          </defs>

          {/* Architectural Wall Plaster / Limestone Backdrop (0 .. 9000mm) */}
          <rect
            x={0}
            y={0}
            width={WALL_W}
            height={WALL_H}
            fill="url(#wallSurfaceGrad)"
            stroke="var(--border-strong)"
            strokeWidth={6}
          />
          <rect
            x={0}
            y={0}
            width={WALL_W}
            height={WALL_H}
            fill="url(#archGridPattern)"
          />

          {/* Optional Structural Timber/Steel Wall Stud Spans (int4multirange) */}
          {showHalosAndStuds &&
            CANONICAL_NORTH_WALL.stud_spans.map(([sx0, sx1]) => (
              <g key={`stud-${sx0}`}>
                <rect
                  x={sx0}
                  y={160}
                  width={sx1 - sx0}
                  height={WALL_H - 220}
                  fill="rgba(161, 98, 7, 0.12)"
                  stroke="rgba(161, 98, 7, 0.35)"
                  strokeDasharray="18 14"
                  strokeWidth={4}
                />
                <text
                  x={(sx0 + sx1) / 2}
                  y={330}
                  textAnchor="middle"
                  fontSize={42}
                  fill="var(--text-muted)"
                  fontFamily="monospace"
                >
                  STUD
                </text>
              </g>
            ))}

          {/* Spotlight Cones & Wall Illuminance Hotspots (clipped cleanly to physical wall) */}
          {showSpotlights && (
            <g clipPath="url(#wallBoundsClip)" style={{ pointerEvents: "none" }}>
              {spotlights.map((sp) => {
                const mountSvgY = toSvgY(sp.mount_y_mm);
                const aimSvgY = toSvgY(sp.aim_y_mm);
                const spreadMm = Math.round(sp.beam_half_deg * 38);
                const opacityScale = Math.max(
                  0.04,
                  (sp.dimmer_pct / 100) * 0.95
                );
                const polyPoints = `${sp.rail_x_mm - 35},${mountSvgY + 25} ${sp.rail_x_mm + 35},${mountSvgY + 25} ${sp.aim_x_mm + spreadMm},${aimSvgY + 260} ${sp.aim_x_mm - spreadMm},${aimSvgY + 260}`;
                return (
                  <g key={`cone-${sp.id}`} opacity={opacityScale}>
                    <polygon points={polyPoints} fill="url(#beamConeGrad)" />
                    <ellipse
                      cx={sp.aim_x_mm}
                      cy={aimSvgY}
                      rx={spreadMm * 0.92}
                      ry={spreadMm * 0.72}
                      fill="url(#spotHotspotGrad)"
                    />
                  </g>
                );
              })}
            </g>
          )}

          {/* Universal Wheelchair (43") & Standing (57") Sightline Band + Dedicated Margin Silhouettes & Callouts */}
          {showSightlines && (
            <g style={{ pointerEvents: "none" }}>
              {/* Shaded Universal Accessible Eye-Level Zone (43" to 57") */}
              <rect
                x={0}
                y={toSvgY(STANDING_EYE_MM)}
                width={WALL_W}
                height={STANDING_EYE_MM - ADA_WHEELCHAIR_EYE_MM}
                fill="rgba(15, 118, 110, 0.085)"
              />

              {/* 57.0" Standing Eye-Level Line + Right Margin Callout (never occluded by frames!) */}
              <line
                x1={0}
                y1={toSvgY(STANDING_EYE_MM)}
                x2={WALL_W + 70}
                y2={toSvgY(STANDING_EYE_MM)}
                stroke="rgba(24, 78, 119, 0.5)"
                strokeWidth={5}
                strokeDasharray="24 16"
              />
              <text
                x={WALL_W + 90}
                y={toSvgY(STANDING_EYE_MM) - 10}
                textAnchor="start"
                fontSize={52}
                fontWeight="700"
                fill="var(--accent-primary)"
              >
                57.0&quot; Standing
              </text>
              <text
                x={WALL_W + 90}
                y={toSvgY(STANDING_EYE_MM) + 46}
                textAnchor="start"
                fontSize={40}
                fill="var(--text-muted)"
              >
                (1.45m eye-line)
              </text>

              {/* 49.2" Optimal Universal Centerline Rail + Right Margin Callout */}
              <line
                x1={0}
                y1={toSvgY(UNIVERSAL_COMFORT_CENTER_MM)}
                x2={WALL_W + 70}
                y2={toSvgY(UNIVERSAL_COMFORT_CENTER_MM)}
                stroke="var(--safe-fg)"
                strokeWidth={6}
                strokeOpacity={0.75}
              />
              <text
                x={WALL_W + 90}
                y={toSvgY(UNIVERSAL_COMFORT_CENTER_MM) + 16}
                textAnchor="start"
                fontSize={52}
                fontWeight="700"
                fill="var(--safe-fg)"
              >
                49.2&quot; Universal ★
              </text>

              {/* 43.0" Seated Wheelchair Eye-Level Line + Right Margin Callout */}
              <line
                x1={0}
                y1={toSvgY(ADA_WHEELCHAIR_EYE_MM)}
                x2={WALL_W + 70}
                y2={toSvgY(ADA_WHEELCHAIR_EYE_MM)}
                stroke="rgba(15, 118, 110, 0.65)"
                strokeWidth={6}
                strokeDasharray="18 14"
              />
              <text
                x={WALL_W + 90}
                y={toSvgY(ADA_WHEELCHAIR_EYE_MM) + 34}
                textAnchor="start"
                fontSize={52}
                fontWeight="700"
                fill="var(--safe-fg)"
              >
                43.0&quot; Wheelchair
              </text>
              <text
                x={WALL_W + 90}
                y={toSvgY(ADA_WHEELCHAIR_EYE_MM) + 90}
                textAnchor="start"
                fontSize={40}
                fill="var(--text-muted)"
              >
                (1.09m ADA eye)
              </text>

              {/* Architectural Human Scale Reference Silhouettes (Positioned cleanly in Left Margin -330..+240 so zero overlap with ART-002!) */}
              {/* Standing Visitor */}
              <g transform="translate(-335, 0)">
                <circle
                  cx={85}
                  cy={toSvgY(1580)}
                  r={70}
                  fill="var(--silhouette-fill)"
                  stroke="var(--silhouette-stroke)"
                  strokeWidth={6}
                />
                <path
                  d={`M 32 ${toSvgY(1460)} Q 85 ${toSvgY(1500)} 138 ${toSvgY(1460)} L 152 ${toSvgY(860)} L 120 ${toSvgY(0)} L 92 ${toSvgY(0)} L 85 ${toSvgY(780)} L 78 ${toSvgY(0)} L 50 ${toSvgY(0)} L 18 ${toSvgY(860)} Z`}
                  fill="var(--silhouette-fill)"
                  stroke="var(--silhouette-stroke)"
                  strokeWidth={6}
                />
              </g>

              {/* Seated Wheelchair Visitor */}
              <g transform="translate(-165, 0)">
                <circle
                  cx={105}
                  cy={toSvgY(1170)}
                  r={66}
                  fill="var(--silhouette-fill)"
                  stroke="var(--silhouette-stroke)"
                  strokeWidth={6}
                />
                <path
                  d={`M 62 ${toSvgY(1070)} L 138 ${toSvgY(1070)} L 155 ${toSvgY(640)} L 245 ${toSvgY(640)} L 264 ${toSvgY(180)} L 216 ${toSvgY(180)} L 198 ${toSvgY(540)} L 78 ${toSvgY(540)} Z`}
                  fill="var(--silhouette-fill)"
                  stroke="var(--silhouette-stroke)"
                  strokeWidth={6}
                />
                <circle
                  cx={115}
                  cy={toSvgY(290)}
                  r={280}
                  fill="none"
                  stroke="var(--silhouette-stroke)"
                  strokeWidth={11}
                />
                <circle
                  cx={115}
                  cy={toSvgY(290)}
                  r={36}
                  fill="var(--silhouette-stroke)"
                />
              </g>
            </g>
          )}

          {/* Dashed Footprints Showing Where PG17 Redacted Conflicted Artworks for Blind Judge #2 */}
          {activePersona === "juror" &&
            showRedactedGhosts &&
            redactedGhostSlots.map((slot) => (
              <g
                key={`redacted-${slot.artworkId}`}
                style={{ pointerEvents: "none" }}
              >
                <rect
                  x={slot.x0}
                  y={toSvgY(slot.y0 + slot.h)}
                  width={slot.w}
                  height={slot.h}
                  rx={16}
                  fill="rgba(24, 78, 119, 0.08)"
                  stroke="var(--accent-primary)"
                  strokeWidth={8}
                  strokeDasharray="24 18"
                />
                <text
                  x={slot.x0 + slot.w / 2}
                  y={toSvgY(slot.y0 + slot.h / 2) - 52}
                  textAnchor="middle"
                  fontSize={42}
                  fontWeight="700"
                  fill="var(--accent-primary)"
                >
                  REDACTED (PG17)
                </text>
                <text
                  x={slot.x0 + slot.w / 2}
                  y={toSvgY(slot.y0 + slot.h / 2) + 8}
                  textAnchor="middle"
                  fontSize={38}
                  fontWeight="600"
                  fill="var(--text-secondary)"
                >
                  {slot.hopShort}
                </text>
                <text
                  x={slot.x0 + slot.w / 2}
                  y={toSvgY(slot.y0 + slot.h / 2) + 66}
                  textAnchor="middle"
                  fontSize={34}
                  fontFamily="monospace"
                  fill="var(--text-muted)"
                >
                  {slot.artworkId.toUpperCase()} • 0B JSON
                </text>
              </g>
            ))}

          {/* Mounted Framed Fine-Art Works */}
          {effectivePlacements.map((p) => {
            const art = artworksById.get(p.artwork_id);
            if (!art) return null;

            const diag = diagnosticsByPlacement.get(p.id);
            const w = p.x1 - p.x0;
            const h = p.y1 - p.y0;
            const topY = toSvgY(p.y1);
            const isSelected = selectedArtworkId === art.id;
            const isDraggingThis =
              drag?.kind === "artwork" && drag.placementId === p.id;
            const isColliding =
              activeDragCollisions.has(p.id) || reboundPlacementId === p.id;
            const isPeakBreach = Boolean(diag?.isPeakLuxBreach);
            const isDoseOnlyBreach = Boolean(
              diag && !diag.isPeakLuxBreach && diag.isAnnualDoseBreach
            );
            const hasLuxHazard = isPeakBreach || isDoseOnlyBreach;
            const hasHeightHazard = Boolean(
              diag && (diag.isWheelchairHighBreach || diag.isTooLowBreach)
            );
            const showHeroBanner = primaryBannerPlacementId === p.id;

            const frameBorder = 24;
            const matBorder = 32;

            let heroBannerText = "";
            if (diag && showHeroBanner) {
              if (isPeakBreach) {
                heroBannerText = `SPOTLIGHT FADE: ${diag.pointLux} Lux (Max Safe ${art.max_lux} lx)`;
              } else if (isDoseOnlyBreach) {
                heroBannerText = `46-DAY LIGHT DOSE OVER ANNUAL PAPER CAP`;
              } else if (hasHeightHazard) {
                heroBannerText = `HUNG ${diag.inchesAboveWheelchairZone}" ABOVE WHEELCHAIR COMFORT ZONE`;
              }
            }

            return (
              <g
                key={p.id}
                role="button"
                tabIndex={0}
                aria-label={`${art.id.toUpperCase()}: ${art.title}, ${diag ? `${diag.pointLux} lux` : ""}`}
                className={
                  reboundPlacementId === p.id
                    ? "animate-spring-rebound outline-none"
                    : "outline-none"
                }
                style={{ cursor: isDraggingThis ? "grabbing" : "grab" }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectArtwork(art.id);
                  }
                }}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  (e.currentTarget as SVGGElement).setPointerCapture(
                    e.pointerId
                  );
                  onSelectArtwork(art.id);
                  const coords = clientToWallMm(e.clientX, e.clientY);
                  if (!coords) return;
                  setDrag({
                    kind: "artwork",
                    placementId: p.id,
                    artworkId: art.id,
                    widthMm: w,
                    heightMm: h,
                    origX0: p.x0,
                    origY0: p.y0,
                    grabOffsetX: coords.xMm - p.x0,
                    grabOffsetY: coords.yMm - p.y0,
                    currX0: p.x0,
                    currY0: p.y0,
                  });
                }}
              >
                {/* ±75mm (6-inch total) Spatial Exclusion Halo Ring */}
                {(showHalosAndStuds ||
                  isSelected ||
                  isDraggingThis ||
                  isColliding) && (
                  <rect
                    x={p.x0 - FRAME_HALO_PAD_MM}
                    y={topY - FRAME_HALO_PAD_MM}
                    width={w + FRAME_HALO_PAD_MM * 2}
                    height={h + FRAME_HALO_PAD_MM * 2}
                    rx={18}
                    fill={
                      isColliding
                        ? "rgba(225, 29, 72, 0.16)"
                        : "rgba(24, 78, 119, 0.05)"
                    }
                    stroke={
                      isColliding
                        ? "#e11d48"
                        : isSelected
                          ? "var(--accent-primary)"
                          : "rgba(120, 113, 108, 0.45)"
                    }
                    strokeWidth={isColliding ? 12 : isSelected ? 9 : 5}
                    strokeDasharray={isColliding ? "none" : "20 14"}
                  />
                )}

                {/* Hazard Pulsing Glow Behind Peak-Lux Endangered Paper Works */}
                {isPeakBreach && (
                  <rect
                    x={p.x0 - 20}
                    y={topY - 20}
                    width={w + 40}
                    height={h + 40}
                    rx={14}
                    fill="none"
                    stroke="#e11d48"
                    strokeWidth={13}
                    className="animate-hazard-pulse"
                  />
                )}

                {/* Museum Frame + Archival Rag Mat + SVG Art Plate */}
                <g filter="url(#museumFrameShadow)">
                  <rect
                    x={p.x0}
                    y={topY}
                    width={w}
                    height={h}
                    rx={6}
                    fill="var(--frame-wood)"
                    stroke="rgba(214, 197, 169, 0.42)"
                    strokeWidth={4}
                  />
                  <rect
                    x={p.x0 + frameBorder}
                    y={topY + frameBorder}
                    width={Math.max(40, w - frameBorder * 2)}
                    height={Math.max(40, h - frameBorder * 2)}
                    fill="var(--frame-mat)"
                  />
                  <image
                    href={art.plate_asset}
                    x={p.x0 + frameBorder + matBorder}
                    y={topY + frameBorder + matBorder}
                    width={Math.max(20, w - (frameBorder + matBorder) * 2)}
                    height={Math.max(20, h - (frameBorder + matBorder) * 2)}
                    preserveAspectRatio="xMidYMid slice"
                  />
                </g>

                {/* Crisp Telemetry Pill Directly Under Each Frame (Guaranteed inside pill bounds) */}
                {diag && (
                  <g transform={`translate(${p.centerX}, ${topY + h + 56})`}>
                    <rect
                      x={-235}
                      y={-38}
                      width={470}
                      height={60}
                      rx={14}
                      fill={
                        isPeakBreach
                          ? "#be123c"
                          : hasHeightHazard || isDoseOnlyBreach
                            ? "#b45309"
                            : "rgba(23, 22, 20, 0.85)"
                      }
                    />
                    <text
                      x={0}
                      y={4}
                      textAnchor="middle"
                      fontSize={38}
                      fontWeight="700"
                      fontFamily="monospace"
                      fill="#ffffff"
                    >
                      {diag.pointLux.toFixed(1)}/{art.max_lux}lx •{" "}
                      {mmToInchesStr(p.centerY)}
                    </text>
                  </g>
                )}

                {/* Single High-Visibility Plain-English Hero Callout Above Primary/Selected Hazard (Generous 1080mm pill width, zero clipping!) */}
                {showHeroBanner && heroBannerText && (
                  <g
                    transform={`translate(${Math.max(600, Math.min(WALL_W - 600, p.centerX))}, ${topY - 88})`}
                  >
                    <rect
                      x={-550}
                      y={-62}
                      width={1100}
                      height={84}
                      rx={20}
                      fill={hasLuxHazard ? "#be123c" : "#b45309"}
                    />
                    <polygon
                      points="-22,22 22,22 0,48"
                      fill={hasLuxHazard ? "#be123c" : "#b45309"}
                    />
                    <text
                      x={0}
                      y={-8}
                      textAnchor="middle"
                      fontSize={41}
                      fontWeight="700"
                      fill="#ffffff"
                    >
                      {heroBannerText}
                    </text>
                  </g>
                )}

                {/* Live Floating Coordinate HUD While Dragging */}
                {isDraggingThis && diag && (
                  <g
                    transform={`translate(${Math.max(580, Math.min(WALL_W - 580, p.centerX))}, ${topY - 182})`}
                  >
                    <rect
                      x={-540}
                      y={-58}
                      width={1080}
                      height={80}
                      rx={18}
                      fill={isColliding ? "#be123c" : "#0f172a"}
                    />
                    <text
                      x={0}
                      y={-6}
                      textAnchor="middle"
                      fontSize={40}
                      fontWeight="700"
                      fontFamily="monospace"
                      fill="#ffffff"
                    >
                      {isColliding
                        ? 'COLLISION (<6" / 150mm HALO) — RELEASE TO TEST 409!'
                        : `X ${mmToMetersStr(p.x0)} • Center ${mmToInchesStr(p.centerY)} • ${diag.pointLux} Lux`}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Ceiling Spotlight Extruded Track Rail & Draggable Fixtures + Wall Aim Crosshairs */}
          <rect
            x={120}
            y={toSvgY(3475)}
            width={WALL_W - 240}
            height={44}
            rx={12}
            fill="var(--wall-track)"
          />

          {showSpotlights &&
            spotlights.map((sp, idx) => {
              const mountSvgY = toSvgY(sp.mount_y_mm);
              const aimSvgY = toSvgY(sp.aim_y_mm);
              const shortCode = `S${idx + 1}`;
              return (
                <g key={`fixture-${sp.id}`}>
                  {/* Dashed Aim Guideline */}
                  <line
                    x1={sp.rail_x_mm}
                    y1={mountSvgY + 45}
                    x2={sp.aim_x_mm}
                    y2={aimSvgY}
                    stroke="rgba(245, 158, 11, 0.35)"
                    strokeWidth={4}
                    strokeDasharray="16 16"
                    style={{ pointerEvents: "none" }}
                  />

                  {/* Draggable Ceiling Fixture Canister */}
                  <g
                    style={{ cursor: "ew-resize" }}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      (e.currentTarget as SVGGElement).setPointerCapture(
                        e.pointerId
                      );
                      setDrag({
                        kind: "spot-rail",
                        spotlightId: sp.id,
                        currRailX: sp.rail_x_mm,
                      });
                    }}
                  >
                    <rect
                      x={sp.rail_x_mm - 105}
                      y={mountSvgY - 44}
                      width={210}
                      height={94}
                      rx={18}
                      fill="#18181b"
                      stroke="#f59e0b"
                      strokeWidth={7}
                    />
                    <text
                      x={sp.rail_x_mm}
                      y={mountSvgY + 17}
                      textAnchor="middle"
                      fontSize={44}
                      fontWeight="700"
                      fontFamily="monospace"
                      fill="#fbbf24"
                    >
                      {shortCode} {sp.dimmer_pct}%
                    </text>
                  </g>

                  {/* Draggable Wall Beam Aim Target Crosshair */}
                  <g
                    style={{ cursor: "move" }}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      (e.currentTarget as SVGGElement).setPointerCapture(
                        e.pointerId
                      );
                      setDrag({
                        kind: "spot-aim",
                        spotlightId: sp.id,
                        currAimX: sp.aim_x_mm,
                        currAimY: sp.aim_y_mm,
                      });
                    }}
                  >
                    <circle
                      cx={sp.aim_x_mm}
                      cy={aimSvgY}
                      r={56}
                      fill="rgba(245, 158, 11, 0.18)"
                      stroke="#f59e0b"
                      strokeWidth={7}
                    />
                    <line
                      x1={sp.aim_x_mm - 34}
                      y1={aimSvgY}
                      x2={sp.aim_x_mm + 34}
                      y2={aimSvgY}
                      stroke="#f59e0b"
                      strokeWidth={5}
                    />
                    <line
                      x1={sp.aim_x_mm}
                      y1={aimSvgY - 34}
                      x2={sp.aim_x_mm}
                      y2={aimSvgY + 34}
                      stroke="#f59e0b"
                      strokeWidth={5}
                    />
                  </g>
                </g>
              );
            })}

          {/* Architectural Baseboard Plinth & Oak Gallery Floor + Metric/Imperial Scale Ruler */}
          <rect
            x={0}
            y={WALL_H - 55}
            width={WALL_W}
            height={55}
            fill="var(--wall-plinth)"
          />
          <rect
            x={-360}
            y={WALL_H}
            width={10180}
            height={280}
            fill="var(--wall-floor)"
          />

          {Array.from({ length: 10 }, (_, meter) => {
            const x = meter * 1000;
            const feet = (meter * 3.28084).toFixed(1);
            return (
              <g key={`tick-${meter}`} transform={`translate(${x}, ${WALL_H})`}>
                <line
                  x1={0}
                  y1={0}
                  x2={0}
                  y2={48}
                  stroke="#ffffff"
                  strokeOpacity={0.75}
                  strokeWidth={6}
                />
                <text
                  x={0}
                  y={122}
                  textAnchor="middle"
                  fontSize={48}
                  fontWeight="700"
                  fontFamily="monospace"
                  fill="#ffffff"
                >
                  {meter}m ({feet}ft)
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
