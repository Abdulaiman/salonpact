"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Accessibility,
  Eye,
  Lightbulb,
  Magnet,
  RotateCcw,
  Ruler,
  Sparkles,
  Users,
  X,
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
import {
  formatCatalogueNo,
  FrameStyleKind,
  resolveFrameStyle,
} from "@/lib/curatorial-formatting";

interface GalleryRoomSpaceProps {
  artworksById: Map<string, ArtworkRecord>;
  placements: ParsedPlacement[];
  spotlights: TrackSpotlight[];
  selectedArtworkId: string;
  isHarmonizing: boolean;
  isBusySolver: boolean;
  activePersona: PersonaId;
  reboundInfo: { placementId: string; dxPx: number } | null;
  wheelchairVisitorX: number;
  standingVisitorX: number;
  onChangeWheelchairVisitorX: (xMm: number) => void;
  onChangeStandingVisitorX: (xMm: number) => void;
  onSelectArtworkOnWall: (artworkId: string, openDrawer: boolean) => void;
  onOpenVisitorPov: (artworkId: string, initialMode: "wheelchair" | "standing") => void;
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
  onHarmonizeRoom: () => void;
  onQuickFixArtwork: (artworkId: string) => void;
  onResetRoom: () => void;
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
    }
  | {
      kind: "visitor-wheelchair";
      grabOffsetX: number;
    }
  | {
      kind: "visitor-standing";
      grabOffsetX: number;
    };

const WALL_W = CANONICAL_NORTH_WALL.width_mm; // 9000
const WALL_H = CANONICAL_NORTH_WALL.height_mm; // 3600
const FLOOR_SVG_Y = WALL_H; // 3600

function toSvgY(yMmFromFloor: number): number {
  return FLOOR_SVG_Y - yMmFromFloor;
}

function renderBespokeFrame(
  style: FrameStyleKind,
  x0: number,
  topY: number,
  w: number,
  h: number,
  plateAsset: string
) {
  if (style === "bronze-shadowbox") {
    const pad = 28;
    const ix = x0 + pad;
    const iy = topY + pad;
    const iw = Math.max(40, w - pad * 2);
    const ih = Math.max(40, h - pad * 2);
    return (
      <g>
        <rect
          x={x0}
          y={topY}
          width={w}
          height={h}
          rx={8}
          fill="#201d1a"
          stroke="#493f35"
          strokeWidth={5}
        />
        <rect
          x={x0 + 10}
          y={topY + 10}
          width={w - 20}
          height={h - 20}
          rx={4}
          fill="#161412"
        />
        <image
          href={plateAsset}
          x={ix}
          y={iy}
          width={iw}
          height={ih}
          preserveAspectRatio="xMidYMid slice"
        />
        {/* 4 Brass Mounting Cleats */}
        {[
          [ix - 4, iy + 24],
          [ix + iw - 8, iy + 24],
          [ix - 4, iy + ih - 36],
          [ix + iw - 8, iy + ih - 36],
        ].map(([cx, cy], idx) => (
          <rect
            key={idx}
            x={cx}
            y={cy}
            width={12}
            height={14}
            rx={2}
            fill="#c9a25b"
          />
        ))}
      </g>
    );
  }

  if (style === "antique-gilt-oil") {
    const fw = 28;
    const liner = 10;
    const ix = x0 + fw + liner;
    const iy = topY + fw + liner;
    const iw = Math.max(40, w - (fw + liner) * 2);
    const ih = Math.max(40, h - (fw + liner) * 2);
    return (
      <g>
        {/* 4-Trapezoid 45-deg Mitered Gilt-Walnut Cove Frame */}
        <polygon
          points={`${x0},${topY} ${x0 + w},${topY} ${x0 + w - fw},${topY + fw} ${x0 + fw},${topY + fw}`}
          fill="#9e7a3d"
        />
        <polygon
          points={`${x0 + w},${topY} ${x0 + w},${topY + h} ${x0 + w - fw},${topY + h - fw} ${x0 + w - fw},${topY + fw}`}
          fill="#7c5d2b"
        />
        <polygon
          points={`${x0},${topY + h} ${x0 + w},${topY + h} ${x0 + w - fw},${topY + h - fw} ${x0 + fw},${topY + h - fw}`}
          fill="#5c431d"
        />
        <polygon
          points={`${x0},${topY} ${x0 + fw},${topY + fw} ${x0 + fw},${topY + h - fw} ${x0},${topY + h}`}
          fill="#886833"
        />
        {/* Raw Belgian Linen Liner */}
        <rect
          x={x0 + fw}
          y={topY + fw}
          width={w - fw * 2}
          height={h - fw * 2}
          fill="#dfd5c3"
          stroke="#c8a25a"
          strokeWidth={3}
        />
        <image
          href={plateAsset}
          x={ix}
          y={iy}
          width={iw}
          height={ih}
          preserveAspectRatio="xMidYMid slice"
        />
      </g>
    );
  }

  if (style === "modernist-floater") {
    const fw = 15;
    const gap = 9;
    const ix = x0 + fw + gap;
    const iy = topY + fw + gap;
    const iw = Math.max(40, w - (fw + gap) * 2);
    const ih = Math.max(40, h - (fw + gap) * 2);
    return (
      <g>
        <rect x={x0} y={topY} width={w} height={h} rx={4} fill="#3a2e25" />
        {/* Dark Shadow-Gap Floater Reveal */}
        <rect
          x={x0 + fw}
          y={topY + fw}
          width={w - fw * 2}
          height={h - fw * 2}
          fill="#151310"
        />
        <image
          href={plateAsset}
          x={ix}
          y={iy}
          width={iw}
          height={ih}
          preserveAspectRatio="xMidYMid slice"
        />
      </g>
    );
  }

  // Glazed Matted Works on Paper (maple-rag-glazed or walnut-silk-glazed)
  const isMaple = style === "maple-rag-glazed";
  const cTop = isMaple ? "#c9aa7e" : "#3d322a";
  const cRight = isMaple ? "#ab8b5f" : "#2b231d";
  const cBottom = isMaple ? "#8f7149" : "#1d1713";
  const cLeft = isMaple ? "#ba9b6f" : "#342a23";
  const matColor = isMaple ? "#faf7f0" : "#f2ece0";

  const fw = 20;
  const mat = 34;
  const ix = x0 + fw + mat;
  const iy = topY + fw + mat;
  const iw = Math.max(30, w - (fw + mat) * 2);
  const ih = Math.max(30, h - (fw + mat) * 2);

  return (
    <g>
      {/* 45-Degree Mitered Wood Molding */}
      <polygon
        points={`${x0},${topY} ${x0 + w},${topY} ${x0 + w - fw},${topY + fw} ${x0 + fw},${topY + fw}`}
        fill={cTop}
      />
      <polygon
        points={`${x0 + w},${topY} ${x0 + w},${topY + h} ${x0 + w - fw},${topY + h - fw} ${x0 + w - fw},${topY + fw}`}
        fill={cRight}
      />
      <polygon
        points={`${x0},${topY + h} ${x0 + w},${topY + h} ${x0 + w - fw},${topY + h - fw} ${x0 + fw},${topY + h - fw}`}
        fill={cBottom}
      />
      <polygon
        points={`${x0},${topY} ${x0 + fw},${topY + fw} ${x0 + fw},${topY + h - fw} ${x0},${topY + h}`}
        fill={cLeft}
      />

      {/* 8-Ply Archival Cotton-Rag / Kozo Silk Matboard */}
      <rect
        x={x0 + fw}
        y={topY + fw}
        width={w - fw * 2}
        height={h - fw * 2}
        fill={matColor}
      />

      {/* Artwork Plate */}
      <image
        href={plateAsset}
        x={ix}
        y={iy}
        width={iw}
        height={ih}
        preserveAspectRatio="xMidYMid slice"
      />

      {/* Recessed 45-Degree Mat Bevel Shadow (Top/Left) & Bright Core Lip (Bottom/Right) */}
      <polyline
        points={`${ix},${iy + ih} ${ix},${iy} ${ix + iw},${iy}`}
        fill="none"
        stroke="rgba(35, 30, 24, 0.22)"
        strokeWidth={3.5}
      />
      <polyline
        points={`${ix},${iy + ih} ${ix + iw},${iy + ih} ${ix + iw},${iy}`}
        fill="none"
        stroke="#ffffff"
        strokeWidth={3}
      />

      {/* Subtle Diagonal UV Museum Glass Glazing Sheen */}
      <polygon
        points={`${x0 + fw},${topY + fw} ${x0 + fw + (w - fw * 2) * 0.54},${topY + fw} ${x0 + fw + (w - fw * 2) * 0.18},${topY + h - fw} ${x0 + fw},${topY + h - fw}`}
        fill="rgba(255, 255, 255, 0.085)"
        style={{ pointerEvents: "none" }}
      />
    </g>
  );
}

export function GalleryRoomSpace({
  artworksById,
  placements,
  spotlights,
  selectedArtworkId,
  isHarmonizing,
  isBusySolver,
  activePersona,
  reboundInfo,
  wheelchairVisitorX,
  standingVisitorX,
  onChangeWheelchairVisitorX,
  onChangeStandingVisitorX,
  onSelectArtworkOnWall,
  onOpenVisitorPov,
  onCommitPlacement,
  onUpdateSpotlightLocal,
  onCommitSpotlight,
  onHarmonizeRoom,
  onQuickFixArtwork,
  onResetRoom,
}: GalleryRoomSpaceProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [showVisitors, setShowVisitors] = useState(true);
  const [showSightlineBand, setShowSightlineBand] = useState(true);
  const [showLightingPopover, setShowLightingPopover] = useState(false);
  const [focusedSpotlightId, setFocusedSpotlightId] = useState<string | null>(
    null
  );
  const [showInstallerGuides, setShowInstallerGuides] = useState(false);
  const [snapToHorizon, setSnapToHorizon] = useState(true);
  const [hoveredArtworkId, setHoveredArtworkId] = useState<string | null>(null);
  const [snapPulseKey, setSnapPulseKey] = useState(0);
  const [drag, setDrag] = useState<DragMode | null>(null);

  // Zero-re-render pointer velocity pendulum physics ref
  const dragPhysicsRef = useRef<{
    el: SVGGElement | null;
    lastClientX: number;
    lastTime: number;
    tiltDeg: number;
    massFactor: number;
    wasSnapped: boolean;
    decayRaf: number | null;
  }>({
    el: null,
    lastClientX: 0,
    lastTime: 0,
    tiltDeg: 0,
    massFactor: 0.2,
    wasSnapped: false,
    decayRaf: null,
  });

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

  // Live 6-inch (150mm) Spacer Caliper calculation during active drag
  const activeDragCaliper = useMemo(() => {
    if (!drag || drag.kind !== "artwork") return null;
    const cx0 = drag.currX0;
    const cx1 = cx0 + drag.widthMm;
    const cy0 = drag.currY0;
    const cy1 = cy0 + drag.heightMm;

    let bestGap = 9999;
    let lineXStart = 0;
    let lineXEnd = 0;
    let lineY = toSvgY((cy0 + cy1) / 2);

    for (const peer of effectivePlacements) {
      if (peer.id === drag.placementId) continue;
      const vertOverlap =
        cy0 - FRAME_HALO_PAD_MM < peer.y1 + FRAME_HALO_PAD_MM &&
        peer.y0 - FRAME_HALO_PAD_MM < cy1 + FRAME_HALO_PAD_MM;
      if (!vertOverlap) continue;

      if (peer.x1 <= cx0 + 150 && cx0 - peer.x1 < bestGap) {
        bestGap = cx0 - peer.x1;
        lineXStart = peer.x1;
        lineXEnd = cx0;
        lineY = toSvgY((Math.max(cy0, peer.y0) + Math.min(cy1, peer.y1)) / 2);
      } else if (cx1 <= peer.x0 + 150 && peer.x0 - cx1 < bestGap) {
        bestGap = peer.x0 - cx1;
        lineXStart = cx1;
        lineXEnd = peer.x0;
        lineY = toSvgY((Math.max(cy0, peer.y0) + Math.min(cy1, peer.y1)) / 2);
      }
    }

    if (bestGap > 270) return null;
    return {
      gapMm: Math.max(0, Math.round(bestGap)),
      isTooClose: bestGap < 150,
      xStart: Math.min(lineXStart, lineXEnd),
      xEnd: Math.max(lineXStart, lineXEnd),
      svgY: lineY,
    };
  }, [drag, effectivePlacements]);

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

  // Nearest painting in front of each strolling floor visitor
  const nearestToWheelchair = useMemo(() => {
    let best: ParsedPlacement | null = null;
    let bestDist = 750;
    for (const p of effectivePlacements) {
      const d = Math.abs(p.centerX - wheelchairVisitorX);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    }
    return best;
  }, [effectivePlacements, wheelchairVisitorX]);

  const nearestToStanding = useMemo(() => {
    let best: ParsedPlacement | null = null;
    let bestDist = 750;
    for (const p of effectivePlacements) {
      const d = Math.abs(p.centerX - standingVisitorX);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    }
    return best;
  }, [effectivePlacements, standingVisitorX]);

  // Unmounted ghost alcoves when Guest Juror Dr. Lin is viewing (2 studio-tie works stepped aside)
  const steppedAsideGhosts = useMemo(() => {
    if (activePersona !== "juror") return [];
    const presentIds = new Set(placements.map((p) => p.artwork_id));
    return CANONICAL_PLACEMENTS.filter(
      (cp) => cp.wall_id === "wall-north" && !presentIds.has(cp.artwork_id)
    ).map((cp) => {
      const mX = cp.x_frame_mm.match(/\[(\d+),(\d+)\)/);
      const mY = cp.y_frame_mm.match(/\[(\d+),(\d+)\)/);
      const x0 = mX ? Number(mX[1]) : 3180;
      const x1 = mX ? Number(mX[2]) : 3660;
      const y0 = mY ? Number(mY[1]) : 940;
      const y1 = mY ? Number(mY[2]) : 1520;
      return {
        artworkId: cp.artwork_id,
        catNo: formatCatalogueNo(cp.artwork_id),
        x0,
        y0,
        w: x1 - x0,
        h: y1 - y0,
        reason:
          cp.artwork_id === "art-013"
            ? "Shared studio tie"
            : "Thesis advisor tie",
      };
    });
  }, [activePersona, placements]);

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!drag) return;
    const coords = clientToWallMm(e.clientX, e.clientY);
    if (!coords) return;

    if (drag.kind === "artwork") {
      // Velocity-driven pendulum swing physics
      const now = e.timeStamp;
      const phys = dragPhysicsRef.current;
      const dt = Math.max(8, now - phys.lastTime);
      const vx = (e.clientX - phys.lastClientX) / dt;
      const targetTilt = Math.tanh(vx * 0.72) * 1.25;
      phys.tiltDeg += (targetTilt - phys.tiltDeg) * phys.massFactor;
      phys.lastClientX = e.clientX;
      phys.lastTime = now;
      phys.el?.style.setProperty("--drag-tilt", `${phys.tiltDeg.toFixed(3)}deg`);

      if (phys.decayRaf) cancelAnimationFrame(phys.decayRaf);
      const settle = () => {
        phys.tiltDeg *= 0.82;
        if (Math.abs(phys.tiltDeg) < 0.02) {
          phys.tiltDeg = 0;
          phys.el?.style.setProperty("--drag-tilt", "0deg");
          phys.decayRaf = null;
          return;
        }
        phys.el?.style.setProperty(
          "--drag-tilt",
          `${phys.tiltDeg.toFixed(3)}deg`
        );
        phys.decayRaf = requestAnimationFrame(settle);
      };
      phys.decayRaf = requestAnimationFrame(settle);

      const rawX0 = Math.round(coords.xMm - drag.grabOffsetX);
      let rawY0 = Math.round(coords.yMm - drag.grabOffsetY);
      const clampedX0 = Math.max(
        90,
        Math.min(WALL_W - drag.widthMm - 90, rawX0)
      );
      rawY0 = Math.max(320, Math.min(WALL_H - drag.heightMm - 220, rawY0));

      if (snapToHorizon) {
        const candidateCy = rawY0 + drag.heightMm / 2;
        const withinSnap =
          Math.abs(candidateCy - UNIVERSAL_COMFORT_CENTER_MM) <= 85;
        if (withinSnap) {
          rawY0 = Math.round(UNIVERSAL_COMFORT_CENTER_MM - drag.heightMm / 2);
          if (!phys.wasSnapped) {
            phys.wasSnapped = true;
            setSnapPulseKey((k) => k + 1);
          }
        } else {
          phys.wasSnapped = false;
        }
      }

      setDrag({
        ...drag,
        currX0: clampedX0,
        currY0: rawY0,
      });
    } else if (drag.kind === "spot-rail") {
      const nextRailX = Math.max(
        350,
        Math.min(WALL_W - 350, Math.round(coords.xMm))
      );
      setDrag({ ...drag, currRailX: nextRailX });
      onUpdateSpotlightLocal(drag.spotlightId, { rail_x_mm: nextRailX });
    } else if (drag.kind === "spot-aim") {
      const nextAimX = Math.max(
        220,
        Math.min(WALL_W - 220, Math.round(coords.xMm))
      );
      const nextAimY = Math.max(520, Math.min(3050, Math.round(coords.yMm)));
      setDrag({ ...drag, currAimX: nextAimX, currAimY: nextAimY });
      onUpdateSpotlightLocal(drag.spotlightId, {
        aim_x_mm: nextAimX,
        aim_y_mm: nextAimY,
      });
    } else if (drag.kind === "visitor-wheelchair") {
      const nextX = Math.max(
        380,
        Math.min(WALL_W - 380, Math.round(coords.xMm - drag.grabOffsetX))
      );
      onChangeWheelchairVisitorX(nextX);
    } else if (drag.kind === "visitor-standing") {
      const nextX = Math.max(
        380,
        Math.min(WALL_W - 380, Math.round(coords.xMm - drag.grabOffsetX))
      );
      onChangeStandingVisitorX(nextX);
    }
  };

  const handlePointerUp = async () => {
    if (!drag) return;
    const finished = drag;
    const phys = dragPhysicsRef.current;
    phys.el?.style.setProperty("--drag-tilt", "0deg");
    setDrag(null);

    if (finished.kind === "artwork") {
      const movedDistance =
        Math.abs(finished.currX0 - finished.origX0) +
        Math.abs(finished.currY0 - finished.origY0);
      if (movedDistance < 4) {
        // Pure click on painting -> open slide-over curatorial placard!
        onSelectArtworkOnWall(finished.artworkId, true);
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

  // Active hovered or dragged placement for clean single glassmorphic whisper card
  const whisperPlacement = useMemo(() => {
    if (drag?.kind === "artwork") {
      return (
        effectivePlacements.find((p) => p.id === drag.placementId) ?? null
      );
    }
    if (hoveredArtworkId) {
      return (
        effectivePlacements.find((p) => p.artwork_id === hoveredArtworkId) ??
        null
      );
    }
    return null;
  }, [drag, hoveredArtworkId, effectivePlacements]);

  const whisperArt = whisperPlacement
    ? artworksById.get(whisperPlacement.artwork_id) ?? null
    : null;
  const whisperDiag = whisperPlacement
    ? diagnosticsByPlacement.get(whisperPlacement.id) ?? null
    : null;

  // Dynamic head tilt angles for strolling floor visitors
  const wheelchairHeadTiltDeg = nearestToWheelchair
    ? Math.max(
        -26,
        Math.min(10, -((nearestToWheelchair.centerY - 1092) * 0.035))
      )
    : -6;
  const standingHeadTiltDeg = nearestToStanding
    ? Math.max(
        -20,
        Math.min(14, -((nearestToStanding.centerY - 1448) * 0.032))
      )
    : 2;

  return (
    <div className="relative w-full flex flex-col items-center">
      {/* Main Architectural Room Viewport Frame */}
      <div className="surface-card relative w-full rounded-3xl overflow-hidden">
        {/* Quiet Floating Top-Right Studio Controls inside the Room */}
        <div className="absolute top-3 right-3 z-20 flex flex-wrap items-center gap-1.5">
          <div className="surface-floating-dock inline-flex items-center gap-1 p-1 rounded-full">
            <button
              type="button"
              onClick={() => setShowVisitors((v) => !v)}
              className="px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
              style={
                showVisitors
                  ? {
                      backgroundColor: "var(--accent-soft)",
                      color: "var(--accent-primary)",
                    }
                  : { color: "var(--text-secondary)" }
              }
              title="Stroll gallery visitors across the floor to inspect eye-level comfort"
            >
              <Users className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Visitors</span>
            </button>

            <button
              type="button"
              onClick={() => setShowSightlineBand((v) => !v)}
              className="px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
              style={
                showSightlineBand
                  ? {
                      backgroundColor: "var(--safe-bg)",
                      color: "var(--safe-fg)",
                    }
                  : { color: "var(--text-secondary)" }
              }
              title="Toggle 43-inch to 57-inch shared viewing horizon silk guide"
            >
              <Accessibility className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Horizon</span>
            </button>

            <button
              type="button"
              onClick={() => setShowLightingPopover((v) => !v)}
              className="px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
              style={
                showLightingPopover
                  ? {
                      backgroundColor: "var(--accent-brass-soft)",
                      color: "var(--accent-brass)",
                    }
                  : { color: "var(--text-secondary)" }
              }
              title="Adjust ceiling track lamp dimmers & beam aim"
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Track Lamps</span>
            </button>

            <button
              type="button"
              onClick={() => setShowInstallerGuides((v) => !v)}
              className="px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
              style={
                showInstallerGuides
                  ? {
                      backgroundColor: "var(--accent-soft)",
                      color: "var(--accent-primary)",
                    }
                  : { color: "var(--text-secondary)" }
              }
              title="Reveal 6-inch breathing room halos & wall studs"
            >
              <Ruler className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">6″ Guides</span>
            </button>

            <button
              type="button"
              onClick={() => setSnapToHorizon((v) => !v)}
              className="px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1 transition-all cursor-pointer"
              style={
                snapToHorizon
                  ? {
                      backgroundColor: "var(--safe-bg)",
                      color: "var(--safe-fg)",
                    }
                  : { color: "var(--text-muted)" }
              }
              title="Magnetically settle frames onto the 49.2-inch shared horizon"
            >
              <Magnet className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            disabled={isBusySolver}
            onClick={onHarmonizeRoom}
            className="surface-floating-dock px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-transform active:scale-98 disabled:opacity-60"
            style={{
              backgroundColor: "var(--accent-primary)",
              color: "var(--accent-primary-fg)",
            }}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Harmonize</span>
          </button>

          <button
            type="button"
            disabled={isBusySolver}
            onClick={onResetRoom}
            className="surface-floating-dock p-1.5 rounded-full cursor-pointer hover:opacity-80"
            style={{ color: "var(--text-secondary)" }}
            title="Restore initial opening hang"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* On-Demand Floating Knurled-Brass Track Lamp Dimmer Popover */}
        {showLightingPopover && (
          <div className="surface-floating-dock absolute top-14 right-3 z-30 w-80 sm:w-96 rounded-2xl p-3.5 space-y-2.5 animate-velvet-enter">
            <div className="flex items-center justify-between">
              <div>
                <div className="type-section-eyebrow">
                  Ceiling Track Lighting Rig
                </div>
                <p
                  className="text-[11px]"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Dim lamps or drag fixtures &amp; golden focus rings on the
                  wall
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowLightingPopover(false)}
                className="p-1 rounded-lg cursor-pointer"
                style={{ color: "var(--text-muted)" }}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {spotlights.map((sp, idx) => (
              <div
                key={sp.id}
                onMouseEnter={() => setFocusedSpotlightId(sp.id)}
                onMouseLeave={() => setFocusedSpotlightId(null)}
                className="p-2.5 rounded-xl border flex items-center justify-between gap-3 text-xs"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor:
                    focusedSpotlightId === sp.id
                      ? "var(--border-brass)"
                      : "var(--border-subtle)",
                }}
              >
                <div className="min-w-0">
                  <div className="font-semibold truncate">
                    Lamp S{idx + 1} · {sp.label.replace(/^Track S\d\s*/, "")}
                  </div>
                  <div
                    className="type-caliper-mono text-[10px]"
                    style={{ color: "var(--text-muted)" }}
                  >
                    Track {mmToMetersStr(sp.rail_x_mm)} → Aim{" "}
                    {mmToMetersStr(sp.aim_x_mm)}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={sp.dimmer_pct}
                    aria-label={`${sp.label} dimmer`}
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
                    className="brass-dimmer w-24"
                  />
                  <span className="type-caliper-mono font-semibold w-8 text-right">
                    {sp.dimmer_pct}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Single Floating Glassmorphic Frame Whisper Tooltip (Only on Hover or Active Drag — Zero Permanent Wall Clutter) */}
        {whisperPlacement && whisperArt && whisperDiag && (
          <div
            className="surface-floating-dock absolute top-3 left-3 z-20 max-w-md px-3.5 py-2 rounded-2xl flex items-center gap-3 pointer-events-auto animate-velvet-enter"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className="font-editorial italic text-xs font-semibold"
                  style={{ color: "var(--accent-brass)" }}
                >
                  {formatCatalogueNo(whisperArt.id)}
                </span>
                <span className="font-editorial font-semibold text-sm truncate">
                  {whisperArt.title}
                </span>
              </div>
              <div
                className="text-[11px] flex items-center gap-2 flex-wrap"
                style={{ color: "var(--text-secondary)" }}
              >
                <span className="type-caliper-mono">
                  {whisperDiag.pointLux} / {whisperArt.max_lux} lx ·{" "}
                  {mmToInchesStr(whisperPlacement.centerY)} center
                </span>
                {whisperDiag.isPeakLuxBreach && (
                  <span
                    className="font-semibold"
                    style={{ color: "var(--hazard-fg)" }}
                  >
                    · Warm glare on fragile paper
                  </span>
                )}
                {!whisperDiag.isPeakLuxBreach &&
                  whisperDiag.isWheelchairHighBreach && (
                    <span
                      className="font-semibold"
                      style={{ color: "var(--warn-fg)" }}
                    >
                      · Above seated gaze
                    </span>
                  )}
              </div>
            </div>

            {!drag && (
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    onOpenVisitorPov(whisperArt.id, "wheelchair")
                  }
                  className="px-2 py-1 rounded-lg text-[11px] font-semibold border flex items-center gap-1 cursor-pointer"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-subtle)",
                  }}
                  title="Preview from 43-inch seated eye level"
                >
                  <Eye className="w-3 h-3" />
                  <span>POV</span>
                </button>
                {!whisperDiag.isAllSafe && (
                  <button
                    type="button"
                    onClick={() => onQuickFixArtwork(whisperArt.id)}
                    className="px-2 py-1 rounded-lg text-[11px] font-semibold cursor-pointer"
                    style={{
                      backgroundColor: "var(--hazard-fg)",
                      color: "#ffffff",
                    }}
                  >
                    Soften
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* 1-Point Perspective Architectural Gallery Room SVG */}
        <div className="w-full overflow-x-auto">
          <svg
            ref={svgRef}
            data-harmonizing={isHarmonizing ? "true" : "false"}
            viewBox="-280 -220 9560 4420"
            preserveAspectRatio="xMidYMid meet"
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="w-full min-w-[720px] h-auto max-h-[calc(100dvh-188px)] min-h-[380px] block select-none touch-none"
            role="group"
            aria-label="North Limestone Gallery Room"
          >
            <defs>
              <linearGradient id="ceilingSoffitGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--ceiling-near)" />
                <stop offset="100%" stopColor="var(--ceiling-far)" />
              </linearGradient>

              <linearGradient id="leftReturnGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="var(--return-wall-outer)" />
                <stop offset="100%" stopColor="var(--return-wall-inner)" />
              </linearGradient>

              <linearGradient id="rightReturnGrad" x1="1" y1="0" x2="0" y2="0">
                <stop offset="0%" stopColor="var(--return-wall-outer)" />
                <stop offset="100%" stopColor="var(--return-wall-inner)" />
              </linearGradient>

              <linearGradient id="plasterWallGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--wall-upper)" />
                <stop offset="56%" stopColor="var(--wall-mid)" />
                <stop offset="100%" stopColor="var(--wall-lower)" />
              </linearGradient>

              <linearGradient id="wallCornerVignette" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="var(--wall-vignette)" />
                <stop offset="9%" stopColor="rgba(0,0,0,0)" />
                <stop offset="91%" stopColor="rgba(0,0,0,0)" />
                <stop offset="100%" stopColor="var(--wall-vignette)" />
              </linearGradient>

              <linearGradient id="galleryFloorGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--floor-far)" />
                <stop offset="100%" stopColor="var(--floor-near)" />
              </linearGradient>

              <linearGradient id="ercoCylinderGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#141312" />
                <stop offset="32%" stopColor="#46433e" />
                <stop offset="68%" stopColor="#262421" />
                <stop offset="100%" stopColor="#0b0a09" />
              </linearGradient>

              <linearGradient id="trackRailGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#423f3b" />
                <stop offset="50%" stopColor="#191816" />
                <stop offset="100%" stopColor="#35322e" />
              </linearGradient>

              <linearGradient id="volumetricConeGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--beam-stop-0)" />
                <stop offset="58%" stopColor="var(--beam-stop-1)" />
                <stop offset="100%" stopColor="var(--beam-stop-2)" />
              </linearGradient>

              <radialGradient id="wallWashPoolGrad" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="var(--beam-stop-0)" />
                <stop offset="62%" stopColor="var(--beam-stop-1)" />
                <stop offset="100%" stopColor="var(--beam-stop-2)" />
              </radialGradient>

              <filter
                id="frameShadowRest"
                x="-18%"
                y="-15%"
                width="140%"
                height="150%"
              >
                <feDropShadow
                  dx="0"
                  dy="8"
                  stdDeviation="6"
                  floodColor="#120f0c"
                  floodOpacity="0.18"
                />
                <feDropShadow
                  dx="0"
                  dy="24"
                  stdDeviation="16"
                  floodColor="#120f0c"
                  floodOpacity="0.22"
                />
              </filter>

              <filter
                id="frameShadowLifted"
                x="-30%"
                y="-25%"
                width="165%"
                height="175%"
              >
                <feDropShadow
                  dx="0"
                  dy="14"
                  stdDeviation="9"
                  floodColor="#120f0c"
                  floodOpacity="0.18"
                />
                <feDropShadow
                  dx="0"
                  dy="48"
                  stdDeviation="30"
                  floodColor="#120f0c"
                  floodOpacity="0.35"
                />
              </filter>

              <filter
                id="softAuraBlur"
                x="-35%"
                y="-35%"
                width="170%"
                height="170%"
              >
                <feGaussianBlur stdDeviation="28" />
              </filter>

              <clipPath id="northWallClip">
                <rect x={0} y={0} width={WALL_W} height={WALL_H} />
              </clipPath>
            </defs>

            {/* 1. Perspective Ceiling Soffit & Shadow-Gap Cove */}
            <polygon
              points="-280,-220 9280,-220 9000,0 0,0"
              fill="url(#ceilingSoffitGrad)"
            />
            <rect x={0} y={0} width={WALL_W} height={26} fill="var(--cove-shadow)" />

            {/* 2. Left & Right Perspective Return Walls */}
            <polygon
              points="-280,-220 0,0 0,3600 -280,4200"
              fill="url(#leftReturnGrad)"
            />
            <polygon
              points="9000,0 9280,-220 9280,4200 9000,3600"
              fill="url(#rightReturnGrad)"
            />

            {/* 3. Main 9.0m x 3.6m Honed Travertine / Venetian Plaster Wall */}
            <rect
              x={0}
              y={0}
              width={WALL_W}
              height={WALL_H}
              fill="url(#plasterWallGrad)"
            />
            {/* Subtle Honed Travertine Ashlar Courses (Ultra-faint stone masonry joints, NOT graph paper) */}
            <g stroke="var(--wall-ashlar)" strokeWidth={3}>
              {[900, 1800, 2700].map((yLine) => (
                <line
                  key={`ash-h-${yLine}`}
                  x1={0}
                  y1={yLine}
                  x2={WALL_W}
                  y2={yLine}
                />
              ))}
              {[1500, 3000, 4500, 6000, 7500].map((xLine) => (
                <line
                  key={`ash-v-${xLine}`}
                  x1={xLine}
                  y1={0}
                  x2={xLine}
                  y2={WALL_H}
                />
              ))}
            </g>
            <rect
              x={0}
              y={0}
              width={WALL_W}
              height={WALL_H}
              fill="url(#wallCornerVignette)"
              style={{ pointerEvents: "none" }}
            />

            {/* Optional Structural Timber/Steel Wall Stud Guides */}
            {showInstallerGuides &&
              CANONICAL_NORTH_WALL.stud_spans.map(([sx0, sx1]) => (
                <rect
                  key={`stud-${sx0}`}
                  x={sx0}
                  y={180}
                  width={sx1 - sx0}
                  height={WALL_H - 270}
                  fill="rgba(154, 107, 47, 0.08)"
                  stroke="rgba(154, 107, 47, 0.28)"
                  strokeDasharray="16 14"
                  strokeWidth={3}
                />
              ))}

            {/* 4. Delicate 43"–57" Shared Viewing Horizon Silk Band (Behind Frames, Never Overlapping Art) */}
            {showSightlineBand && (
              <g style={{ pointerEvents: "none" }}>
                <rect
                  x={0}
                  y={toSvgY(STANDING_EYE_MM)}
                  width={WALL_W}
                  height={STANDING_EYE_MM - ADA_WHEELCHAIR_EYE_MM}
                  fill="rgba(35, 94, 78, 0.055)"
                />
                <line
                  x1={0}
                  y1={toSvgY(UNIVERSAL_COMFORT_CENTER_MM)}
                  x2={WALL_W}
                  y2={toSvgY(UNIVERSAL_COMFORT_CENTER_MM)}
                  stroke="var(--safe-fg)"
                  strokeWidth={4}
                  strokeOpacity={0.32}
                  strokeDasharray="14 14"
                />
                {snapPulseKey > 0 && (
                  <line
                    key={`pulse-${snapPulseKey}`}
                    x1={0}
                    y1={toSvgY(UNIVERSAL_COMFORT_CENTER_MM)}
                    x2={WALL_W}
                    y2={toSvgY(UNIVERSAL_COMFORT_CENTER_MM)}
                    stroke="var(--accent-brass)"
                    className="animate-rail-pulse"
                  />
                )}
                {/* Subtle Right Pilaster Architectural Datum Marks */}
                <text
                  x={9032}
                  y={toSvgY(STANDING_EYE_MM) + 12}
                  fontSize={32}
                  fill="var(--text-muted)"
                >
                  57″
                </text>
                <text
                  x={9032}
                  y={toSvgY(UNIVERSAL_COMFORT_CENTER_MM) + 12}
                  fontSize={33}
                  fontWeight="700"
                  fill="var(--safe-fg)"
                >
                  49.2″★
                </text>
                <text
                  x={9032}
                  y={toSvgY(ADA_WHEELCHAIR_EYE_MM) + 12}
                  fontSize={32}
                  fill="var(--text-muted)"
                >
                  43″
                </text>
              </g>
            )}

            {/* 5. Volumetric Spotlight Cones Pouring From Rotated Lamp Snoots */}
            <g clipPath="url(#northWallClip)" style={{ pointerEvents: "none" }}>
              {spotlights.map((sp) => {
                const pivotX = sp.rail_x_mm;
                const pivotY = toSvgY(sp.mount_y_mm) + 38;
                const aimX = sp.aim_x_mm;
                const aimY = toSvgY(sp.aim_y_mm);
                const rad = Math.atan2(aimY - pivotY, aimX - pivotX);
                const muzzleX = pivotX + 108 * Math.cos(rad);
                const muzzleY = pivotY + 108 * Math.sin(rad);
                const spreadMm = Math.round(sp.beam_half_deg * 39);
                const opacityScale = Math.max(
                  0.03,
                  (sp.dimmer_pct / 100) * 0.94
                );
                const perpX = -Math.sin(rad) * 32;
                const perpY = Math.cos(rad) * 32;
                const poly = `${muzzleX - perpX},${muzzleY - perpY} ${muzzleX + perpX},${muzzleY + perpY} ${aimX + spreadMm},${aimY + 290} ${aimX - spreadMm},${aimY + 290}`;

                return (
                  <g
                    key={`beam-${sp.id}`}
                    className="spotlight-beam-group"
                    opacity={opacityScale}
                  >
                    <polygon points={poly} fill="url(#volumetricConeGrad)" />
                    <ellipse
                      cx={aimX}
                      cy={aimY}
                      rx={spreadMm * 0.95}
                      ry={spreadMm * 0.75}
                      fill="url(#wallWashPoolGrad)"
                    />
                  </g>
                );
              })}
            </g>

            {/* 6. Chipperfield Recessed Shadow-Gap Baseboard Plinth & 1-Point Perspective Floor */}
            <rect
              x={0}
              y={3510}
              width={WALL_W}
              height={12}
              fill="var(--wall-reglet)"
            />
            <rect
              x={0}
              y={3522}
              width={WALL_W}
              height={78}
              fill="var(--wall-plinth)"
            />

            <polygon
              points="0,3600 9000,3600 9280,4200 -280,4200"
              fill="url(#galleryFloorGrad)"
            />

            {/* 1-Point Perspective Radiating Wide-Plank Floor Joinery */}
            <g stroke="var(--floor-plank-line)" strokeWidth={3}>
              {Array.from({ length: 21 }, (_, k) => {
                const xTop = k * 450;
                const xBot = 4500 + (xTop - 4500) * 1.3333;
                return (
                  <line
                    key={`plank-${k}`}
                    x1={xTop}
                    y1={3600}
                    x2={xBot}
                    y2={4200}
                  />
                );
              })}
              <line x1={-120} y1={3780} x2={9120} y2={3780} strokeOpacity={0.5} />
              <line x1={-210} y1={3985} x2={9210} y2={3985} strokeOpacity={0.5} />
            </g>

            {/* Soft Golden Floor Light-Bounce Pools Under Active Spotlights */}
            <g style={{ pointerEvents: "none" }}>
              {spotlights.map((sp) => {
                const spreadMm = Math.round(sp.beam_half_deg * 40);
                return (
                  <ellipse
                    key={`bounce-${sp.id}`}
                    cx={sp.aim_x_mm}
                    cy={3750}
                    rx={spreadMm * 1.12}
                    ry={105}
                    fill="url(#wallWashPoolGrad)"
                    opacity={Math.max(0.02, (sp.dimmer_pct / 100) * 0.34)}
                  />
                );
              })}
            </g>

            {/* Subtle Inlaid Brass Architectural Floor Markers (1m .. 8m) */}
            <g style={{ pointerEvents: "none" }}>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((m) => {
                const xTop = m * 1000;
                const xApron = 4500 + (xTop - 4500) * 1.28;
                return (
                  <text
                    key={`brass-m-${m}`}
                    x={xApron}
                    y={4152}
                    textAnchor="middle"
                    fontSize={31}
                    fontFamily="var(--font-cormorant), Georgia, serif"
                    fontStyle="italic"
                    fill="var(--text-primary)"
                    opacity={0.42}
                  >
                    {m}.0m
                  </text>
                );
              })}
            </g>

            {/* 7. Unmounted Wall Ghost Alcoves (Guest Juror Dr. Lin View: 2 Studio-Tie Works Stepped Aside) */}
            {activePersona === "juror" &&
              steppedAsideGhosts.map((g) => (
                <g
                  key={`ghost-${g.artworkId}`}
                  style={{ pointerEvents: "none" }}
                >
                  {/* Faint dust-shadow impression on plaster */}
                  <rect
                    x={g.x0}
                    y={toSvgY(g.y0 + g.h)}
                    width={g.w}
                    height={g.h}
                    rx={6}
                    fill="rgba(27, 25, 22, 0.038)"
                    stroke="var(--border-strong)"
                    strokeWidth={3}
                    strokeDasharray="12 10"
                  />
                  {/* Empty Brass Picture Hook */}
                  <circle
                    cx={g.x0 + g.w / 2}
                    cy={toSvgY(g.y0 + g.h) + 46}
                    r={9}
                    fill="var(--accent-brass)"
                  />
                  {/* Quiet Curatorial Linen Slip */}
                  <rect
                    x={g.x0 + g.w / 2 - 155}
                    y={toSvgY(g.y0 + g.h / 2) - 56}
                    width={310}
                    height={112}
                    rx={8}
                    fill="var(--placard-bg)"
                    stroke="var(--border-subtle)"
                    strokeWidth={3}
                  />
                  <text
                    x={g.x0 + g.w / 2}
                    y={toSvgY(g.y0 + g.h / 2) - 12}
                    textAnchor="middle"
                    fontSize={36}
                    fontFamily="var(--font-cormorant), Georgia, serif"
                    fontStyle="italic"
                    fontWeight="600"
                    fill="var(--text-primary)"
                  >
                    Stepped Aside
                  </text>
                  <text
                    x={g.x0 + g.w / 2}
                    y={toSvgY(g.y0 + g.h / 2) + 32}
                    textAnchor="middle"
                    fontSize={26}
                    fill="var(--text-muted)"
                  >
                    {g.catNo} · {g.reason}
                  </text>
                </g>
              ))}

            {/* 8. Mounted Framed Fine-Art Collection */}
            {effectivePlacements.map((p, idx) => {
              const art = artworksById.get(p.artwork_id);
              if (!art) return null;

              const diag = diagnosticsByPlacement.get(p.id);
              const w = p.x1 - p.x0;
              const h = p.y1 - p.y0;
              const topY = toSvgY(p.y1);
              const isSelected = selectedArtworkId === art.id;
              const isDraggingThis =
                drag?.kind === "artwork" && drag.placementId === p.id;
              const isRebounding = reboundInfo?.placementId === p.id;
              const isColliding =
                activeDragCollisions.has(p.id) || isRebounding;

              const isPeakLuxIssue = Boolean(diag?.isPeakLuxBreach);
              const isDoseOrHeightIssue = Boolean(
                diag &&
                  !diag.isPeakLuxBreach &&
                  (diag.isAnnualDoseBreach ||
                    diag.isWheelchairHighBreach ||
                    diag.isTooLowBreach)
              );

              const frameStyle = resolveFrameStyle(art);

              // Directional cast shadow offset away from nearest active spotlight
              let nearestRailX = 4500;
              let bestSpotDist = 99999;
              for (const sp of spotlights) {
                const d = Math.abs(p.centerX - sp.rail_x_mm);
                if (d < bestSpotDist) {
                  bestSpotDist = d;
                  nearestRailX = sp.rail_x_mm;
                }
              }
              const shadowDx = Math.max(
                -22,
                Math.min(22, (p.centerX - nearestRailX) * 0.011)
              );
              const shadowDy =
                frameStyle === "bronze-shadowbox" ||
                frameStyle === "antique-gilt-oil"
                  ? 30
                  : 20;

              // Check if there is clearance to the right for wall tombstone label
              const hasRightNeighborClose = effectivePlacements.some(
                (other) =>
                  other.id !== p.id &&
                  other.x0 >= p.x1 &&
                  other.x0 - p.x1 < 175 &&
                  Math.abs(other.y0 - p.y0) < 350
              );
              const placardX = hasRightNeighborClose
                ? p.centerX - 54
                : p.x1 + 18;
              const placardY = hasRightNeighborClose
                ? topY + h + 18
                : topY + h - 48;

              return (
                <g
                  key={p.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`${formatCatalogueNo(art.id)}: ${art.title}`}
                  className={`gallery-frame-node outline-none ${isRebounding ? "animate-cushioned-rebound" : ""}`}
                  style={
                    {
                      cursor: isDraggingThis ? "grabbing" : "grab",
                      transitionDelay: isHarmonizing ? `${idx * 26}ms` : "0ms",
                      "--rebound-dx": isRebounding
                        ? `${reboundInfo?.dxPx ?? -20}px`
                        : "0px",
                    } as React.CSSProperties
                  }
                  onMouseEnter={() => setHoveredArtworkId(art.id)}
                  onMouseLeave={() =>
                    setHoveredArtworkId((curr) =>
                      curr === art.id ? null : curr
                    )
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectArtworkOnWall(art.id, true);
                    }
                  }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    (e.currentTarget as SVGGElement).setPointerCapture(
                      e.pointerId
                    );
                    onSelectArtworkOnWall(art.id, false);
                    const coords = clientToWallMm(e.clientX, e.clientY);
                    if (!coords) return;

                    const phys = dragPhysicsRef.current;
                    if (phys.decayRaf) cancelAnimationFrame(phys.decayRaf);
                    phys.el = e.currentTarget.querySelector(
                      ".gallery-frame-visual"
                    );
                    phys.lastClientX = e.clientX;
                    phys.lastTime = e.timeStamp;
                    phys.tiltDeg = 0;
                    phys.massFactor = art.weight_kg >= 10 ? 0.14 : 0.22;
                    phys.wasSnapped =
                      Math.abs(p.centerY - UNIVERSAL_COMFORT_CENTER_MM) <= 85;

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
                  {/* Soft Breathing Back-Frame Conservation Aura (Only on frames needing care — zero harsh red strokes!) */}
                  {(isPeakLuxIssue || isDoseOrHeightIssue) && (
                    <rect
                      x={p.x0 - 26}
                      y={topY - 26}
                      width={w + 52}
                      height={h + 52}
                      rx={22}
                      fill={isPeakLuxIssue ? "#d95338" : "#d4942a"}
                      filter="url(#softAuraBlur)"
                      className="animate-aura-breath"
                      style={{ pointerEvents: "none" }}
                    />
                  )}

                  {/* Optional 6-Inch (150mm) Breathing-Room Halo Ring */}
                  {(showInstallerGuides || isColliding) && (
                    <rect
                      x={p.x0 - FRAME_HALO_PAD_MM}
                      y={topY - FRAME_HALO_PAD_MM}
                      width={w + FRAME_HALO_PAD_MM * 2}
                      height={h + FRAME_HALO_PAD_MM * 2}
                      rx={14}
                      fill={
                        isColliding
                          ? "rgba(174, 67, 43, 0.14)"
                          : "rgba(154, 107, 47, 0.04)"
                      }
                      stroke={
                        isColliding
                          ? "var(--hazard-fg)"
                          : "var(--border-brass)"
                      }
                      strokeWidth={isColliding ? 8 : 4}
                      strokeDasharray={isColliding ? "none" : "16 12"}
                    />
                  )}

                  {/* Subtle Brass Selection Frame Accent */}
                  {isSelected && !isColliding && (
                    <rect
                      x={p.x0 - 12}
                      y={topY - 12}
                      width={w + 24}
                      height={h + 24}
                      rx={10}
                      fill="none"
                      stroke="var(--accent-brass)"
                      strokeWidth={5}
                      strokeOpacity={0.75}
                    />
                  )}

                  {/* Museum Wall Tombstone Placard */}
                  {!isDraggingThis && (
                    <g style={{ pointerEvents: "none" }}>
                      <rect
                        x={placardX}
                        y={placardY}
                        width={108}
                        height={44}
                        rx={3}
                        fill="var(--placard-bg)"
                        stroke="var(--border-subtle)"
                        strokeWidth={2}
                      />
                      <line
                        x1={placardX + 12}
                        y1={placardY + 16}
                        x2={placardX + 76}
                        y2={placardY + 16}
                        stroke="var(--placard-ink)"
                        strokeWidth={4}
                      />
                      <line
                        x1={placardX + 12}
                        y1={placardY + 28}
                        x2={placardX + 56}
                        y2={placardY + 28}
                        stroke="var(--placard-ink)"
                        strokeWidth={3}
                        strokeOpacity={0.65}
                      />
                    </g>
                  )}

                  {/* Lifted/Pendulum Frame Visual Wrapper */}
                  <g
                    className="gallery-frame-visual"
                    data-dragging={isDraggingThis ? "true" : "false"}
                  >
                    {/* Directional Photometric Cast Shadow */}
                    <rect
                      x={p.x0 + shadowDx}
                      y={topY + shadowDy}
                      width={w}
                      height={h}
                      rx={6}
                      fill="rgba(16, 13, 10, 0.24)"
                      filter={
                        isDraggingThis
                          ? "url(#frameShadowLifted)"
                          : "url(#frameShadowRest)"
                      }
                    />

                    {/* Period-Authentic Mitered Frame + Mat + Plate */}
                    {renderBespokeFrame(
                      frameStyle,
                      p.x0,
                      topY,
                      w,
                      h,
                      art.plate_asset
                    )}

                    {/* Miniature Jewel Enamel Conservation Pin (r=22mm, Top-Right Corner, Zero Art Occlusion!) */}
                    {(isPeakLuxIssue || isDoseOrHeightIssue) && (
                      <g
                        transform={`translate(${p.x1 - 4}, ${topY + 4})`}
                        style={{ pointerEvents: "none" }}
                      >
                        <circle
                          cx={0}
                          cy={0}
                          r={23}
                          fill={isPeakLuxIssue ? "#c8462c" : "#c7851e"}
                          stroke="#fcfbf8"
                          strokeWidth={4}
                        />
                        <circle cx={0} cy={0} r={7} fill="#fcfbf8" />
                      </g>
                    )}
                  </g>
                </g>
              );
            })}

            {/* 9. Live Architectural 6-Inch (150mm) Spacer Caliper During Drag */}
            {activeDragCaliper && (
              <g style={{ pointerEvents: "none" }}>
                {activeDragCaliper.isTooClose && (
                  <rect
                    x={activeDragCaliper.xStart}
                    y={activeDragCaliper.svgY - 120}
                    width={Math.max(8, activeDragCaliper.xEnd - activeDragCaliper.xStart)}
                    height={240}
                    fill="rgba(174, 67, 43, 0.16)"
                  />
                )}
                <line
                  x1={activeDragCaliper.xStart}
                  y1={activeDragCaliper.svgY}
                  x2={activeDragCaliper.xEnd}
                  y2={activeDragCaliper.svgY}
                  stroke={
                    activeDragCaliper.isTooClose
                      ? "var(--hazard-fg)"
                      : "var(--accent-brass)"
                  }
                  strokeWidth={6}
                />
                <line
                  x1={activeDragCaliper.xStart}
                  y1={activeDragCaliper.svgY - 36}
                  x2={activeDragCaliper.xStart}
                  y2={activeDragCaliper.svgY + 36}
                  stroke={
                    activeDragCaliper.isTooClose
                      ? "var(--hazard-fg)"
                      : "var(--accent-brass)"
                  }
                  strokeWidth={6}
                />
                <line
                  x1={activeDragCaliper.xEnd}
                  y1={activeDragCaliper.svgY - 36}
                  x2={activeDragCaliper.xEnd}
                  y2={activeDragCaliper.svgY + 36}
                  stroke={
                    activeDragCaliper.isTooClose
                      ? "var(--hazard-fg)"
                      : "var(--accent-brass)"
                  }
                  strokeWidth={6}
                />
                <g
                  transform={`translate(${(activeDragCaliper.xStart + activeDragCaliper.xEnd) / 2}, ${activeDragCaliper.svgY - 62})`}
                >
                  <rect
                    x={-165}
                    y={-34}
                    width={330}
                    height={56}
                    rx={14}
                    fill={
                      activeDragCaliper.isTooClose ? "#ae432b" : "#1b1916"
                    }
                  />
                  <text
                    x={0}
                    y={3}
                    textAnchor="middle"
                    fontSize={33}
                    fontWeight="700"
                    fontFamily="var(--font-jetbrains), monospace"
                    fill="#fcfbf8"
                  >
                    {mmToInchesStr(activeDragCaliper.gapMm)}{" "}
                    {activeDragCaliper.isTooClose ? "· min 6.0\"" : "✓ clear"}
                  </text>
                </g>
              </g>
            )}

            {/* 10. Suspended Anodized 3-Circuit Ceiling Track & 3D Articulated ERCO Track Spotlights */}
            <g>
              {/* Slender Ceiling Suspension Rods */}
              {[600, 2100, 3600, 5400, 6900, 8400].map((rx) => (
                <line
                  key={`rod-${rx}`}
                  x1={rx}
                  y1={0}
                  x2={rx}
                  y2={toSvgY(3475)}
                  stroke="#383531"
                  strokeWidth={6}
                />
              ))}

              {/* Extruded 3-Circuit Track Rail + Warm Brass Conductor Bus */}
              <rect
                x={200}
                y={toSvgY(3482)}
                width={WALL_W - 400}
                height={34}
                rx={6}
                fill="url(#trackRailGrad)"
              />
              <line
                x1={230}
                y1={toSvgY(3465)}
                x2={WALL_W - 230}
                y2={toSvgY(3465)}
                stroke="#b88940"
                strokeWidth={3}
                strokeOpacity={0.65}
              />

              {spotlights.map((sp, idx) => {
                const mountY = toSvgY(sp.mount_y_mm);
                const pivotX = sp.rail_x_mm;
                const pivotY = mountY + 38;
                const aimX = sp.aim_x_mm;
                const aimY = toSvgY(sp.aim_y_mm);
                const rad = Math.atan2(aimY - pivotY, aimX - pivotX);
                const angleDeg = (rad * 180) / Math.PI - 90;
                const isAimActive =
                  focusedSpotlightId === sp.id ||
                  showLightingPopover ||
                  (drag?.kind === "spot-aim" && drag.spotlightId === sp.id);

                return (
                  <g
                    key={`erco-${sp.id}`}
                    onMouseEnter={() => setFocusedSpotlightId(sp.id)}
                    onMouseLeave={() =>
                      setFocusedSpotlightId((curr) =>
                        curr === sp.id ? null : curr
                      )
                    }
                  >
                    {/* Draggable Track Adapter & Stirrup Yoke */}
                    <g
                      style={{ cursor: "ew-resize" }}
                      onClick={() => setShowLightingPopover(true)}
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
                        x={pivotX - 42}
                        y={mountY - 26}
                        width={84}
                        height={28}
                        rx={5}
                        fill="#191816"
                        stroke="#57524b"
                        strokeWidth={3}
                      />
                      <line
                        x1={pivotX - 24}
                        y1={mountY + 2}
                        x2={pivotX - 24}
                        y2={pivotY}
                        stroke="#2d2b28"
                        strokeWidth={7}
                      />
                      <line
                        x1={pivotX + 24}
                        y1={mountY + 2}
                        x2={pivotX + 24}
                        y2={pivotY}
                        stroke="#2d2b28"
                        strokeWidth={7}
                      />

                      {/* Physical 3D-Rotated Die-Cast Lamp Canister */}
                      <g
                        transform={`translate(${pivotX}, ${pivotY}) rotate(${angleDeg})`}
                      >
                        <rect
                          x={-34}
                          y={-24}
                          width={68}
                          height={104}
                          rx={9}
                          fill="url(#ercoCylinderGrad)"
                          stroke="#524e48"
                          strokeWidth={2.5}
                        />
                        {/* Heat-sink fins */}
                        <line
                          x1={-26}
                          y1={-10}
                          x2={26}
                          y2={-10}
                          stroke="#0a0908"
                          strokeWidth={3}
                        />
                        <line
                          x1={-26}
                          y1={2}
                          x2={26}
                          y2={2}
                          stroke="#0a0908"
                          strokeWidth={3}
                        />
                        {/* Anti-glare snoot baffle */}
                        <polygon
                          points="-34,80 34,80 44,108 -44,108"
                          fill="#121110"
                        />
                        {/* Warm 3000K COB Lens Glow */}
                        <ellipse
                          cx={0}
                          cy={108}
                          rx={36}
                          ry={8}
                          fill="#fde68a"
                          opacity={Math.max(0.15, sp.dimmer_pct / 100)}
                        />
                      </g>

                      {/* Brass Yoke Tilt-Lock Knob */}
                      <circle cx={pivotX + 25} cy={pivotY} r={8} fill="#c99b49" />
                    </g>

                    {/* Subtle Optical Focus Ring on Wall (Invisible at rest so paintings are NEVER covered by crosshairs!) */}
                    <g
                      style={{
                        cursor: "move",
                        opacity: isAimActive ? 0.92 : 0,
                        transition: "opacity 180ms ease",
                      }}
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
                        cx={aimX}
                        cy={aimY}
                        r={56}
                        fill="rgba(212, 168, 87, 0.14)"
                        stroke="#d4a857"
                        strokeWidth={5}
                        strokeDasharray="12 8"
                      />
                      <circle cx={aimX} cy={aimY} r={9} fill="#d4a857" />
                      <text
                        x={aimX}
                        y={aimY - 70}
                        textAnchor="middle"
                        fontSize={32}
                        fontWeight="700"
                        fill="#d4a857"
                      >
                        S{idx + 1} · {sp.dimmer_pct}%
                      </text>
                    </g>
                  </g>
                );
              })}
            </g>

            {/* 11. Lifelike Strolling Gallery Visitors on the Floor Promenade */}
            {showVisitors && (
              <g>
                {/* Natural Gaze Cone from Seated Wheelchair Visitor (43" eye level = svgY 2508) */}
                {nearestToWheelchair && (
                  <polygon
                    points={`${wheelchairVisitorX + 14},${toSvgY(ADA_WHEELCHAIR_EYE_MM)} ${nearestToWheelchair.centerX - 110},${toSvgY(nearestToWheelchair.y1)} ${nearestToWheelchair.centerX + 110},${toSvgY(nearestToWheelchair.y0)}`}
                    fill={
                      nearestToWheelchair.centerY > 1520
                        ? "rgba(217, 119, 6, 0.13)"
                        : "rgba(35, 94, 78, 0.11)"
                    }
                    style={{ pointerEvents: "none" }}
                  />
                )}

                {/* Natural Gaze Cone from Standing Visitor (57" eye level = svgY 2152) */}
                {nearestToStanding && (
                  <polygon
                    points={`${standingVisitorX - 10},${toSvgY(STANDING_EYE_MM)} ${nearestToStanding.centerX - 110},${toSvgY(nearestToStanding.y1)} ${nearestToStanding.centerX + 110},${toSvgY(nearestToStanding.y0)}`}
                    fill="rgba(27, 67, 102, 0.09)"
                    style={{ pointerEvents: "none" }}
                  />
                )}

                {/* A. SEATED WHEELCHAIR GALLERY VISITOR (Strollable along floor, eye pupil at exact 43.0" / 1092mm) */}
                <g
                  transform={`translate(${wheelchairVisitorX}, 0)`}
                  style={{ cursor: "ew-resize" }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    (e.currentTarget as SVGGElement).setPointerCapture(
                      e.pointerId
                    );
                    const coords = clientToWallMm(e.clientX, e.clientY);
                    if (!coords) return;
                    setDrag({
                      kind: "visitor-wheelchair",
                      grabOffsetX: coords.xMm - wheelchairVisitorX,
                    });
                  }}
                >
                  {/* Grounding Floor Shadow */}
                  <ellipse
                    cx={16}
                    cy={3642}
                    rx={210}
                    ry={32}
                    fill="rgba(16, 13, 10, 0.24)"
                  />

                  {/* Far Wheel (Subtle Depth Offset) */}
                  <circle
                    cx={12}
                    cy={3326}
                    r={285}
                    fill="none"
                    stroke="#525b66"
                    strokeWidth={12}
                    opacity={0.55}
                  />

                  {/* Visitor Legs & Warm Chinos */}
                  <path
                    d="M -18 2990 L 118 2990 L 166 3440 L 118 3452 L 74 3075 L -24 3075 Z"
                    fill="#c8b79e"
                  />
                  {/* Loafers on Footplate */}
                  <ellipse cx={155} cy={3465} rx={42} ry={18} fill="#2c241e" />

                  {/* Tailored Verdigris Sage Gallery Jacket Torso */}
                  <path
                    d="M -56 2605 Q -4 2578 46 2608 L 62 3035 L -68 3035 Z"
                    fill="#3d5e57"
                  />
                  {/* Jacket Collar & Arm Resting Toward Push-Rim */}
                  <path
                    d="M -16 2648 Q 32 2765 18 2945"
                    fill="none"
                    stroke="#2d4742"
                    strokeWidth={34}
                    strokeLinecap="round"
                  />

                  {/* Articulated Head & Coiffed Hair Pivoting Dynamically Toward Artwork */}
                  <g
                    transform={`translate(-4, 2565) rotate(${wheelchairHeadTiltDeg})`}
                  >
                    <circle cx={0} cy={-56} r={58} fill="#d7b394" />
                    <path
                      d="M -58 -54 Q -56 -122 8 -116 Q 58 -110 52 -58 Q 22 -84 -18 -76 Q -42 -70 -58 -54 Z"
                      fill="#2c2520"
                    />
                  </g>

                  {/* Active Rigid Titanium Wheelchair Frame & Ergonomic Carbon Backrest */}
                  <path
                    d="M -76 2740 L -62 3055 L 132 3055 L 168 3485"
                    fill="none"
                    stroke="#7b8694"
                    strokeWidth={16}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <rect
                    x={-88}
                    y={2725}
                    width={24}
                    height={235}
                    rx={10}
                    fill="#1f2328"
                  />
                  {/* Front Caster Wheel */}
                  <circle
                    cx={168}
                    cy={3572}
                    r={66}
                    fill="none"
                    stroke="#272b30"
                    strokeWidth={15}
                  />
                  <circle cx={168} cy={3572} r={14} fill="#9aa5b1" />

                  {/* Near 24-Inch Spoked Rear Wheel + Anodized Push-Rim */}
                  <circle
                    cx={-26}
                    cy={3332}
                    r={304}
                    fill="rgba(255,255,255,0.02)"
                    stroke="#23272d"
                    strokeWidth={20}
                  />
                  <circle
                    cx={-26}
                    cy={3332}
                    r={262}
                    fill="none"
                    stroke="#9aa5b1"
                    strokeWidth={7}
                  />
                  {/* Radial Wheel Spokes */}
                  {[0, 30, 60, 90, 120, 150].map((deg) => {
                    const r = (deg * Math.PI) / 180;
                    return (
                      <line
                        key={`sp-${deg}`}
                        x1={-26 - 290 * Math.cos(r)}
                        y1={3332 - 290 * Math.sin(r)}
                        x2={-26 + 290 * Math.cos(r)}
                        y2={3332 + 290 * Math.sin(r)}
                        stroke="#9aa5b1"
                        strokeWidth={3}
                        opacity={0.55}
                      />
                    );
                  })}
                  <circle cx={-26} cy={3332} r={24} fill="#cbd2d9" />

                  {/* Interactive Floor Pill to Launch First-Person 43" POV */}
                  <g
                    transform="translate(15, 3775)"
                    style={{ cursor: "pointer" }}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenVisitorPov(
                        nearestToWheelchair?.artwork_id ?? selectedArtworkId,
                        "wheelchair"
                      );
                    }}
                  >
                    <rect
                      x={-215}
                      y={-42}
                      width={430}
                      height={74}
                      rx={37}
                      fill="#1b1916"
                      stroke="#d4a857"
                      strokeWidth={4}
                    />
                    <text
                      x={0}
                      y={6}
                      textAnchor="middle"
                      fontSize={33}
                      fontWeight="600"
                      fill="#fcfbf8"
                    >
                      👁 Seated Gaze · 43″
                    </text>
                  </g>
                </g>

                {/* B. STANDING GALLERY VISITOR (Strollable along floor, eye pupil at exact 57.0" / 1448mm) */}
                <g
                  transform={`translate(${standingVisitorX}, 0)`}
                  style={{ cursor: "ew-resize" }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    (e.currentTarget as SVGGElement).setPointerCapture(
                      e.pointerId
                    );
                    const coords = clientToWallMm(e.clientX, e.clientY);
                    if (!coords) return;
                    setDrag({
                      kind: "visitor-standing",
                      grabOffsetX: coords.xMm - standingVisitorX,
                    });
                  }}
                >
                  {/* Floor Contact Shadow */}
                  <ellipse
                    cx={0}
                    cy={3640}
                    rx={145}
                    ry={26}
                    fill="rgba(16, 13, 10, 0.23)"
                  />

                  {/* Tailored Charcoal Wool Trousers & Chelsea Boots */}
                  <path
                    d="M -62 2880 L -14 2880 L -22 3590 L -72 3590 Z"
                    fill="#2e3238"
                  />
                  <path
                    d="M 14 2880 L 62 2880 L 70 3590 L 20 3590 Z"
                    fill="#25282d"
                  />
                  <rect
                    x={-80}
                    y={3582}
                    width={64}
                    height={36}
                    rx={12}
                    fill="#1b1714"
                  />
                  <rect
                    x={16}
                    y={3582}
                    width={64}
                    height={36}
                    rx={12}
                    fill="#1b1714"
                  />

                  {/* Draped Camel Linen Museum Coat (3/4 Rear Gallery Contemplation Pose) */}
                  <path
                    d="M -92 2245 Q 0 2205 92 2245 L 114 3015 Q 0 3040 -114 3015 Z"
                    fill="#c8b191"
                  />
                  {/* Center Coat Seam & Clasped Sleeves Behind Back */}
                  <line
                    x1={0}
                    y1={2235}
                    x2={0}
                    y2={3020}
                    stroke="#ab9372"
                    strokeWidth={5}
                  />
                  <path
                    d="M -88 2285 Q -105 2560 -28 2655"
                    fill="none"
                    stroke="#b89f7d"
                    strokeWidth={34}
                    strokeLinecap="round"
                  />
                  <path
                    d="M 88 2285 Q 105 2560 28 2655"
                    fill="none"
                    stroke="#b89f7d"
                    strokeWidth={34}
                    strokeLinecap="round"
                  />
                  <ellipse cx={0} cy={2668} rx={36} ry={22} fill="#cfa88a" />

                  {/* Articulated Head Group */}
                  <g
                    transform={`translate(0, 2208) rotate(${standingHeadTiltDeg})`}
                  >
                    <circle cx={0} cy={-62} r={62} fill="#cfa88a" />
                    <path
                      d="M -60 -52 Q -62 -130 0 -128 Q 62 -128 60 -50 Q 25 -68 0 -66 Q -28 -68 -60 -52 Z"
                      fill="#382c24"
                    />
                  </g>

                  {/* Interactive Floor Pill to Launch First-Person 57" POV */}
                  <g
                    transform="translate(0, 3775)"
                    style={{ cursor: "pointer" }}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenVisitorPov(
                        nearestToStanding?.artwork_id ?? selectedArtworkId,
                        "standing"
                      );
                    }}
                  >
                    <rect
                      x={-225}
                      y={-42}
                      width={450}
                      height={74}
                      rx={37}
                      fill="#1b1916"
                      stroke="#88b2d6"
                      strokeWidth={4}
                    />
                    <text
                      x={0}
                      y={6}
                      textAnchor="middle"
                      fontSize={33}
                      fontWeight="600"
                      fill="#fcfbf8"
                    >
                      👁 Standing Gaze · 57″
                    </text>
                  </g>
                </g>
              </g>
            )}
          </svg>
        </div>
      </div>
    </div>
  );
}
