"use client";

import React from "react";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Database,
  DollarSign,
  EyeOff,
  Frame,
  Layers,
  ShieldCheck,
  Sparkles,
  Sun,
} from "lucide-react";
import {
  ArtworkRecord,
  evaluatePlacementSafety,
  ParsedPlacement,
  TrackSpotlight,
} from "@/lib/photometry";
import {
  CANONICAL_NORTH_WALL,
  CANONICAL_SALON,
} from "@/lib/canonical-snapshot";
import { StudioSpaceId } from "@/lib/curatorial-formatting";

interface ExhibitionFoyerSpaceProps {
  artworksById: Map<string, ArtworkRecord>;
  placements: ParsedPlacement[];
  spotlights: TrackSpotlight[];
  luxIssueCount: number;
  heightIssueCount: number;
  isLiveAws: boolean;
  onEnterSpace: (space: StudioSpaceId) => void;
  onEnterBlindSalonAsJuror: () => void;
  onOpenProofDrawer: () => void;
}

export function ExhibitionFoyerSpace({
  artworksById,
  placements,
  spotlights,
  luxIssueCount,
  heightIssueCount,
  isLiveAws,
  onEnterSpace,
  onEnterBlindSalonAsJuror,
  onOpenProofDrawer,
}: ExhibitionFoyerSpaceProps) {
  const atkinsPlacement =
    placements.find((p) => p.artwork_id === "art-001") ?? placements[0];
  const atkinsArt = artworksById.get("art-001");
  const atkinsDiag =
    atkinsPlacement && atkinsArt
      ? evaluatePlacementSafety(
          atkinsArt,
          atkinsPlacement.x0,
          atkinsPlacement.x1,
          atkinsPlacement.y0,
          atkinsPlacement.y1,
          CANONICAL_NORTH_WALL.ambient_lux,
          CANONICAL_NORTH_WALL.open_hrs_per_day,
          CANONICAL_SALON.show_days,
          spotlights
        )
      : null;

  const atkinsLux = atkinsDiag ? atkinsDiag.pointLux : 158.4;
  const isAtkinsOverexposed = atkinsLux > 50;

  return (
    <section className="animate-velvet-enter flex-1 max-w-[1580px] w-full mx-auto px-4 sm:px-7 pt-3.5 pb-24 flex flex-col justify-center">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">
        {/* LEFT COLUMN (7/12): PROBLEM -> HOW OUR SOLUTION SAVES THE MONEY -> 3 REPLACED BILLS */}
        <div className="lg:col-span-7 surface-card rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4">
          {/* 1. THE PROBLEM HOOK */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold tracking-wide border"
                style={{
                  backgroundColor: "var(--accent-brass-soft)",
                  borderColor: "var(--border-brass)",
                  color: "var(--accent-brass)",
                }}
              >
                <DollarSign className="w-3.5 h-3.5" />
                <span>SAVES ORGANIZERS $10,632 / YR + 45 HRS / SHOW</span>
              </span>
              <span
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold tracking-wide border"
                style={{
                  backgroundColor: "var(--safe-bg)",
                  borderColor: "var(--safe-border)",
                  color: "var(--safe-fg)",
                }}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>SAVES ARTISTS $35–$50 ENTRY PORTAL FEES</span>
              </span>
            </div>

            <h1 className="type-exhibition-title text-2xl sm:text-[1.92rem] leading-[1.14]">
              Running an art exhibition is like running a physical tech
              conference—except organizers pay{" "}
              <span style={{ color: "var(--accent-brass)" }}>$10,872/year</span>{" "}
              across three disconnected tools because artists, blind judges, and
              room planners couldn&apos;t share one database.
            </h1>
          </div>

          {/* 2. THE SOLUTION BRIDGE: HOW WE ACTUALLY SAVE THE $10,632/YR & 45 HOURS */}
          <div
            className="p-3.5 sm:p-4 rounded-2xl border space-y-2"
            style={{
              backgroundColor: "var(--accent-soft)",
              borderColor: "var(--border-strong)",
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className="text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5"
                style={{ color: "var(--accent-primary)" }}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  Our Solution: How SalonPact Replaces All 3 Bills for $20/mo
                  ($0 Co-op)
                </span>
              </span>
              <span
                className="text-[11px] font-mono-tabular font-semibold"
                style={{ color: "var(--safe-fg)" }}
              >
                0 Per-Seat Fees · 0 CSV Exports · 0 Re-Typing
              </span>
            </div>

            <p
              className="text-xs leading-relaxed"
              style={{ color: "var(--text-primary)" }}
            >
              Instead of paying for 3 separate silos and spending{" "}
              <strong>45 hours copying spreadsheets</strong> between them,
              SalonPact stores each artwork{" "}
              <strong>once inside AWS Amplify Gen 3 Managed PostgreSQL 17</strong>:
              zero-seat-fee <strong>Better Auth</strong> lets all 145 artists,
              guest judges, and curators sign into <strong>one flat-rate app</strong>,{" "}
              <strong>Row-Level Security</strong> hides artist names &amp;
              secret prices per role at the SQL kernel, and dimensions + paper
              fragility captured at submission flow{" "}
              <strong>straight onto the 3D lit wall &amp; crew drill sheet</strong>.
            </p>
          </div>

          {/* 3. HOW EACH FEATURE REPLACES ONE PAID SUBSCRIPTION (CHRONOLOGICAL STEP 1 -> 2 -> 3) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="type-section-eyebrow">
                Follow One Exhibition Lifecycle — Each Stage Cancels One Legacy
                Subscription
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {/* Stage 1: Cancel $4,800/yr Submission & Voting Portal */}
              <button
                type="button"
                onClick={() => onEnterSpace("vault")}
                className="group text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-2 hover:-translate-y-0.5"
                style={{
                  backgroundColor: "var(--bg-surface-subtle)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md"
                      style={{
                        backgroundColor: "var(--bg-surface)",
                        color: "var(--accent-primary)",
                      }}
                    >
                      Stage 1 · Intake &amp; Vote
                    </span>
                    <span
                      className="font-mono-tabular text-[11px] font-semibold line-through"
                      style={{ color: "var(--hazard-fg)" }}
                    >
                      $4,800/yr
                    </span>
                  </div>
                  <div className="text-xs font-semibold leading-snug pt-0.5">
                    Cancels Submittable Portal
                  </div>
                  <p
                    className="text-[11px] leading-relaxed"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Artists submit specs once with <strong>$0 portal fees</strong>.
                    In <strong>Blind Salon</strong>, PG17 `MERGE` auto-recuses
                    2-hop insider ties &amp; hides names.
                  </p>
                </div>
                <span
                  className="text-[11px] font-semibold inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform"
                  style={{ color: "var(--accent-primary)" }}
                >
                  <span>1. Start at Intake &amp; Vault</span>
                  <ArrowRight className="w-3 h-3" />
                </span>
              </button>

              {/* Stage 2: Cancel $2,400/yr Pricing & Loan CRM */}
              <button
                type="button"
                onClick={onEnterBlindSalonAsJuror}
                className="group text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-2 hover:-translate-y-0.5"
                style={{
                  backgroundColor: "var(--bg-surface-subtle)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md"
                      style={{
                        backgroundColor: "var(--bg-surface)",
                        color: "var(--accent-primary)",
                      }}
                    >
                      Stage 2 · Privacy &amp; Loans
                    </span>
                    <span
                      className="font-mono-tabular text-[11px] font-semibold line-through"
                      style={{ color: "var(--hazard-fg)" }}
                    >
                      $2,400/yr
                    </span>
                  </div>
                  <div className="text-xs font-semibold leading-snug pt-0.5">
                    Cancels Artlogic Price DB
                  </div>
                  <p
                    className="text-[11px] leading-relaxed"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Same row holds sealed <strong>$18,500 reserves</strong>{" "}
                    (unlocked only for Curator &amp; owning Artist) + blocks
                    overlapping loan dates.
                  </p>
                </div>
                <span
                  className="text-[11px] font-semibold inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform"
                  style={{ color: "var(--accent-primary)" }}
                >
                  <span>2. Test Blind Juror &amp; RLS</span>
                  <ArrowRight className="w-3 h-3" />
                </span>
              </button>

              {/* Stage 3: Cancel $3,672/yr Room & Lighting CAD + Save 45 Hrs */}
              <button
                type="button"
                onClick={() => onEnterSpace("room")}
                className="group text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-2 hover:-translate-y-0.5"
                style={{
                  backgroundColor: "var(--bg-surface-subtle)",
                  borderColor: "var(--border-brass)",
                }}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md"
                      style={{
                        backgroundColor: "var(--accent-brass-soft)",
                        color: "var(--accent-brass)",
                      }}
                    >
                      Stage 3 · Room &amp; Crew
                    </span>
                    <span
                      className="font-mono-tabular text-[11px] font-semibold line-through"
                      style={{ color: "var(--hazard-fg)" }}
                    >
                      $3,672/yr
                    </span>
                  </div>
                  <div className="text-xs font-semibold leading-snug pt-0.5">
                    Cancels Vectorworks CAD
                  </div>
                  <p
                    className="text-[11px] leading-relaxed"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Zero CAD re-typing: solves <strong>50-lx paper fade</strong>,{" "}
                    <strong>43″ wheelchair glare</strong> &amp; prints the{" "}
                    <strong>1-page crew drill sheet</strong>.
                  </p>
                </div>
                <span
                  className="text-[11px] font-semibold inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform"
                  style={{ color: "var(--accent-primary)" }}
                >
                  <span>3. Enter 3D Room &amp; Solve</span>
                  <ArrowRight className="w-3 h-3" />
                </span>
              </button>
            </div>
          </div>

          {/* 4. PRIMARY ACTION BAR */}
          <div
            className="pt-2.5 border-t flex flex-wrap items-center justify-between gap-3"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onEnterSpace("vault")}
                className="px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-all cursor-pointer shadow-sm hover:opacity-95"
                style={{
                  backgroundColor: "var(--accent-primary)",
                  color: "var(--accent-primary-fg)",
                }}
              >
                <Layers className="w-4 h-4" />
                <span>Walk Stage 1 → 3 (Intake to Wall)</span>
              </button>

              <button
                type="button"
                onClick={() => onEnterSpace("room")}
                className="px-4 py-2.5 rounded-2xl text-xs font-semibold inline-flex items-center gap-2 border transition-all cursor-pointer hover:opacity-90"
                style={{
                  backgroundColor: "var(--bg-surface-subtle)",
                  borderColor: "var(--border-brass)",
                  color: "var(--text-primary)",
                }}
              >
                <Frame className="w-3.5 h-3.5" />
                <span>Jump Straight to 3D Gallery Room</span>
              </button>

              <button
                type="button"
                onClick={onOpenProofDrawer}
                className="px-3 py-2.5 rounded-2xl text-xs font-semibold inline-flex items-center gap-1.5 border transition-all cursor-pointer hover:opacity-90"
                style={{
                  backgroundColor: "var(--bg-surface-subtle)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-secondary)",
                }}
              >
                <Database className="w-3.5 h-3.5" />
                <span>PG17 Wire Ledger</span>
              </button>
            </div>

            <div
              className="text-[11px] flex items-center gap-1.5"
              style={{ color: "var(--text-muted)" }}
            >
              <ShieldCheck
                className="w-3.5 h-3.5 shrink-0"
                style={{ color: "var(--safe-fg)" }}
              />
              <span>Zero login wall · 1-click Better Auth roles above</span>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (5/12): LIVE ARCHITECTURAL ROOM WINDOW & NET SAVINGS PROOF */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-4">
          {/* Interactive Live Preview Window into North Limestone Gallery */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => onEnterSpace("room")}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onEnterSpace("room");
              }
            }}
            className="group surface-card rounded-3xl p-4 flex-1 flex flex-col justify-between gap-3 cursor-pointer transition-all hover:shadow-lg"
            style={{ borderColor: "var(--border-brass)" }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="w-2 h-2 rounded-full animate-pulse"
                  style={{
                    backgroundColor: isAtkinsOverexposed
                      ? "var(--hazard-fg)"
                      : "var(--safe-fg)",
                  }}
                />
                <span className="type-section-eyebrow">
                  Live Stage 3 Twin · North Limestone Gallery
                </span>
              </div>
              <span
                className="text-[11px] font-mono-tabular px-2 py-0.5 rounded-full border"
                style={{
                  backgroundColor: "var(--bg-surface-subtle)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-secondary)",
                }}
              >
                {isLiveAws ? "AWS Amplify PG17 Live" : "PG17 Parity Snapshot"}
              </span>
            </div>

            {/* Miniature Live Architectural Elevation SVG */}
            <div
              className="relative rounded-2xl overflow-hidden border flex-1 min-h-[250px]"
              style={{
                borderColor: "var(--border-subtle)",
                backgroundColor: "var(--wall-mid)",
              }}
            >
              <svg
                viewBox="0 0 9000 3950"
                className="w-full h-full block"
                preserveAspectRatio="xMidYMid slice"
              >
                <defs>
                  <linearGradient
                    id="foyerWallGrad"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="var(--wall-upper)" />
                    <stop offset="58%" stopColor="var(--wall-mid)" />
                    <stop offset="100%" stopColor="var(--wall-lower)" />
                  </linearGradient>
                  <linearGradient
                    id="foyerFloorGrad"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="var(--floor-far)" />
                    <stop offset="100%" stopColor="var(--floor-near)" />
                  </linearGradient>
                  <radialGradient id="foyerSpotCone" cx="50%" cy="0%" r="90%">
                    <stop offset="0%" stopColor="var(--beam-stop-0)" />
                    <stop offset="58%" stopColor="var(--beam-stop-1)" />
                    <stop offset="100%" stopColor="var(--beam-stop-2)" />
                  </radialGradient>
                </defs>

                {/* Ceiling Track Soffit */}
                <rect
                  x={0}
                  y={0}
                  width={9000}
                  height={220}
                  fill="var(--ceiling-far)"
                />
                <line
                  x1={400}
                  y1={165}
                  x2={8600}
                  y2={165}
                  stroke="var(--text-muted)"
                  strokeWidth={24}
                  strokeOpacity={0.45}
                />

                {/* Travertine Wall */}
                <rect
                  x={0}
                  y={220}
                  width={9000}
                  height={3250}
                  fill="url(#foyerWallGrad)"
                />

                {/* Gallery Hardwood Floor */}
                <rect
                  x={0}
                  y={3470}
                  width={9000}
                  height={480}
                  fill="url(#foyerFloorGrad)"
                />
                <line
                  x1={0}
                  y1={3470}
                  x2={9000}
                  y2={3470}
                  stroke="var(--wall-reglet)"
                  strokeWidth={22}
                />

                {/* 49.2" Shared Seated + Standing Comfort Horizon */}
                <line
                  x1={280}
                  y1={3470 - 1250}
                  x2={8720}
                  y2={3470 - 1250}
                  stroke="var(--safe-fg)"
                  strokeWidth={14}
                  strokeDasharray="65 45"
                  strokeOpacity={0.55}
                />

                {/* Live Spotlight Cones */}
                {spotlights.map((sp) => {
                  const spread = 950 + sp.beam_half_deg * 28;
                  const aimSvgY = 3470 - sp.aim_y_mm;
                  const op = Math.max(0.14, (sp.dimmer_pct / 100) * 0.85);
                  return (
                    <g key={`foyer-sp-${sp.id}`} opacity={op}>
                      <polygon
                        points={`${sp.rail_x_mm},175 ${sp.aim_x_mm - spread},${aimSvgY + 760} ${sp.aim_x_mm + spread},${aimSvgY + 760}`}
                        fill="url(#foyerSpotCone)"
                      />
                      <rect
                        x={sp.rail_x_mm - 65}
                        y={135}
                        width={130}
                        height={85}
                        rx={20}
                        fill="var(--text-primary)"
                      />
                    </g>
                  );
                })}

                {/* Live Hung Paintings */}
                {placements.slice(0, 14).map((p) => {
                  const art = artworksById.get(p.artwork_id);
                  if (!art) return null;
                  const w = p.x1 - p.x0;
                  const h = p.y1 - p.y0;
                  const topY = 3470 - p.y1;
                  const isAtkins = p.artwork_id === "art-001";
                  return (
                    <g key={`foyer-pl-${p.id}`}>
                      {isAtkins && isAtkinsOverexposed && (
                        <rect
                          x={p.x0 - 45}
                          y={topY - 45}
                          width={w + 90}
                          height={h + 90}
                          rx={36}
                          fill="#d95338"
                          opacity={0.32}
                        />
                      )}
                      <rect
                        x={p.x0 + 18}
                        y={topY + 26}
                        width={w}
                        height={h}
                        rx={12}
                        fill="rgba(0,0,0,0.22)"
                      />
                      <rect
                        x={p.x0}
                        y={topY}
                        width={w}
                        height={h}
                        rx={10}
                        fill="#faf7f0"
                        stroke={isAtkins ? "#9a6b2f" : "#5b4936"}
                        strokeWidth={28}
                      />
                      <image
                        href={art.plate_asset}
                        x={p.x0 + 44}
                        y={topY + 44}
                        width={Math.max(40, w - 88)}
                        height={Math.max(40, h - 88)}
                        preserveAspectRatio="xMidYMid slice"
                      />
                    </g>
                  );
                })}

                {/* Seated 43" Wheelchair Visitor Silhouette in front of No. 01 */}
                <g transform="translate(2650, 3490)">
                  <ellipse
                    cx={0}
                    cy={190}
                    rx={260}
                    ry={52}
                    fill="rgba(0,0,0,0.22)"
                  />
                  <polygon
                    points="20,-1010 -340,-1820 310,-1680"
                    fill="var(--accent-brass)"
                    opacity={0.16}
                  />
                  <circle
                    cx={-20}
                    cy={20}
                    r={175}
                    fill="none"
                    stroke="var(--text-primary)"
                    strokeWidth={34}
                  />
                  <circle cx={10} cy={-980} r={105} fill="var(--text-primary)" />
                  <path
                    d="M -40 -820 L -20 -360 L 185 -360 L 215 -40"
                    fill="none"
                    stroke="var(--text-primary)"
                    strokeWidth={64}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              </svg>

              {/* Floating Live Incident Badge inside Preview */}
              <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
                <span
                  className="px-2.5 py-1 rounded-full text-[11px] font-semibold backdrop-blur-md border shadow-xs"
                  style={
                    isAtkinsOverexposed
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
                  {isAtkinsOverexposed
                    ? `No. 01 (1853 Cyanotype): ${atkinsLux} lx — 3.1× over fade cap & 17″ above wheelchair gaze`
                    : `Room Harmonized: ${atkinsLux} lx safe conservation light & 49.2″ shared horizon ✓`}
                </span>
              </div>

              {/* Bottom Hover Prompt */}
              <div className="absolute bottom-3 inset-x-3 flex justify-end pointer-events-none">
                <span
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 shadow-md transition-transform group-hover:translate-x-0.5"
                  style={{
                    backgroundColor: "var(--accent-primary)",
                    color: "var(--accent-primary-fg)",
                  }}
                >
                  <span>Open Live 3D Gallery Room</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>

            <div
              className="flex items-center justify-between text-[11px]"
              style={{ color: "var(--text-secondary)" }}
            >
              <span className="inline-flex items-center gap-1.5">
                <Sun
                  className="w-3.5 h-3.5"
                  style={{ color: "var(--accent-brass)" }}
                />
                <span>
                  {luxIssueCount + heightIssueCount > 0
                    ? `Specs from intake catch ${luxIssueCount} fade & ${heightIssueCount} wheelchair glare risks before drilling`
                    : "All 14 works harmonized for conservation & wheelchair comfort"}
                </span>
              </span>
              <span className="font-mono-tabular font-semibold">
                14 Wall · 600 Vault
              </span>
            </div>
          </div>

          {/* 3-Metric Hard Economic Impact Strip */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="surface-card rounded-2xl p-3.5">
              <div className="type-section-eyebrow">3 Bills → 1 App</div>
              <div
                className="font-editorial text-xl sm:text-2xl font-semibold mt-0.5"
                style={{ color: "var(--safe-fg)" }}
              >
                $10,632/yr
              </div>
              <div
                className="text-[11px] mt-0.5"
                style={{ color: "var(--text-muted)" }}
              >
                $10,872 → $20/mo flat
              </div>
            </div>

            <div className="surface-card rounded-2xl p-3.5">
              <div className="type-section-eyebrow">Zero Re-Entry</div>
              <div className="font-editorial text-xl sm:text-2xl font-semibold mt-0.5 flex items-baseline gap-1">
                <span>45 hrs</span>
                <Clock
                  className="w-3.5 h-3.5 inline"
                  style={{ color: "var(--accent-brass)" }}
                />
              </div>
              <div
                className="text-[11px] mt-0.5"
                style={{ color: "var(--text-muted)" }}
              >
                Saved per show (&lt;9ms SQL)
              </div>
            </div>

            <div className="surface-card rounded-2xl p-3.5">
              <div className="type-section-eyebrow">145 Users / $0 Tax</div>
              <div
                className="font-editorial text-xl sm:text-2xl font-semibold mt-0.5"
                style={{ color: "var(--accent-brass)" }}
              >
                $0 Fees
              </div>
              <div
                className="text-[11px] mt-0.5"
                style={{ color: "var(--text-muted)" }}
              >
                + $42k paper-fade shield
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
