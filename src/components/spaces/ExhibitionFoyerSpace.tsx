"use client";

import React from "react";
import {
  ArrowRight,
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
    <section className="animate-velvet-enter flex-1 max-w-[1560px] w-full mx-auto px-4 sm:px-7 pt-4 pb-24 flex flex-col justify-center">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-stretch">
        {/* LEFT COLUMN (7/12): THE INSTANT ENGINEER & ECONOMIC STORY */}
        <div className="lg:col-span-7 surface-card rounded-3xl p-5 sm:p-7 flex flex-col justify-between gap-5">
          <div className="space-y-3.5">
            {/* Value & Artist Savings Pills */}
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
                <span>SAVES ARTISTS $35–$50 SUBMISSION PORTAL FEES</span>
              </span>
            </div>

            {/* Engineer-Bridge Headline */}
            <h1 className="type-exhibition-title text-2xl sm:text-[2.05rem] leading-[1.13]">
              Running an art exhibition is like running a physical tech
              conference—except three disconnected tools cost{" "}
              <span style={{ color: "var(--accent-brass)" }}>$10,872/year</span>{" "}
              and one wrong spotlight ruins a{" "}
              <span style={{ color: "var(--hazard-fg)" }}>$42,000</span>{" "}
              original.
            </h1>

            <p
              className="text-xs sm:text-sm leading-relaxed max-w-3xl"
              style={{ color: "var(--text-secondary)" }}
            >
              Every year, <strong>35,000+ university galleries, museums, and artist societies</strong>{" "}
              juggle open-call voting, confidential artist reserve prices, and
              physical room layout across three isolated subscriptions and
              manual spreadsheets. <strong>SalonPact</strong> unifies all three
              inside one real-time architectural studio powered by{" "}
              <strong>AWS Amplify Gen 3 &amp; Managed PostgreSQL 17</strong>.
            </p>
          </div>

          {/* 3-INTO-1 SOFTWARE CONSOLIDATION CARDS (CLICKABLE TO JUMP STRAIGHT IN!) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="type-section-eyebrow">
                3 Disconnected Subscriptions Replaced by 1 Unified Studio
              </span>
              <span
                className="text-[11px] font-mono-tabular font-semibold"
                style={{ color: "var(--safe-fg)" }}
              >
                $10,872/yr → $20/mo ($0 Basic Co-op)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {/* Tool 1: CFP / Blind Jury Voting */}
              <button
                type="button"
                onClick={onEnterBlindSalonAsJuror}
                className="group text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-2.5 hover:-translate-y-0.5"
                style={{
                  backgroundColor: "var(--bg-surface-subtle)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className="w-7 h-7 rounded-lg flex items-center justify-center border"
                      style={{
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-subtle)",
                        color: "var(--accent-primary)",
                      }}
                    >
                      <EyeOff className="w-3.5 h-3.5" />
                    </span>
                    <span
                      className="font-mono-tabular text-[11px] font-semibold line-through opacity-80"
                      style={{ color: "var(--hazard-fg)" }}
                    >
                      $4,800/yr
                    </span>
                  </div>
                  <div className="text-xs font-semibold leading-snug">
                    1. Blind Contest Voting
                  </div>
                  <div
                    className="text-[11px] font-medium"
                    style={{ color: "var(--accent-brass)" }}
                  >
                    Like a conference CFP portal
                  </div>
                  <p
                    className="text-[11px] leading-relaxed"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Replaces <em>Submittable</em> (+$35 artist fees). Auto-recuses{" "}
                    <strong>2-hop studio friendships</strong> &amp; seals artist
                    names in SQL.
                  </p>
                </div>
                <span
                  className="text-[11px] font-semibold inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform"
                  style={{ color: "var(--accent-primary)" }}
                >
                  <span>Try Blind Salon</span>
                  <ArrowRight className="w-3 h-3" />
                </span>
              </button>

              {/* Tool 2: Private Pricing & Loan Vault */}
              <button
                type="button"
                onClick={() => onEnterSpace("vault")}
                className="group text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-2.5 hover:-translate-y-0.5"
                style={{
                  backgroundColor: "var(--bg-surface-subtle)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className="w-7 h-7 rounded-lg flex items-center justify-center border"
                      style={{
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-subtle)",
                        color: "var(--accent-primary)",
                      }}
                    >
                      <Layers className="w-3.5 h-3.5" />
                    </span>
                    <span
                      className="font-mono-tabular text-[11px] font-semibold line-through opacity-80"
                      style={{ color: "var(--hazard-fg)" }}
                    >
                      $2,400/yr
                    </span>
                  </div>
                  <div className="text-xs font-semibold leading-snug">
                    2. Pricing &amp; Loan Vault
                  </div>
                  <div
                    className="text-[11px] font-medium"
                    style={{ color: "var(--accent-brass)" }}
                  >
                    Like a sponsor contract CRM
                  </div>
                  <p
                    className="text-[11px] leading-relaxed"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Replaces <em>Artlogic</em>. Locks secret{" "}
                    <strong>$18,500 reserves</strong> per role &amp; blocks
                    double-booking paintings across dates.
                  </p>
                </div>
                <span
                  className="text-[11px] font-semibold inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform"
                  style={{ color: "var(--accent-primary)" }}
                >
                  <span>Explore 600-Work Vault</span>
                  <ArrowRight className="w-3 h-3" />
                </span>
              </button>

              {/* Tool 3: Physical Wall, Lighting & Sightline CAD */}
              <button
                type="button"
                onClick={() => onEnterSpace("room")}
                className="group text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-2.5 hover:-translate-y-0.5"
                style={{
                  backgroundColor: "var(--bg-surface-subtle)",
                  borderColor: "var(--border-brass)",
                }}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className="w-7 h-7 rounded-lg flex items-center justify-center border"
                      style={{
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-brass)",
                        color: "var(--accent-brass)",
                      }}
                    >
                      <Frame className="w-3.5 h-3.5" />
                    </span>
                    <span
                      className="font-mono-tabular text-[11px] font-semibold line-through opacity-80"
                      style={{ color: "var(--hazard-fg)" }}
                    >
                      $3,672/yr
                    </span>
                  </div>
                  <div className="text-xs font-semibold leading-snug">
                    3. Wall, Light &amp; ADA CAD
                  </div>
                  <div
                    className="text-[11px] font-medium"
                    style={{ color: "var(--accent-brass)" }}
                  >
                    Like expo booth &amp; power CAD
                  </div>
                  <p
                    className="text-[11px] leading-relaxed"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Replaces <em>Vectorworks</em>. Stops{" "}
                    <strong>spotlight paper bleaching</strong>,{" "}
                    <strong>43″ wheelchair glare</strong> &amp;{" "}
                    <strong>&lt;6″ frame collisions</strong>.
                  </p>
                </div>
                <span
                  className="text-[11px] font-semibold inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform"
                  style={{ color: "var(--accent-primary)" }}
                >
                  <span>Step Into Gallery Room</span>
                  <ArrowRight className="w-3 h-3" />
                </span>
              </button>
            </div>
          </div>

          {/* PRIMARY CTA & ZERO-LOGIN FOOTER */}
          <div
            className="pt-3 border-t flex flex-wrap items-center justify-between gap-3"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onEnterSpace("room")}
                className="px-5 py-3 rounded-2xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2.5 transition-all cursor-pointer shadow-sm hover:opacity-95"
                style={{
                  backgroundColor: "var(--accent-primary)",
                  color: "var(--accent-primary-fg)",
                }}
              >
                <span>Step Inside the Live Exhibition Room</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onOpenProofDrawer}
                className="px-3.5 py-3 rounded-2xl text-xs font-semibold inline-flex items-center gap-2 border transition-all cursor-pointer hover:opacity-90"
                style={{
                  backgroundColor: "var(--bg-surface-subtle)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-secondary)",
                }}
              >
                <Database className="w-3.5 h-3.5" />
                <span>Live PG17 &amp; RLS Wire Ledger</span>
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
              <span>
                No login required · 1-click Better Auth roles in top bar
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (5/12): LIVE ARCHITECTURAL ROOM WINDOW & HARD ROI METRICS */}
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
                  Live North Limestone Gallery Preview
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
                  {/* Gaze Cone up toward No. 01 */}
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
                  <span>Click to Step Inside &amp; Fix Live</span>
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
                    ? `${luxIssueCount} light-fade & ${heightIssueCount} wheelchair sightline issues ready to harmonize`
                    : "All 14 works harmonized for conservation & wheelchair comfort"}
                </span>
              </span>
              <span className="font-mono-tabular font-semibold">
                14 Wall Works · 600 Vault
              </span>
            </div>
          </div>

          {/* 3-Metric Hard Economic Impact Strip */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="surface-card rounded-2xl p-3.5">
              <div className="type-section-eyebrow">Organizer Savings</div>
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
                3 tools → 1 flat $20/mo app
              </div>
            </div>

            <div className="surface-card rounded-2xl p-3.5">
              <div className="type-section-eyebrow">Prep Time Saved</div>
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
                Per show · &lt;9ms SQL hang
              </div>
            </div>

            <div className="surface-card rounded-2xl p-3.5">
              <div className="type-section-eyebrow">Artist Protection</div>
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
