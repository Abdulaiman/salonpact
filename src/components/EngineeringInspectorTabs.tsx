"use client";

import React, { useEffect, useState } from "react";
import {
  Activity,
  AlertOctagon,
  Calculator,
  ChevronDown,
  ChevronRight,
  GitMerge,
  Layers,
  PlusCircle,
  Printer,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Star,
} from "lucide-react";
import {
  ArtworkRecord,
  mmToInchesStr,
  mmToMetersStr,
  ParsedPlacement,
  TrackSpotlight,
} from "@/lib/photometry";
import {
  CoiClosureRow,
  CoiEdge,
  JuryBallot,
  VaultHarmonyHit,
} from "@/lib/canonical-snapshot";
import {
  CoiMergeResult,
  PersonaId,
  searchVaultHarmony,
  submitBlindJuryBallot,
  submitNewArtistConsignment,
  toggleCoiRelationshipEdge,
  WireLogEntry,
} from "@/lib/amplify-client";

export type InspectorTabId = "wire" | "jury" | "vault" | "roi";

interface EngineeringInspectorTabsProps {
  activeTab: InspectorTabId;
  onSelectTab: (tab: InspectorTabId) => void;
  wireLogs: WireLogEntry[];
  activePersona: PersonaId;
  selectedArtwork: ArtworkRecord | null;
  artworksById: Map<string, ArtworkRecord>;
  placements: ParsedPlacement[];
  spotlights: TrackSpotlight[];
  coiEdges: CoiEdge[];
  coiClosure: CoiClosureRow[];
  ballots: JuryBallot[];
  onRefreshWorkspace: () => Promise<void>;
  onMountVaultArtwork: (art: {
    id: string;
    width_mm: number;
    height_mm: number;
    title: string;
  }) => Promise<void>;
  onTestDoubleLoanConflict: () => Promise<void>;
  onSelectArtworkId: (id: string) => void;
  onPrintBlueprint: () => void;
}

export function EngineeringInspectorTabs({
  activeTab,
  onSelectTab,
  wireLogs,
  activePersona,
  selectedArtwork,
  artworksById,
  placements,
  spotlights,
  coiEdges,
  coiClosure,
  ballots,
  onRefreshWorkspace,
  onMountVaultArtwork,
  onTestDoubleLoanConflict,
  onSelectArtworkId,
  onPrintBlueprint,
}: EngineeringInspectorTabsProps) {
  const [expandedWireId, setExpandedWireId] = useState<string | null>(null);

  // Blind Jury & COI state
  const [stars, setStars] = useState<number>(5);
  const [blindNote, setBlindNote] = useState<string>(
    "Strong tonal discipline & archival craft; recommended for main limestone wall."
  );
  const [juryStatus, setJuryStatus] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [lastMergeResult, setLastMergeResult] = useState<CoiMergeResult | null>(
    null
  );
  const [busyCoi, setBusyCoi] = useState(false);

  // Vault Search state
  const [vaultQuery, setVaultQuery] = useState("");
  const [vaultMinLuxCap, setVaultMinLuxCap] = useState<number>(45);
  const [vaultHits, setVaultHits] = useState<VaultHarmonyHit[]>([]);
  const [loadingVault, setLoadingVault] = useState(false);

  // ROI Calculator & Artist Submission state
  const [showsPerYear, setShowsPerYear] = useState(6);
  const [cadSeats, setCadSeats] = useState(2);
  const [includeSubmittable, setIncludeSubmittable] = useState(true);

  const [newTitle, setNewTitle] = useState("Estuary Indigo Botanica VII");
  const [newMedium, setNewMedium] = useState(
    "Cyanotype & Walnut Ink on Cotton Rag"
  );
  const [newMaxLux, setNewMaxLux] = useState(50);
  const [newReserveUsd, setNewReserveUsd] = useState(4800);
  const [newLegalName, setNewLegalName] = useState(
    "Maya Lin-Chen (Studio 4B Direct)"
  );
  const [newAddress, setNewAddress] = useState(
    "118 Riverfront Foundry Lofts, #4B, Providence, RI"
  );
  const [submitBanner, setSubmitBanner] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const anchorId = selectedArtwork?.id ?? "art-001";

  useEffect(() => {
    if (activeTab !== "vault") return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoadingVault(true);
      try {
        const res = await searchVaultHarmony({
          anchorArtworkId: anchorId,
          maxWidthMm: 1200,
          spotLux: vaultMinLuxCap,
          query: vaultQuery,
        });
        if (!cancelled) setVaultHits(res);
      } finally {
        if (!cancelled) setLoadingVault(false);
      }
    }, 120);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [activeTab, anchorId, vaultMinLuxCap, vaultQuery]);

  const hasExtraAtkinsConflict = coiEdges.some(
    (e) =>
      (e.user_a === "juror-dr-lin" && e.user_b === "atkins-archive") ||
      (e.user_a === "atkins-archive" && e.user_b === "juror-dr-lin")
  );

  const handleCastBallot = async (targetArtworkId: string) => {
    setJuryStatus(null);
    const res = await submitBlindJuryBallot({
      artworkId: targetArtworkId,
      stars,
      blindNote,
    });
    if (res.ok) {
      setJuryStatus({
        ok: true,
        text: `Saved ${stars}★ double-blind ballot on ${targetArtworkId.toUpperCase()} via POST /rest/jury_ballots.`,
      });
      await onRefreshWorkspace();
    } else {
      setJuryStatus({
        ok: false,
        text: `HTTP ${res.status} Refused: ${res.message ?? "Blocked by PostgreSQL 17 RLS policy"}`,
      });
    }
  };

  const handleToggleAtkinsCoi = async () => {
    setBusyCoi(true);
    try {
      const res = await toggleCoiRelationshipEdge({
        userA: "juror-dr-lin",
        userB: "atkins-archive",
        relation: "gallery_rep",
        note: "Live demo edge: Dr. Lin served on Halstead Archival Trust advisory board",
        remove: hasExtraAtkinsConflict,
      });
      setLastMergeResult(res);
      await onRefreshWorkspace();
    } finally {
      setBusyCoi(false);
    }
  };

  const handleArtistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitBanner(null);
    const res = await submitNewArtistConsignment({
      title: newTitle.trim(),
      mediumClass: newMedium.trim(),
      maxLux: newMaxLux,
      widthMm: 480,
      heightMm: 580,
      legalName: newLegalName.trim(),
      lenderAddress: newAddress.trim(),
      reserveDollars: newReserveUsd,
    });
    if (res.ok && res.artworkId) {
      setSubmitBanner({
        ok: true,
        text: `Submitted ${res.artworkId.toUpperCase()} with sealed $${newReserveUsd.toLocaleString()} reserve! Switch to Blind Judge #2 to verify your name & price scrub to null.`,
      });
      await onRefreshWorkspace();
      onSelectArtworkId(res.artworkId);
    } else {
      setSubmitBanner({
        ok: false,
        text: res.message ?? "Submission failed.",
      });
    }
  };

  // Annual Legacy Stack Cost Calculation
  const submittableCost = includeSubmittable
    ? showsPerYear >= 6
      ? 5400
      : 3900
    : 0;
  const artlogicCost = 2160; // $180/mo gallery database + private viewing rooms
  const vectorworksCost = cadSeats * 1836; // $1,836/yr per Vectorworks Spotlight license
  const legacyAnnualTotal = submittableCost + artlogicCost + vectorworksCost;
  const salonPactAnnualCost = showsPerYear <= 3 ? 0 : 240; // Amplify Gen 3 Basic $0/mo or Pro $20/mo
  const netAnnualSavings = Math.max(0, legacyAnnualTotal - salonPactAnnualCost);

  const mountedIds = new Set(placements.map((p) => p.artwork_id));

  return (
    <div className="surface-card rounded-2xl overflow-hidden flex flex-col">
      {/* 4-Tab Navigation Header */}
      <div
        className="px-2.5 pt-2.5 border-b flex flex-wrap items-center gap-1"
        style={{
          backgroundColor: "var(--bg-surface-subtle)",
          borderColor: "var(--border-subtle)",
        }}
        role="tablist"
      >
        {(
          [
            {
              id: "wire",
              label: "Live /rest Wire",
              badge: `${wireLogs.length}`,
              icon: <Activity className="w-3.5 h-3.5" />,
            },
            {
              id: "jury",
              label: "Blind Jury & COI",
              badge: "PG17",
              icon: <GitMerge className="w-3.5 h-3.5" />,
            },
            {
              id: "vault",
              label: "600-Work Vault",
              badge: "HNSW",
              icon: <Layers className="w-3.5 h-3.5" />,
            },
            {
              id: "roi",
              label: `$${(netAnnualSavings / 1000).toFixed(1)}k/yr ROI & Sheet`,
              badge: "-97%",
              icon: <Calculator className="w-3.5 h-3.5" />,
            },
          ] as const
        ).map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelectTab(t.id)}
              className="px-3 py-2 rounded-t-xl text-xs font-semibold flex items-center gap-1.5 border-t border-x transition-all cursor-pointer"
              style={
                active
                  ? {
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-subtle)",
                      color: "var(--text-primary)",
                      marginBottom: "-1px",
                    }
                  : {
                      backgroundColor: "transparent",
                      borderColor: "transparent",
                      color: "var(--text-secondary)",
                    }
              }
            >
              {t.icon}
              <span>{t.label}</span>
              <span
                className="text-[10px] font-mono-tabular px-1.5 py-0.5 rounded-md"
                style={{
                  backgroundColor: active
                    ? "var(--accent-soft)"
                    : "var(--bg-elevated)",
                  color: active
                    ? "var(--accent-primary)"
                    : "var(--text-muted)",
                }}
              >
                {t.badge}
              </span>
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      <div className="p-4 sm:p-5 flex-1">
        {/* TAB 1: LIVE POSTGREST & RLS WIRE INSPECTOR */}
        {activeTab === "wire" && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold">
                  Live PostgREST <code>/rest</code> &amp; Row-Level Security
                  Wire Log
                </h3>
                <p
                  className="text-xs"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Inspect exact HTTP statuses (<code>200</code> vs{" "}
                  <code>409 WRITE_CONFLICT</code>), row counts (<code>14</code>{" "}
                  vs <code>12</code>), and <code>null</code> consignment
                  scrubbing.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void onRefreshWorkspace()}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 cursor-pointer"
                style={{
                  backgroundColor: "var(--bg-surface-subtle)",
                  borderColor: "var(--border-strong)",
                }}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Re-Query /rest</span>
              </button>
            </div>

            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {wireLogs.length === 0 ? (
                <div
                  className="p-4 rounded-xl border text-xs text-center"
                  style={{
                    backgroundColor: "var(--bg-surface-subtle)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-muted)",
                  }}
                >
                  Interact with the wall or switch roles to record PostgREST
                  calls.
                </div>
              ) : (
                wireLogs.map((entry, idx) => {
                  const isOpen =
                    expandedWireId === entry.id ||
                    (expandedWireId === null && idx === 0);
                  return (
                    <div
                      key={entry.id}
                      className="rounded-xl border overflow-hidden text-xs"
                      style={{
                        backgroundColor: entry.isConflict
                          ? "var(--hazard-bg)"
                          : "var(--bg-surface-subtle)",
                        borderColor: entry.isConflict
                          ? "var(--hazard-border)"
                          : "var(--border-subtle)",
                      }}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedWireId(isOpen ? "__none__" : entry.id)
                        }
                        className="w-full px-3 py-2 text-left flex flex-wrap items-center justify-between gap-2 cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {isOpen ? (
                            <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span
                            className="font-mono-tabular font-bold px-1.5 py-0.5 rounded text-[10px]"
                            style={{
                              backgroundColor: entry.isConflict
                                ? "#be123c"
                                : "var(--accent-primary)",
                              color: "#ffffff",
                            }}
                          >
                            {entry.method} {entry.status}
                          </span>
                          <span className="font-mono-tabular font-medium truncate max-w-[340px]">
                            {entry.endpoint}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 font-mono-tabular text-[11px] shrink-0">
                          {entry.rowCount !== null && (
                            <span
                              className="px-1.5 py-0.5 rounded border"
                              style={{
                                backgroundColor: "var(--bg-surface)",
                                borderColor: "var(--border-subtle)",
                              }}
                            >
                              {entry.rowCount} rows
                            </span>
                          )}
                          <span>{entry.pgRole}</span>
                          <span>•</span>
                          <span>{entry.durationMs}ms</span>
                        </div>
                      </button>

                      <div
                        className="px-3 pb-2 text-[11px]"
                        style={{
                          color: entry.isConflict
                            ? "var(--hazard-fg)"
                            : "var(--text-secondary)",
                        }}
                      >
                        {entry.highlightNote} •{" "}
                        <span className="font-mono-tabular opacity-80">
                          req: {entry.requestId}
                        </span>
                      </div>

                      {isOpen && (
                        <pre
                          className="p-3 border-t text-[11px] font-mono-tabular overflow-x-auto max-h-48"
                          style={{
                            backgroundColor: "var(--code-bg)",
                            borderColor: "var(--border-subtle)",
                            color: "var(--text-primary)",
                          }}
                        >
                          {entry.responsePreview}
                        </pre>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TAB 2: DOUBLE-BLIND JURY VOTING & 2-HOP COI GRAPH (PG17 MERGE) */}
        {activeTab === "jury" && (
          <div className="space-y-4">
            {/* Blind Ballot Box */}
            <div className="surface-subtle rounded-xl p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold">
                    Cast Double-Blind Contest Vote on{" "}
                    {selectedArtwork?.id.toUpperCase() ?? "ART-001"}
                  </h4>
                  <p
                    className="text-[11px]"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Writes to <code>public.jury_ballots</code>. Postgres RLS
                    forbids voting on 1-hop or 2-hop conflicted works.
                  </p>
                </div>

                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setStars(n)}
                      className="p-1 cursor-pointer"
                      aria-label={`Rate ${n} stars`}
                    >
                      <Star
                        className="w-4 h-4"
                        fill={n <= stars ? "#f59e0b" : "none"}
                        stroke={n <= stars ? "#f59e0b" : "currentColor"}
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
                  className="flex-1 px-3 py-1.5 rounded-lg border text-xs outline-none"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-strong)",
                  }}
                />
                <button
                  type="button"
                  onClick={() =>
                    void handleCastBallot(selectedArtwork?.id ?? "art-001")
                  }
                  className="px-3 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                  style={{
                    backgroundColor: "var(--accent-primary)",
                    color: "var(--accent-primary-fg)",
                  }}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Submit {stars}★ Ballot</span>
                </button>
              </div>

              {/* Adversarial Security Proof Button */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span
                  className="text-[11px]"
                  style={{ color: "var(--text-muted)" }}
                >
                  Recorded visible ballots: <strong>{ballots.length}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => void handleCastBallot("art-013")}
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-lg border flex items-center gap-1.5 cursor-pointer"
                  style={{
                    backgroundColor: "var(--hazard-bg)",
                    borderColor: "var(--hazard-border)",
                    color: "var(--hazard-fg)",
                  }}
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>
                    Test Forged Vote on Conflicted ART-013 (Expects 409)
                  </span>
                </button>
              </div>

              {juryStatus && (
                <div
                  className="p-2.5 rounded-lg border text-xs font-medium"
                  style={
                    juryStatus.ok
                      ? {
                          backgroundColor: "var(--safe-bg)",
                          borderColor: "var(--safe-border)",
                          color: "var(--safe-fg)",
                        }
                      : {
                          backgroundColor: "var(--hazard-bg)",
                          borderColor: "var(--hazard-border)",
                          color: "var(--hazard-fg)",
                        }
                  }
                >
                  {juryStatus.text}
                </div>
              )}
            </div>

            {/* PG17 MERGE ... RETURNING merge_action() 2-Hop Conflict Graph */}
            <div className="surface-subtle rounded-xl p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold flex items-center gap-1.5">
                    <GitMerge className="w-3.5 h-3.5" />
                    <span>
                      2-Hop Conflict-of-Interest Closure (PG17{" "}
                      <code>MERGE ... RETURNING merge_action()</code>)
                    </span>
                  </h4>
                  <p
                    className="text-[11px]"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Automatically hides artworks when a judge advised the artist
                    (1-hop) or shares a studio via a co-advisor (2-hop).
                  </p>
                </div>

                <button
                  type="button"
                  disabled={busyCoi}
                  onClick={() => void handleToggleAtkinsCoi()}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-strong)",
                  }}
                >
                  {busyCoi
                    ? "Running PG17 MERGE..."
                    : hasExtraAtkinsConflict
                      ? "Remove Atkins COI Edge (MERGE DELETE)"
                      : "+ Add Dr. Lin ↔ Atkins COI Edge (MERGE INSERT)"}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {coiClosure.map((c) => (
                  <div
                    key={`${c.juror_user_id}-${c.artist_user_id}`}
                    className="p-2.5 rounded-lg border text-xs"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <div className="font-mono-tabular font-bold text-[11px]">
                      {c.juror_user_id} → {c.artist_user_id}
                    </div>
                    <div
                      className="text-[11px] mt-0.5"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {c.hop_count === 1
                        ? "1-Hop Direct Thesis Advisor Recusal"
                        : `2-Hop Transitive Recusal via ${c.via_user_id}`}
                    </div>
                  </div>
                ))}
              </div>

              {lastMergeResult && (
                <div
                  className="p-2.5 rounded-lg border text-[11px] font-mono-tabular"
                  style={{
                    backgroundColor: "var(--code-bg)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  PG17 MERGE completed in {lastMergeResult.sql_exec_ms}ms •{" "}
                  events:{" "}
                  {JSON.stringify(lastMergeResult.pg17_merge_events)}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: 600-ARTWORK VAULT & CHROMATIC HARMONY SEARCH (pgvector) */}
        {activeTab === "vault" && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-1 min-w-[210px]">
                <div className="relative flex-1">
                  <Search
                    className="w-3.5 h-3.5 absolute left-3 top-2.5"
                    style={{ color: "var(--text-muted)" }}
                  />
                  <input
                    type="text"
                    value={vaultQuery}
                    onChange={(e) => setVaultQuery(e.target.value)}
                    placeholder="Search 600 works (cyanotype, woodblock, bronze, estuary...)"
                    className="w-full pl-8 pr-3 py-1.5 rounded-lg border text-xs outline-none"
                    style={{
                      backgroundColor: "var(--bg-surface-subtle)",
                      borderColor: "var(--border-strong)",
                    }}
                  />
                </div>
                <select
                  value={vaultMinLuxCap}
                  onChange={(e) => setVaultMinLuxCap(Number(e.target.value))}
                  aria-label="Minimum spotlight lux tolerance filter"
                  className="px-2.5 py-1.5 rounded-lg border text-xs"
                  style={{
                    backgroundColor: "var(--bg-surface-subtle)",
                    borderColor: "var(--border-strong)",
                  }}
                >
                  <option value={45}>All Works (≥45 Lux Cap)</option>
                  <option value={150}>Bright Wall Safe (≥150 Lux)</option>
                  <option value={200}>High-Beam Oil/Bronze (≥200 Lux)</option>
                </select>
              </div>

              <button
                type="button"
                onClick={() => void onTestDoubleLoanConflict()}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 cursor-pointer"
                style={{
                  backgroundColor: "var(--hazard-bg)",
                  borderColor: "var(--hazard-border)",
                  color: "var(--hazard-fg)",
                }}
                title="ART-015 is already mounted on East Alcove during overlapping dates — triggers PostgreSQL 17 zero_overlapping_show_loan 23P01 -> HTTP 409!"
              >
                <AlertOctagon className="w-3.5 h-3.5" />
                <span>Test Double-Loan Conflict (ART-015 → 409)</span>
              </button>
            </div>

            <div
              className="text-[11px]"
              style={{ color: "var(--text-secondary)" }}
            >
              Ranked by <code>halfvec(256)</code> HNSW color harmony to{" "}
              <strong>{selectedArtwork?.title ?? "ART-001"}</strong>{" "}
              {loadingVault ? "• Searching PG17..." : ""}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[325px] overflow-y-auto pr-1">
              {vaultHits.map((hit) => {
                const isMounted = mountedIds.has(hit.id);
                return (
                  <div
                    key={hit.id}
                    className="p-2.5 rounded-xl border flex items-center gap-2.5 text-xs"
                    style={{
                      backgroundColor: "var(--bg-surface-subtle)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={hit.plate_asset}
                      alt={hit.title}
                      className="w-11 h-14 object-cover rounded-md border shrink-0"
                      style={{ borderColor: "var(--border-strong)" }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-bold truncate">{hit.title}</div>
                      <div
                        className="text-[11px] truncate"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {hit.id.toUpperCase()} • Max {hit.max_lux} lx •{" "}
                        {hit.width_mm}×{hit.height_mm}mm
                      </div>
                      <div className="flex items-center justify-between mt-1">
                        <span
                          className="text-[10px] font-mono-tabular font-semibold px-1.5 py-0.5 rounded"
                          style={{
                            backgroundColor: "var(--accent-soft)",
                            color: "var(--accent-primary)",
                          }}
                        >
                          {hit.harmony_score}% Harmony
                        </span>
                        {isMounted ? (
                          <button
                            type="button"
                            onClick={() => onSelectArtworkId(hit.id)}
                            className="text-[11px] font-semibold cursor-pointer"
                            style={{ color: "var(--safe-fg)" }}
                          >
                            On Wall ✓
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              void onMountVaultArtwork({
                                id: hit.id,
                                width_mm: hit.width_mm,
                                height_mm: hit.height_mm,
                                title: hit.title,
                              })
                            }
                            className="px-2 py-0.5 rounded-md text-[11px] font-semibold cursor-pointer"
                            style={{
                              backgroundColor: "var(--accent-primary)",
                              color: "var(--accent-primary-fg)",
                            }}
                          >
                            + Hang on Wall
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 4: $5K-$14K/YR SAAS SAVINGS, ARTIST SUBMISSION & HANDYMAN DRILL SCHEDULE */}
        {activeTab === "roi" && (
          <div className="space-y-4">
            {/* SaaS Consolidation ROI Calculator */}
            <div className="surface-subtle rounded-xl p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold">
                    3-Software Consolidation Calculator (Why Galleries Switch)
                  </h4>
                  <p
                    className="text-[11px]"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Replaces Submittable (${submittableCost.toLocaleString()}
                    /yr) + Artlogic (${artlogicCost.toLocaleString()}/yr) +
                    Vectorworks CAD (${vectorworksCost.toLocaleString()}/yr).
                  </p>
                </div>
                <div
                  className="px-3 py-1 rounded-xl border text-right"
                  style={{
                    backgroundColor: "var(--safe-bg)",
                    borderColor: "var(--safe-border)",
                    color: "var(--safe-fg)",
                  }}
                >
                  <div className="text-[10px] uppercase font-bold">
                    Annual Net Savings
                  </div>
                  <div className="font-mono-tabular text-base font-bold">
                    ${netAnnualSavings.toLocaleString()}/yr
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <label className="block">
                  <span className="font-semibold">
                    Exhibitions / yr: {showsPerYear}
                  </span>
                  <input
                    type="range"
                    min={1}
                    max={12}
                    value={showsPerYear}
                    onChange={(e) => setShowsPerYear(Number(e.target.value))}
                    className="w-full mt-1"
                  />
                </label>

                <label className="block">
                  <span className="font-semibold">
                    CAD Lighting Seats: {cadSeats}
                  </span>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={cadSeats}
                    onChange={(e) => setCadSeats(Number(e.target.value))}
                    className="w-full mt-1"
                  />
                </label>

                <label className="flex items-center gap-2 pt-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeSubmittable}
                    onChange={(e) => setIncludeSubmittable(e.target.checked)}
                  />
                  <span className="font-semibold">
                    Include Open-Call Jury Portal
                  </span>
                </label>
              </div>
            </div>

            {/* Live Artist Sealed Consignment Submission Form */}
            <form
              onSubmit={handleArtistSubmit}
              className="surface-subtle rounded-xl p-3.5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-bold flex items-center gap-1.5">
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>
                    Submit New Open-Call Artwork + Sealed Reserve Price
                  </span>
                </h4>
                <span
                  className="text-[10px] font-mono-tabular"
                  style={{ color: "var(--text-muted)" }}
                >
                  {activePersona === "anon"
                    ? "Switch to Artist Maya or Sign In first"
                    : "Authenticated RLS Ready"}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Artwork Title"
                  className="px-2.5 py-1.5 rounded-lg border outline-none"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-strong)",
                  }}
                />
                <input
                  type="text"
                  required
                  value={newLegalName}
                  onChange={(e) => setNewLegalName(e.target.value)}
                  placeholder="Sealed Legal Name"
                  className="px-2.5 py-1.5 rounded-lg border outline-none"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-strong)",
                  }}
                />
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={100}
                    step={50}
                    required
                    value={newReserveUsd}
                    onChange={(e) => setNewReserveUsd(Number(e.target.value))}
                    placeholder="Reserve $"
                    className="w-24 px-2.5 py-1.5 rounded-lg border outline-none font-mono-tabular"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-strong)",
                    }}
                  />
                  <select
                    value={newMaxLux}
                    onChange={(e) => setNewMaxLux(Number(e.target.value))}
                    aria-label="Material max lux"
                    className="flex-1 px-2 py-1.5 rounded-lg border"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-strong)",
                    }}
                  >
                    <option value={50}>50 lx Paper</option>
                    <option value={150}>150 lx Tempera</option>
                    <option value={200}>200 lx Oil</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <input
                  type="text"
                  required
                  value={newMedium}
                  onChange={(e) => setNewMedium(e.target.value)}
                  placeholder="Medium (e.g., Cyanotype on Cotton Rag)"
                  className="px-2.5 py-1.5 rounded-lg border outline-none"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-strong)",
                  }}
                />
                <input
                  type="text"
                  required
                  value={newAddress}
                  onChange={(e) => setNewAddress(e.target.value)}
                  placeholder="Sealed Return / Collector Address"
                  className="px-2.5 py-1.5 rounded-lg border outline-none"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-strong)",
                  }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className="text-[11px]"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Inserts into <code>artworks</code> +{" "}
                  <code>artwork_sealed_consignment</code> (hidden from Blind
                  Judges).
                </span>
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                  style={{
                    backgroundColor: "var(--accent-primary)",
                    color: "var(--accent-primary-fg)",
                  }}
                >
                  Submit Sealed Artwork
                </button>
              </div>

              {submitBanner && (
                <div
                  className="p-2 rounded-lg border text-xs"
                  style={
                    submitBanner.ok
                      ? {
                          backgroundColor: "var(--safe-bg)",
                          borderColor: "var(--safe-border)",
                          color: "var(--safe-fg)",
                        }
                      : {
                          backgroundColor: "var(--hazard-bg)",
                          borderColor: "var(--hazard-border)",
                          color: "var(--hazard-fg)",
                        }
                  }
                >
                  {submitBanner.text}
                </div>
              )}
            </form>

            {/* Compact Handyman Drill & Spotlight Dimmer Preview */}
            <div className="surface-subtle rounded-xl p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold">
                    Handyman Nail-Drill &amp; Dimmer Schedule (
                    {placements.length} Frames, {spotlights.length} Spotlights)
                  </h4>
                  <p
                    className="text-[11px]"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Hook height accounts for standard 50mm (2.0&quot;) D-ring
                    wire drop below top frame edge.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onPrintBlueprint}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1.5 cursor-pointer"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-strong)",
                  }}
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print 1-Page Sheet</span>
                </button>
              </div>

              <div className="max-h-36 overflow-y-auto border rounded-lg text-[11px] font-mono-tabular">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr
                      className="border-b"
                      style={{
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-subtle)",
                      }}
                    >
                      <th className="py-1.5 px-2">ID</th>
                      <th className="py-1.5 px-2">Left Wall X</th>
                      <th className="py-1.5 px-2">Drill Hook Y</th>
                      <th className="py-1.5 px-2">Hardware</th>
                    </tr>
                  </thead>
                  <tbody>
                    {placements.slice(0, 8).map((p) => {
                      const art = artworksById.get(p.artwork_id);
                      const hookYMm = p.y1 - 50;
                      return (
                        <tr
                          key={`sched-${p.id}`}
                          onClick={() => onSelectArtworkId(p.artwork_id)}
                          className="border-b cursor-pointer hover:opacity-80"
                          style={{ borderColor: "var(--border-subtle)" }}
                          title={`Select ${p.artwork_id.toUpperCase()} on wall blueprint`}
                        >
                          <td className="py-1 px-2 font-bold">
                            {p.artwork_id.toUpperCase()}
                          </td>
                          <td className="py-1 px-2">
                            {mmToMetersStr(p.centerX)} (
                            {mmToInchesStr(p.centerX)})
                          </td>
                          <td className="py-1 px-2">
                            {mmToInchesStr(hookYMm)} ({hookYMm}mm)
                          </td>
                          <td className="py-1 px-2">
                            {art && art.weight_kg >= 10
                              ? "2× Heavy Stud Cleat"
                              : "1× Brass D-Ring Hook"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
