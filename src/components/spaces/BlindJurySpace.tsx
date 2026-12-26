"use client";

import React, { useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  EyeOff,
  Lock,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";
import { ArtworkRecord, mmToInchesStr } from "@/lib/photometry";
import { CoiClosureRow, CoiEdge, JuryBallot } from "@/lib/canonical-snapshot";
import {
  CoiMergeResult,
  PersonaId,
  submitBlindJuryBallot,
  toggleCoiRelationshipEdge,
} from "@/lib/amplify-client";
import { formatCatalogueNo } from "@/lib/curatorial-formatting";

interface BlindJurySpaceProps {
  artworks: ArtworkRecord[];
  selectedArtworkId: string;
  onSelectArtworkId: (id: string) => void;
  activePersona: PersonaId;
  onSwitchToJurorLens: () => void;
  coiEdges: CoiEdge[];
  coiClosure: CoiClosureRow[];
  ballots: JuryBallot[];
  onRefreshWorkspace: () => Promise<void>;
  onOpenProofDrawer: () => void;
}

export function BlindJurySpace({
  artworks,
  selectedArtworkId,
  onSelectArtworkId,
  activePersona,
  onSwitchToJurorLens,
  coiEdges,
  coiClosure,
  ballots,
  onRefreshWorkspace,
  onOpenProofDrawer,
}: BlindJurySpaceProps) {
  const [stars, setStars] = useState<number>(5);
  const [blindNote, setBlindNote] = useState<string>(
    "Luminous tonal discipline and quiet archival presence; strongly recommended for the main wall."
  );
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [busyCoi, setBusyCoi] = useState(false);
  const [lastMerge, setLastMerge] = useState<CoiMergeResult | null>(null);

  // Filter hero shortlist for the screening easel (art-001..art-014 + any new submitted works)
  const easelPool = useMemo(() => {
    const shortlist = artworks.filter(
      (a) => a.id <= "art-014" || a.id.startsWith("art-sub-")
    );
    return shortlist.length > 0 ? shortlist : artworks.slice(0, 14);
  }, [artworks]);

  const currentIdx = Math.max(
    0,
    easelPool.findIndex((a) => a.id === selectedArtworkId)
  );
  const activeWork = easelPool[currentIdx] ?? easelPool[0] ?? null;

  const hasAtkinsEdge = coiEdges.some(
    (e) =>
      (e.user_a === "juror-dr-lin" && e.user_b === "atkins-archive") ||
      (e.user_a === "atkins-archive" && e.user_b === "juror-dr-lin")
  );

  const goPrev = () => {
    if (easelPool.length === 0) return;
    const nextIdx = (currentIdx - 1 + easelPool.length) % easelPool.length;
    onSelectArtworkId(easelPool[nextIdx].id);
    setFeedback(null);
  };

  const goNext = () => {
    if (easelPool.length === 0) return;
    const nextIdx = (currentIdx + 1) % easelPool.length;
    onSelectArtworkId(easelPool[nextIdx].id);
    setFeedback(null);
  };

  const handleCastBallot = async (targetArtworkId: string) => {
    setFeedback(null);
    const res = await submitBlindJuryBallot({
      artworkId: targetArtworkId,
      stars,
      blindNote,
    });
    if (res.ok) {
      setFeedback({
        ok: true,
        text: `Recorded your ${stars}-star blind ballot on ${formatCatalogueNo(targetArtworkId)}.`,
      });
      await onRefreshWorkspace();
    } else {
      setFeedback({
        ok: false,
        text:
          targetArtworkId === "art-013"
            ? "Fairness Shield Held: No. 13 shares a studio tie with Dr. Lin, so the ledger quietly declined this ballot."
            : res.message ?? "Sign in or switch to Guest Juror Dr. Lin to cast ballots.",
      });
    }
  };

  const handleToggleAtkinsLink = async () => {
    setBusyCoi(true);
    setFeedback(null);
    try {
      const res = await toggleCoiRelationshipEdge({
        userA: "juror-dr-lin",
        userB: "atkins-archive",
        relation: "gallery_rep",
        note: "Advisory board connection with Halstead Archival Trust",
        remove: hasAtkinsEdge,
      });
      setLastMerge(res);
      await onRefreshWorkspace();
    } finally {
      setBusyCoi(false);
    }
  };

  return (
    <div className="max-w-[1440px] w-full mx-auto px-3.5 sm:px-6 pt-4 pb-24 space-y-4 animate-velvet-enter">
      {/* Gentle Invitation Banner When Viewing Salon Outside Juror Lens */}
      {activePersona !== "juror" && (
        <div
          className="surface-card rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3"
          style={{ borderColor: "var(--border-brass)" }}
        >
          <div className="flex items-center gap-2.5 text-xs sm:text-sm">
            <EyeOff
              className="w-4 h-4 shrink-0"
              style={{ color: "var(--accent-brass)" }}
            />
            <span>
              You are previewing the Blind Salon as{" "}
              <strong className="capitalize">{activePersona}</strong>. Switch to{" "}
              <strong>Guest Juror · Dr. Lin</strong> to watch studio-connected
              works step aside automatically.
            </span>
          </div>
          <button
            type="button"
            onClick={onSwitchToJurorLens}
            className="px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            style={{
              backgroundColor: "var(--accent-primary)",
              color: "var(--accent-primary-fg)",
            }}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Enter Dr. Lin’s Juror Lens</span>
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT 7 COLUMNS: SERENE DOUBLE-BLIND SCREENING EASEL */}
        <div className="lg:col-span-7 surface-card rounded-3xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="type-section-eyebrow">
                Anonymous Curatorial Screening Easel
              </div>
              <h2 className="type-exhibition-title text-2xl sm:text-3xl mt-0.5">
                {easelPool.length} Works Eligible for Your Ballot
              </h2>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous submission"
                className="p-2 rounded-full border cursor-pointer hover:opacity-80"
                style={{
                  backgroundColor: "var(--bg-surface-subtle)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="type-caliper-mono text-xs px-2">
                {currentIdx + 1} / {easelPool.length}
              </span>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next submission"
                className="p-2 rounded-full border cursor-pointer hover:opacity-80"
                style={{
                  backgroundColor: "var(--bg-surface-subtle)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Physical Studio Easel Presentation Stage */}
          {activeWork && (
            <>
              <div
                className="rounded-2xl p-6 sm:p-8 flex flex-col items-center justify-center relative border overflow-hidden"
                style={{
                  background:
                    "radial-gradient(circle at 50% 25%, var(--wall-upper) 0%, var(--wall-lower) 100%)",
                  borderColor: "var(--border-subtle)",
                  minHeight: "310px",
                }}
              >
                {/* Wooden Easel Mast & Ledge */}
                <div
                  className="w-3 h-8 rounded-t-sm -mb-1 opacity-70"
                  style={{ backgroundColor: "#785c3a" }}
                />
                <div
                  className="p-3 rounded-md shadow-2xl border"
                  style={{
                    backgroundColor: "#faf7f0",
                    borderColor: "#c7b293",
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={activeWork.plate_asset}
                    alt={activeWork.title}
                    className="w-48 h-60 sm:w-56 sm:h-68 object-cover block"
                  />
                </div>
                <div
                  className="w-68 sm:w-76 h-3.5 rounded-sm shadow-md -mt-0.5"
                  style={{ backgroundColor: "#6e5233" }}
                />

                {/* Quiet Blind Seal Badges */}
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                  <span
                    className="px-3 py-1 rounded-full text-[11px] font-semibold border flex items-center gap-1.5"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-brass)",
                    }}
                  >
                    <Lock
                      className="w-3 h-3"
                      style={{ color: "var(--accent-brass)" }}
                    />
                    <span>Artist Signature · Sealed</span>
                  </span>
                  <span
                    className="px-3 py-1 rounded-full text-[11px] font-semibold border flex items-center gap-1.5"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-brass)",
                    }}
                  >
                    <Lock
                      className="w-3 h-3"
                      style={{ color: "var(--accent-brass)" }}
                    />
                    <span>Reserve Valuation · Sealed</span>
                  </span>
                </div>
              </div>

              {/* Anonymized Catalogue Dossier */}
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <span
                    className="font-editorial italic text-base font-semibold mr-2"
                    style={{ color: "var(--accent-brass)" }}
                  >
                    {formatCatalogueNo(activeWork.id)}
                  </span>
                  <span className="font-editorial text-2xl font-semibold">
                    {activeWork.title}
                  </span>
                  <p
                    className="text-xs mt-0.5"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {activeWork.medium_class} ·{" "}
                    {mmToInchesStr(activeWork.width_mm)} ×{" "}
                    {mmToInchesStr(activeWork.height_mm)}
                  </p>
                </div>

                <div className="flex items-center gap-1">
                  {activeWork.palette_hex.map((hex, idx) => (
                    <span
                      key={`${hex}-${idx}`}
                      className="w-4 h-4 rounded-full border"
                      style={{
                        backgroundColor: hex,
                        borderColor: "var(--border-strong)",
                      }}
                    />
                  ))}
                </div>
              </div>

              {/* Tactile 5-Star Merit Ballot */}
              <div className="surface-subtle rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold">
                    Merit Impression &amp; Curatorial Note
                  </span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setStars(n)}
                        aria-label={`Score ${n} stars`}
                        className="p-1 cursor-pointer transition-transform hover:scale-110"
                      >
                        <Star
                          className="w-5 h-5"
                          fill={n <= stars ? "var(--accent-brass)" : "none"}
                          stroke={
                            n <= stars
                              ? "var(--accent-brass)"
                              : "var(--text-muted)"
                          }
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={blindNote}
                    onChange={(e) => setBlindNote(e.target.value)}
                    placeholder="Anonymous curatorial impression..."
                    className="flex-1 px-3.5 py-2 rounded-xl border text-xs outline-none"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-strong)",
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => void handleCastBallot(activeWork.id)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                    style={{
                      backgroundColor: "var(--accent-primary)",
                      color: "var(--accent-primary-fg)",
                    }}
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Record {stars}★ Ballot</span>
                  </button>
                </div>

                {feedback && (
                  <div
                    className="p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2"
                    style={
                      feedback.ok
                        ? {
                            backgroundColor: "var(--safe-bg)",
                            borderColor: "var(--safe-border)",
                            color: "var(--safe-fg)",
                          }
                        : {
                            backgroundColor: "var(--warn-bg)",
                            borderColor: "var(--warn-border)",
                            color: "var(--warn-fg)",
                          }
                    }
                  >
                    <span>{feedback.text}</span>
                    {!feedback.ok && (
                      <button
                        type="button"
                        onClick={onOpenProofDrawer}
                        className="underline font-semibold shrink-0 cursor-pointer"
                      >
                        View Ledger ↗
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Thumbnail Strip of Eligible Works */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {easelPool.map((art) => {
                  const selected = art.id === activeWork.id;
                  return (
                    <button
                      key={art.id}
                      type="button"
                      onClick={() => onSelectArtworkId(art.id)}
                      className="shrink-0 p-1 rounded-xl border transition-all cursor-pointer"
                      style={
                        selected
                          ? {
                              backgroundColor: "var(--accent-soft)",
                              borderColor: "var(--accent-primary)",
                            }
                          : {
                              backgroundColor: "var(--bg-surface-subtle)",
                              borderColor: "var(--border-subtle)",
                              opacity: 0.78,
                            }
                      }
                      title={`${formatCatalogueNo(art.id)} · ${art.title}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={art.plate_asset}
                        alt={art.title}
                        className="w-10 h-12 object-cover rounded-lg"
                      />
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* RIGHT 5 COLUMNS: INTERACTIVE VISUAL RELATIONSHIP WEB (1-HOP & 2-HOP STUDIO TIES) */}
        <div className="lg:col-span-5 surface-card rounded-3xl p-5 sm:p-6 space-y-4">
          <div>
            <div className="type-section-eyebrow">
              Interactive Studio Relationship Web
            </div>
            <h3 className="type-exhibition-title text-2xl mt-0.5">
              Automatic Conflict-of-Interest Shield
            </h3>
            <p
              className="text-xs leading-relaxed mt-1"
              style={{ color: "var(--text-secondary)" }}
            >
              When a juror advised an artist directly—or shares a printmaking
              studio through a colleague—those works step off their easel
              automatically so every score stays beyond reproach.
            </p>
          </div>

          {/* Interactive SVG Node-Link Relationship Graph */}
          <div className="surface-subtle rounded-2xl p-3 border overflow-hidden">
            <svg
              viewBox="0 0 600 385"
              className="w-full h-auto block select-none"
              role="img"
              aria-label="Juror and artist relationship network"
            >
              {/* 1-Hop Direct Advisor Arc: Dr. Lin (68,192) -> Julian Vance (506,66) */}
              <path
                d="M 106 164 C 188 86, 308 66, 434 66"
                fill="none"
                stroke="var(--hazard-fg)"
                strokeWidth={3}
              />
              <text
                x={248}
                y={48}
                textAnchor="middle"
                fontSize={11}
                fontWeight="600"
                fill="var(--hazard-fg)"
              >
                Thesis Advisor (1-Hop)
              </text>

              {/* 2-Hop Shared Studio Path: Dr. Lin (68,192) -> Prof. Sato (258,192) -> Maya (506,192) */}
              <line
                x1={114}
                y1={192}
                x2={210}
                y2={192}
                stroke="var(--warn-fg)"
                strokeWidth={3}
              />
              <line
                x1={306}
                y1={192}
                x2={434}
                y2={192}
                stroke="var(--warn-fg)"
                strokeWidth={3}
              />
              <text
                x={162}
                y={177}
                textAnchor="middle"
                fontSize={10.5}
                fill="var(--text-muted)"
              >
                Co-Advisor
              </text>
              <text
                x={370}
                y={177}
                textAnchor="middle"
                fontSize={10.5}
                fontWeight="600"
                fill="var(--warn-fg)"
              >
                Shared Press
              </text>
              <text
                x={370}
                y={211}
                textAnchor="middle"
                fontSize={9.5}
                fontWeight="600"
                fill="var(--warn-fg)"
                opacity={0.9}
              >
                (2-Hop Tie)
              </text>

              {/* Interactive Toggleable Bottom Arc: Dr. Lin (68,192) -> Atkins Trust (506,318) */}
              <g
                style={{ cursor: "pointer" }}
                onClick={() => void handleToggleAtkinsLink()}
              >
                <path
                  d="M 106 220 C 188 298, 308 318, 434 318"
                  fill="none"
                  stroke={
                    hasAtkinsEdge ? "var(--hazard-fg)" : "var(--border-strong)"
                  }
                  strokeWidth={3}
                  strokeDasharray={hasAtkinsEdge ? "none" : "7 6"}
                />
                <text
                  x={248}
                  y={346}
                  textAnchor="middle"
                  fontSize={11}
                  fontWeight="600"
                  fill={
                    hasAtkinsEdge ? "var(--hazard-fg)" : "var(--text-muted)"
                  }
                >
                  {hasAtkinsEdge
                    ? "Advisory Board Tie Active"
                    : "Click to Simulate Advisory Tie"}
                </text>
              </g>

              {/* Hub Node: Dr. Marcus Lin */}
              <g transform="translate(68, 192)">
                <circle
                  r={46}
                  fill="var(--bg-surface)"
                  stroke="var(--accent-primary)"
                  strokeWidth={3}
                />
                <text
                  y={-4}
                  textAnchor="middle"
                  fontSize={12}
                  fontWeight="700"
                  fill="var(--text-primary)"
                >
                  Dr. Lin
                </text>
                <text
                  y={13}
                  textAnchor="middle"
                  fontSize={10}
                  fill="var(--text-muted)"
                >
                  Guest Juror
                </text>
              </g>

              {/* Bridge Node: Prof. Kenji Sato */}
              <g transform="translate(258, 192)">
                <rect
                  x={-48}
                  y={-27}
                  width={96}
                  height={54}
                  rx={14}
                  fill="var(--bg-surface)"
                  stroke="var(--warn-border)"
                  strokeWidth={2.5}
                />
                <text
                  y={-3}
                  textAnchor="middle"
                  fontSize={11}
                  fontWeight="600"
                  fill="var(--text-primary)"
                >
                  Prof. Sato
                </text>
                <text
                  y={12}
                  textAnchor="middle"
                  fontSize={9.5}
                  fill="var(--text-muted)"
                >
                  Foundry Press
                </text>
              </g>

              {/* Target Node 1: Julian Vance (No. 14) */}
              <g transform="translate(506, 66)">
                <rect
                  x={-72}
                  y={-31}
                  width={144}
                  height={62}
                  rx={14}
                  fill="var(--hazard-bg)"
                  stroke="var(--hazard-border)"
                  strokeWidth={2}
                />
                <text
                  y={-6}
                  textAnchor="middle"
                  fontSize={11.5}
                  fontWeight="700"
                  fill="var(--hazard-fg)"
                >
                  Julian Vance
                </text>
                <text
                  y={12}
                  textAnchor="middle"
                  fontSize={10}
                  fill="var(--hazard-fg)"
                >
                  No. 14 · Stepped Aside
                </text>
              </g>

              {/* Target Node 2: Maya Lin-Chen (No. 13) */}
              <g transform="translate(506, 192)">
                <rect
                  x={-72}
                  y={-31}
                  width={144}
                  height={62}
                  rx={14}
                  fill="var(--warn-bg)"
                  stroke="var(--warn-border)"
                  strokeWidth={2}
                />
                <text
                  y={-6}
                  textAnchor="middle"
                  fontSize={11.5}
                  fontWeight="700"
                  fill="var(--warn-fg)"
                >
                  Maya Lin-Chen
                </text>
                <text
                  y={12}
                  textAnchor="middle"
                  fontSize={10}
                  fill="var(--warn-fg)"
                >
                  No. 13 · Stepped Aside
                </text>
              </g>

              {/* Interactive Target Node 3: Atkins Heritage Trust (No. 01) */}
              <g
                transform="translate(506, 318)"
                style={{ cursor: "pointer" }}
                onClick={() => void handleToggleAtkinsLink()}
              >
                <rect
                  x={-72}
                  y={-31}
                  width={144}
                  height={62}
                  rx={14}
                  fill={
                    hasAtkinsEdge ? "var(--hazard-bg)" : "var(--safe-bg)"
                  }
                  stroke={
                    hasAtkinsEdge
                      ? "var(--hazard-border)"
                      : "var(--safe-border)"
                  }
                  strokeWidth={2}
                />
                <text
                  y={-6}
                  textAnchor="middle"
                  fontSize={11.5}
                  fontWeight="700"
                  fill={
                    hasAtkinsEdge ? "var(--hazard-fg)" : "var(--safe-fg)"
                  }
                >
                  Atkins Trust
                </text>
                <text
                  y={12}
                  textAnchor="middle"
                  fontSize={10}
                  fill={
                    hasAtkinsEdge ? "var(--hazard-fg)" : "var(--safe-fg)"
                  }
                >
                  {hasAtkinsEdge
                    ? "No. 01 · Stepped Aside"
                    : "No. 01 · On Easel ✓"}
                </text>
              </g>
            </svg>
          </div>

          {/* Interactive Relationship Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              disabled={busyCoi}
              onClick={() => void handleToggleAtkinsLink()}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer transition-colors"
              style={{
                backgroundColor: "var(--bg-surface-subtle)",
                borderColor: "var(--border-strong)",
              }}
            >
              {busyCoi
                ? "Updating Relationship Web..."
                : hasAtkinsEdge
                  ? "Clear Atkins Advisory Tie (Return No. 01)"
                  : "+ Simulate Advisory Tie with Atkins Trust"}
            </button>

            <button
              type="button"
              onClick={() => void handleCastBallot("art-013")}
              className="px-3 py-2 rounded-xl text-xs font-semibold border flex items-center gap-1.5 cursor-pointer"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-secondary)",
              }}
              title="Verify that even a direct API vote on stepped-aside No. 13 is declined"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Test Shield on No. 13</span>
            </button>
          </div>

          {/* Subtle Summary Footer */}
          <div
            className="text-[11px] flex items-center justify-between pt-1"
            style={{ color: "var(--text-muted)" }}
          >
            <span>
              Active recusals: <strong>{coiClosure.length}</strong> · Ballots
              cast: <strong>{ballots.length}</strong>
            </span>
            {lastMerge && (
              <button
                type="button"
                onClick={onOpenProofDrawer}
                className="type-caliper-mono underline cursor-pointer"
              >
                Synced in {lastMerge.sql_exec_ms}ms ↗
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
