"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  Database,
  Lightbulb,
  Printer,
  Ruler,
} from "lucide-react";
import {
  ArtworkRecord,
  mmToInchesStr,
  mmToMetersStr,
  ParsedPlacement,
  TrackSpotlight,
  UNIVERSAL_COMFORT_CENTER_MM,
} from "@/lib/photometry";
import { CANONICAL_NORTH_WALL } from "@/lib/canonical-snapshot";
import { formatCatalogueNo } from "@/lib/curatorial-formatting";

interface InstallAndValueSpaceProps {
  artworksById: Map<string, ArtworkRecord>;
  placements: ParsedPlacement[];
  spotlights: TrackSpotlight[];
  selectedArtworkId: string;
  onSelectArtworkId: (id: string) => void;
  onPrintBlueprint: () => void;
  onOpenProofDrawer: () => void;
}

const WALL_W = CANONICAL_NORTH_WALL.width_mm;
const WALL_H = CANONICAL_NORTH_WALL.height_mm;

function toSvgY(yMm: number): number {
  return WALL_H - yMm;
}

export function InstallAndValueSpace({
  artworksById,
  placements,
  spotlights,
  selectedArtworkId,
  onSelectArtworkId,
  onPrintBlueprint,
  onOpenProofDrawer,
}: InstallAndValueSpaceProps) {
  const [showsPerYear, setShowsPerYear] = useState(6);
  const [cadSeats, setCadSeats] = useState(2);

  const sortedPlacements = useMemo(
    () => [...placements].sort((a, b) => a.x0 - b.x0),
    [placements]
  );

  // Studio Consolidation Economics (Published annual category rates: $1,530/seat lighting CAD)
  const openCallCost = showsPerYear >= 6 ? 5400 : 3900;
  const inventoryCost = 2160;
  const cadCost = cadSeats * 1530;
  const legacyTotal = openCallCost + inventoryCost + cadCost;
  const salonPactCost = showsPerYear <= 3 ? 0 : 240;
  const annualSaved = Math.max(0, legacyTotal - salonPactCost);

  return (
    <div className="max-w-[1440px] w-full mx-auto px-3.5 sm:px-6 pt-4 pb-24 space-y-5 animate-velvet-enter">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT 7 COLUMNS: INTERACTIVE LASER-LEVEL PREPARATOR HANGING BLUEPRINT */}
        <div className="lg:col-span-7 surface-card rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="type-section-eyebrow">
                Preparator &amp; Electrician Installation Plan
              </div>
              <h2 className="type-exhibition-title text-2xl sm:text-3xl mt-0.5">
                Laser-Level Drill &amp; Lamp Schedule
              </h2>
              <p
                className="text-xs mt-0.5"
                style={{ color: "var(--text-secondary)" }}
              >
                Click any frame or row to highlight its exact D-ring hook drill
                point (compensating for a 2.0″ / 50mm wire drop).
              </p>
            </div>

            <button
              type="button"
              onClick={onPrintBlueprint}
              className="px-4 py-2 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0"
              style={{
                backgroundColor: "var(--accent-primary)",
                color: "var(--accent-primary-fg)",
              }}
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print 1-Page Crew Sheet</span>
            </button>
          </div>

          {/* Scaled Laser-Level Blueprint Schematic */}
          <div
            className="rounded-2xl border p-3 overflow-hidden"
            style={{
              backgroundColor: "var(--bg-surface-subtle)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <svg
              viewBox="0 0 9000 3760"
              className="w-full h-auto block select-none"
              role="img"
              aria-label="Laser-level preparator drill schematic"
            >
              <rect
                x={0}
                y={0}
                width={WALL_W}
                height={WALL_H}
                fill="var(--bg-surface)"
                stroke="var(--border-strong)"
                strokeWidth={8}
              />

              {/* Structural Wall Stud Spans */}
              {CANONICAL_NORTH_WALL.stud_spans.map(([sx0, sx1]) => (
                <rect
                  key={`bp-stud-${sx0}`}
                  x={sx0}
                  y={0}
                  width={sx1 - sx0}
                  height={WALL_H}
                  fill="rgba(154, 107, 47, 0.08)"
                />
              ))}

              {/* Glowing 49.2" Shared Laser Datum Line */}
              <line
                x1={0}
                y1={toSvgY(UNIVERSAL_COMFORT_CENTER_MM)}
                x2={WALL_W}
                y2={toSvgY(UNIVERSAL_COMFORT_CENTER_MM)}
                stroke="#d95338"
                strokeWidth={8}
                strokeDasharray="30 16"
              />
              <text
                x={140}
                y={toSvgY(UNIVERSAL_COMFORT_CENTER_MM) - 36}
                fontSize={86}
                fontWeight="700"
                fill="#d95338"
              >
                LASER DATUM · 49.2″ (1250mm)
              </text>

              {/* Ceiling Track Fixture Positions */}
              {spotlights.map((sp, i) => (
                <g key={`bp-sp-${sp.id}`}>
                  <line
                    x1={sp.rail_x_mm}
                    y1={toSvgY(sp.mount_y_mm)}
                    x2={sp.aim_x_mm}
                    y2={toSvgY(sp.aim_y_mm)}
                    stroke="var(--accent-brass)"
                    strokeWidth={6}
                    strokeDasharray="18 16"
                  />
                  <circle
                    cx={sp.rail_x_mm}
                    cy={toSvgY(sp.mount_y_mm)}
                    r={48}
                    fill="var(--accent-brass)"
                  />
                  <text
                    x={sp.rail_x_mm}
                    y={toSvgY(sp.mount_y_mm) - 72}
                    textAnchor="middle"
                    fontSize={74}
                    fontWeight="700"
                    fill="var(--text-primary)"
                  >
                    S{i + 1} · {sp.dimmer_pct}%
                  </text>
                </g>
              ))}

              {/* Frame Outlines & Exact Brass D-Ring Drill Crosshairs */}
              {sortedPlacements.map((p) => {
                const isSelected = p.artwork_id === selectedArtworkId;
                const w = p.x1 - p.x0;
                const h = p.y1 - p.y0;
                const topY = toSvgY(p.y1);
                const drillY = toSvgY(p.y1 - 50);

                return (
                  <g
                    key={`bp-pl-${p.id}`}
                    style={{ cursor: "pointer" }}
                    onClick={() => onSelectArtworkId(p.artwork_id)}
                  >
                    <rect
                      x={p.x0}
                      y={topY}
                      width={w}
                      height={h}
                      rx={8}
                      fill={
                        isSelected
                          ? "var(--accent-soft)"
                          : "var(--bg-surface-subtle)"
                      }
                      stroke={
                        isSelected
                          ? "var(--accent-primary)"
                          : "var(--border-strong)"
                      }
                      strokeWidth={isSelected ? 14 : 7}
                    />

                    {/* Exact Nail-Hook Drill Target Crosshair */}
                    <circle
                      cx={p.centerX}
                      cy={drillY}
                      r={isSelected ? 34 : 24}
                      fill={isSelected ? "#d95338" : "var(--accent-primary)"}
                    />
                    <line
                      x1={p.centerX - 48}
                      y1={drillY}
                      x2={p.centerX + 48}
                      y2={drillY}
                      stroke={isSelected ? "#d95338" : "var(--accent-primary)"}
                      strokeWidth={6}
                    />

                    <text
                      x={p.centerX}
                      y={topY + h / 2 + 28}
                      textAnchor="middle"
                      fontSize={82}
                      fontWeight="700"
                      fill="var(--text-primary)"
                    >
                      {formatCatalogueNo(p.artwork_id)}
                    </text>
                  </g>
                );
              })}

              {/* Metric Floor Scale */}
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((m) => (
                <text
                  key={`bp-m-${m}`}
                  x={m === 0 ? 70 : m === 9 ? 8920 : m * 1000}
                  y={3725}
                  textAnchor={m === 0 ? "start" : m === 9 ? "end" : "middle"}
                  fontSize={72}
                  fill="var(--text-muted)"
                >
                  {m}m
                </text>
              ))}
            </svg>
          </div>

          {/* Ceiling Track Lamp Quick Reference */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {spotlights.map((sp, i) => (
              <div
                key={`lamp-ref-${sp.id}`}
                className="surface-subtle rounded-xl p-2.5 text-xs flex items-center justify-between"
              >
                <span className="font-semibold flex items-center gap-1.5">
                  <Lightbulb
                    className="w-3.5 h-3.5"
                    style={{ color: "var(--accent-brass)" }}
                  />
                  <span>
                    Lamp S{i + 1} ({mmToMetersStr(sp.rail_x_mm)})
                  </span>
                </span>
                <span className="type-caliper-mono font-bold">
                  {sp.dimmer_pct}%
                </span>
              </div>
            ))}
          </div>

          {/* Interactive West-to-East Drill Table */}
          <div className="border rounded-2xl overflow-hidden text-xs">
            <div className="max-h-64 overflow-y-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr
                    className="border-b text-[11px]"
                    style={{
                      backgroundColor: "var(--bg-surface-subtle)",
                      borderColor: "var(--border-subtle)",
                      color: "var(--text-muted)",
                    }}
                  >
                    <th className="py-2 px-3">Work</th>
                    <th className="py-2 px-3">From Left Corner</th>
                    <th className="py-2 px-3">Drill Hook Height</th>
                    <th className="py-2 px-3">Mounting Hardware</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedPlacements.map((p) => {
                    const art = artworksById.get(p.artwork_id);
                    const hookY = p.y1 - 50;
                    const active = p.artwork_id === selectedArtworkId;
                    return (
                      <tr
                        key={`row-${p.id}`}
                        onClick={() => onSelectArtworkId(p.artwork_id)}
                        className="border-b cursor-pointer transition-colors"
                        style={{
                          borderColor: "var(--border-subtle)",
                          backgroundColor: active
                            ? "var(--accent-soft)"
                            : "transparent",
                        }}
                      >
                        <td className="py-2 px-3 font-semibold">
                          <span
                            className="font-editorial italic mr-1.5"
                            style={{ color: "var(--accent-brass)" }}
                          >
                            {formatCatalogueNo(p.artwork_id)}
                          </span>
                          <span className="hidden sm:inline truncate">
                            {art?.title.split("(")[0].trim()}
                          </span>
                        </td>
                        <td className="py-2 px-3 type-caliper-mono">
                          {mmToInchesStr(p.centerX)} ({mmToMetersStr(p.centerX)})
                        </td>
                        <td className="py-2 px-3 type-caliper-mono font-bold">
                          {mmToInchesStr(hookY)} ({hookY}mm)
                        </td>
                        <td className="py-2 px-3">
                          {art && art.weight_kg >= 10
                            ? `Dual Stud Cleat (${art.weight_kg}kg)`
                            : "30lb Brass D-Ring Hook"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* RIGHT 5 COLUMNS: STUDIO ECONOMICS & ARCHITECTURE CARD */}
        <div className="lg:col-span-5 space-y-4">
          <div className="surface-card rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="type-section-eyebrow">
                  Studio Consolidation Economics
                </div>
                <h3 className="type-exhibition-title text-2xl mt-0.5">
                  Three Subscriptions Become One Companion
                </h3>
              </div>

              <div
                className="px-3.5 py-2 rounded-2xl border text-right shrink-0"
                style={{
                  backgroundColor: "var(--safe-bg)",
                  borderColor: "var(--safe-border)",
                  color: "var(--safe-fg)",
                }}
              >
                <div className="text-[10px] uppercase font-bold tracking-wider">
                  Annual Budget Saved
                </div>
                <div className="type-caliper-mono text-xl font-bold">
                  ${annualSaved.toLocaleString()}/yr
                </div>
              </div>
            </div>

            {/* Visual 3-Tool Replacement Stack */}
            <div className="space-y-2 text-xs">
              {[
                {
                  name: "Open-Call Jury & Submission Portal",
                  pain: "Lacks 2-hop studio conflict shielding",
                  cost: `$${openCallCost.toLocaleString()}/yr`,
                },
                {
                  name: "Consignment & Collection Price CRM",
                  pain: "Disconnected from room layout & blind judging",
                  cost: `$${inventoryCost.toLocaleString()}/yr`,
                },
                {
                  name: `2D/3D Room & Lighting CAD (${cadSeats} annual seats @ $1,530)`,
                  pain: "Blind to paper fragility & seated wheelchair gaze",
                  cost: `$${cadCost.toLocaleString()}/yr`,
                },
              ].map((item) => (
                <div
                  key={item.name}
                  className="surface-subtle rounded-2xl p-3 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-semibold">{item.name}</div>
                    <div
                      className="text-[11px]"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {item.pain}
                    </div>
                  </div>
                  <span
                    className="type-caliper-mono font-semibold line-through opacity-75 shrink-0"
                  >
                    {item.cost}
                  </span>
                </div>
              ))}

              <div
                className="rounded-2xl p-3.5 border flex items-center justify-between"
                style={{
                  backgroundColor: "var(--safe-bg)",
                  borderColor: "var(--safe-border)",
                  color: "var(--safe-fg)",
                }}
              >
                <div className="flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>SalonPact Unified Exhibition Companion</span>
                </div>
                <span className="type-caliper-mono font-bold">
                  {salonPactCost === 0 ? "$0 / yr" : `$${salonPactCost} / yr`}
                </span>
              </div>
            </div>

            {/* Interactive Studio Scale Sliders */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs">
              <label className="block space-y-1.5">
                <div className="flex justify-between font-semibold">
                  <span>Exhibitions per Year</span>
                  <span className="type-caliper-mono">{showsPerYear}</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={12}
                  value={showsPerYear}
                  onChange={(e) => setShowsPerYear(Number(e.target.value))}
                  className="brass-dimmer w-full"
                />
              </label>

              <label className="block space-y-1.5">
                <div className="flex justify-between font-semibold">
                  <span>Curatorial / Lighting Seats</span>
                  <span className="type-caliper-mono">{cadSeats}</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={cadSeats}
                  onChange={(e) => setCadSeats(Number(e.target.value))}
                  className="brass-dimmer w-full"
                />
              </label>
            </div>
          </div>

          {/* Discreet Technical Proof Entry Card for Engineers & Judges */}
          <div className="surface-card rounded-3xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Ruler
                className="w-4 h-4"
                style={{ color: "var(--accent-brass)" }}
              />
              <span className="type-section-eyebrow">
                Spatial &amp; Cryptographic Integrity
              </span>
            </div>
            <p
              className="text-xs leading-relaxed"
              style={{ color: "var(--text-secondary)" }}
            >
              Every physical rule in this studio—from the 6-inch frame breathing
              margin and cross-alcove loan protection to double-blind collector
              privacy—is enforced directly inside{" "}
              <strong>AWS Amplify Gen 3 Managed PostgreSQL 17</strong>.
            </p>
            <button
              type="button"
              onClick={onOpenProofDrawer}
              className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold border flex items-center justify-center gap-2 cursor-pointer hover:opacity-90"
              style={{
                backgroundColor: "var(--bg-surface-subtle)",
                borderColor: "var(--border-strong)",
              }}
            >
              <Database className="w-3.5 h-3.5" />
              <span>Open Live PostgreSQL 17 &amp; RLS Wire Ledger</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
