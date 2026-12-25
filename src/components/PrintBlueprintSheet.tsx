"use client";

import React from "react";
import {
  ArtworkDiagnostics,
  ArtworkRecord,
  mmToInchesStr,
  mmToMetersStr,
  ParsedPlacement,
  TrackSpotlight,
} from "@/lib/photometry";
import { CANONICAL_NORTH_WALL, CANONICAL_SALON } from "@/lib/canonical-snapshot";

interface PrintBlueprintSheetProps {
  placements: ParsedPlacement[];
  artworksById: Map<string, ArtworkRecord>;
  diagnosticsByPlacement: Map<string, ArtworkDiagnostics>;
  spotlights: TrackSpotlight[];
  sandboxId: string;
}

export function PrintBlueprintSheet({
  placements,
  artworksById,
  diagnosticsByPlacement,
  spotlights,
  sandboxId,
}: PrintBlueprintSheetProps) {
  const sorted = [...placements].sort((a, b) => a.x0 - b.x0);

  return (
    <section className="print-only p-4 text-black bg-white font-sans">
      <div className="border-b-2 border-black pb-3 mb-4 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            SALONPACT — PREPARATOR &amp; ELECTRICIAN INSTALLATION WORK ORDER
          </h1>
          <p className="text-xs mt-0.5">
            Exhibition: {CANONICAL_SALON.title} • Wall:{" "}
            {CANONICAL_NORTH_WALL.title} • Show Dates:{" "}
            {CANONICAL_SALON.show_dates} (46 Days @ 8h/day)
          </p>
        </div>
        <div className="text-right text-xs font-mono">
          <div>Blueprint Ref: {sandboxId}</div>
          <div>Clearance Rule: ≥ 150mm (6.0&quot;) Frame-to-Frame</div>
        </div>
      </div>

      {/* Ceiling Track Spotlight Dimmer & Aim Schedule */}
      <h2 className="text-sm font-bold uppercase tracking-wider mb-1.5">
        1. Ceiling Track Spotlight &amp; Dimmer Schedule (3.45m Track Rail, 1.80m Setback)
      </h2>
      <table className="w-full text-xs border border-black border-collapse mb-5 font-mono">
        <thead>
          <tr className="bg-neutral-100 border-b border-black">
            <th className="p-1.5 text-left border-r border-black">Fixture</th>
            <th className="p-1.5 text-left border-r border-black">
              Rail X Offset (from West Corner)
            </th>
            <th className="p-1.5 text-left border-r border-black">
              Wall Laser Aim Target (X, Height Y)
            </th>
            <th className="p-1.5 text-left border-r border-black">
              Dimmer Setting
            </th>
            <th className="p-1.5 text-left">UV Filter</th>
          </tr>
        </thead>
        <tbody>
          {spotlights.map((sp) => (
            <tr key={`print-sp-${sp.id}`} className="border-b border-black">
              <td className="p-1.5 font-bold border-r border-black">
                {sp.label}
              </td>
              <td className="p-1.5 border-r border-black">
                {mmToMetersStr(sp.rail_x_mm)} ({mmToInchesStr(sp.rail_x_mm)})
              </td>
              <td className="p-1.5 border-r border-black">
                X {mmToMetersStr(sp.aim_x_mm)} • Y {mmToInchesStr(sp.aim_y_mm)}{" "}
                ({sp.aim_y_mm}mm)
              </td>
              <td className="p-1.5 font-bold border-r border-black">
                {sp.dimmer_pct}%
              </td>
              <td className="p-1.5">
                {sp.uv_filtered ? "400nm UV Film Required ✓" : "Standard"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Nail / Picture-Hook Drill Schedule */}
      <h2 className="text-sm font-bold uppercase tracking-wider mb-1.5">
        2. Wall Nail-Drill &amp; ADA Conservation Schedule (Ordered West → East)
      </h2>
      <table className="w-full text-[11px] border border-black border-collapse font-mono">
        <thead>
          <tr className="bg-neutral-100 border-b border-black">
            <th className="p-1.5 text-left border-r border-black">ID</th>
            <th className="p-1.5 text-left border-r border-black">
              Artwork Title
            </th>
            <th className="p-1.5 text-left border-r border-black">
              Center X (from Left)
            </th>
            <th className="p-1.5 text-left border-r border-black">
              Drill Hook Height Y (50mm drop)
            </th>
            <th className="p-1.5 text-left border-r border-black">
              Centerline Sightline
            </th>
            <th className="p-1.5 text-left border-r border-black">
              Surface Lux / Cap
            </th>
            <th className="p-1.5 text-left">Anchor Hardware</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((p) => {
            const art = artworksById.get(p.artwork_id);
            const diag = diagnosticsByPlacement.get(p.id);
            const hookY = p.y1 - 50;
            return (
              <tr key={`print-pl-${p.id}`} className="border-b border-black">
                <td className="p-1.5 font-bold border-r border-black">
                  {p.artwork_id.toUpperCase()}
                </td>
                <td className="p-1.5 border-r border-black font-sans">
                  {art?.title ?? p.artwork_id}
                </td>
                <td className="p-1.5 border-r border-black">
                  {mmToMetersStr(p.centerX)} ({mmToInchesStr(p.centerX)})
                </td>
                <td className="p-1.5 font-bold border-r border-black">
                  {mmToInchesStr(hookY)} ({hookY}mm)
                </td>
                <td className="p-1.5 border-r border-black">
                  {mmToInchesStr(p.centerY)}
                </td>
                <td className="p-1.5 border-r border-black">
                  {diag ? `${diag.pointLux} / ${art?.max_lux ?? 50} lx` : "—"}
                </td>
                <td className="p-1.5 font-sans">
                  {art && art.weight_kg >= 10
                    ? `Heavy (${art.weight_kg}kg): Dual Stud Anchor`
                    : `Standard (${art?.weight_kg ?? 3}kg): 30lb Brass Hook`}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
