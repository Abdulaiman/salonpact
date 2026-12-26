"use client";

import React, { useEffect, useState } from "react";
import { Check, Plus, Search, ShieldAlert, Sparkles } from "lucide-react";
import { ArtworkRecord, mmToInchesStr, ParsedPlacement } from "@/lib/photometry";
import { VaultHarmonyHit } from "@/lib/canonical-snapshot";
import { searchVaultHarmony } from "@/lib/amplify-client";
import { formatCatalogueNo } from "@/lib/curatorial-formatting";

interface ArtVaultSpaceProps {
  artworks: ArtworkRecord[];
  placements: ParsedPlacement[];
  selectedArtworkId: string;
  onSelectAnchorId: (id: string) => void;
  onHangArtworkAndVisitRoom: (art: {
    id: string;
    width_mm: number;
    height_mm: number;
    title: string;
  }) => Promise<void>;
  onJumpToRoomArtwork: (artworkId: string) => void;
  onOpenSubmissionDrawer: () => void;
  onTestLoanOverlapGuard: () => Promise<void>;
}

const MATERIAL_FILTERS = [
  { label: "All 600 Works", minLux: 45 },
  { label: "Tempera & Panel (≥150 lx)", minLux: 150 },
  { label: "Oil & Bronze (≥200 lx)", minLux: 200 },
];

export function ArtVaultSpace({
  artworks,
  placements,
  selectedArtworkId,
  onSelectAnchorId,
  onHangArtworkAndVisitRoom,
  onJumpToRoomArtwork,
  onOpenSubmissionDrawer,
  onTestLoanOverlapGuard,
}: ArtVaultSpaceProps) {
  const [query, setQuery] = useState("");
  const [minLuxCap, setMinLuxCap] = useState<number>(45);
  const [hits, setHits] = useState<VaultHarmonyHit[]>([]);
  const [loading, setLoading] = useState(false);

  const mountedIds = new Set(placements.map((p) => p.artwork_id));
  const anchorArt =
    artworks.find((a) => a.id === selectedArtworkId) ?? artworks[0] ?? null;
  const anchorId = anchorArt?.id ?? "art-001";

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await searchVaultHarmony({
          anchorArtworkId: anchorId,
          maxWidthMm: 1200,
          spotLux: minLuxCap,
          query,
        });
        if (!cancelled) setHits(res);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 100);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [anchorId, minLuxCap, query]);

  return (
    <div className="max-w-[1440px] w-full mx-auto px-3.5 sm:px-6 pt-4 pb-24 space-y-5 animate-velvet-enter">
      {/* Editorial Collection Header & Chromatic Harmony Bar */}
      <div className="surface-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="type-section-eyebrow">
              600-Work Study Collection &amp; Open-Call Intake
            </div>
            <h2 className="type-exhibition-title text-2xl sm:text-3xl mt-0.5">
              Chromatic &amp; Conservation Vault
            </h2>
            {anchorArt && (
              <div className="flex items-center gap-2 mt-1.5 flex-wrap text-xs">
                <span style={{ color: "var(--text-secondary)" }}>
                  Color harmony anchored to:
                </span>
                <select
                  value={anchorId}
                  onChange={(e) => onSelectAnchorId(e.target.value)}
                  aria-label="Color harmony anchor artwork"
                  className="px-2.5 py-1 rounded-full border font-semibold text-xs cursor-pointer"
                  style={{
                    backgroundColor: "var(--bg-surface-subtle)",
                    borderColor: "var(--border-strong)",
                  }}
                >
                  {artworks.slice(0, 15).map((a) => (
                    <option key={a.id} value={a.id}>
                      {formatCatalogueNo(a.id)} · {a.title}
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-1">
                  {anchorArt.palette_hex.map((hex, i) => (
                    <span
                      key={`${hex}-${i}`}
                      className="w-3.5 h-3.5 rounded-full border"
                      style={{
                        backgroundColor: hex,
                        borderColor: "var(--border-strong)",
                      }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => void onTestLoanOverlapGuard()}
              className="px-3 py-2 rounded-full text-xs font-semibold border flex items-center gap-1.5 cursor-pointer"
              style={{
                backgroundColor: "var(--bg-surface-subtle)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-secondary)",
              }}
              title="No. 15 is already promised to the East Alcove during overlapping dates — test how SalonPact prevents double-booking"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Test Loan Overlap (No. 15)</span>
            </button>

            <button
              type="button"
              onClick={onOpenSubmissionDrawer}
              className="px-4 py-2 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              style={{
                backgroundColor: "var(--accent-primary)",
                color: "var(--accent-primary-fg)",
              }}
            >
              <Plus className="w-4 h-4" />
              <span>Submit Artwork to Open Call</span>
            </button>
          </div>
        </div>

        {/* Search Input + Tactile Material Care Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="relative flex-1 min-w-[240px]">
            <Search
              className="w-4 h-4 absolute left-3.5 top-2.5"
              style={{ color: "var(--text-muted)" }}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by motif, medium, or period (cyanotype, woodblock, estuary, bronze...)"
              className="w-full pl-10 pr-4 py-2 rounded-full border text-xs outline-none"
              style={{
                backgroundColor: "var(--bg-surface-subtle)",
                borderColor: "var(--border-subtle)",
              }}
            />
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {MATERIAL_FILTERS.map((f) => {
              const active = minLuxCap === f.minLux;
              return (
                <button
                  key={f.label}
                  type="button"
                  onClick={() => setMinLuxCap(f.minLux)}
                  className="px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors"
                  style={
                    active
                      ? {
                          backgroundColor: "var(--accent-soft)",
                          borderColor: "var(--accent-primary)",
                          color: "var(--accent-primary)",
                        }
                      : {
                          backgroundColor: "var(--bg-surface)",
                          borderColor: "var(--border-subtle)",
                          color: "var(--text-secondary)",
                        }
                  }
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Editorial Fine-Art Gallery Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {hits.map((hit) => {
          const isMounted = mountedIds.has(hit.id);
          const ringCircumference = 2 * Math.PI * 15;
          const dashOffset =
            ringCircumference * (1 - Math.min(100, hit.harmony_score) / 100);

          return (
            <div
              key={hit.id}
              className="surface-card rounded-2xl p-4 flex flex-col justify-between gap-3 transition-transform hover:-translate-y-0.5"
            >
              {/* Framed Art Plate & Radial Harmony Gauge */}
              <div className="space-y-3">
                <div
                  className="relative rounded-xl p-4 flex items-center justify-center border"
                  style={{
                    backgroundColor: "var(--bg-surface-subtle)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <div
                    className="p-2 rounded shadow-md"
                    style={{ backgroundColor: "#faf7f0" }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={hit.plate_asset}
                      alt={hit.title}
                      className="w-28 h-36 object-cover block"
                    />
                  </div>

                  {/* Radial Color-Harmony Score Badge */}
                  <div
                    className="absolute top-2.5 right-2.5 px-2 py-1 rounded-full border flex items-center gap-1.5 text-[11px] font-semibold"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-subtle)",
                    }}
                    title="Chromatic & tonal harmony with anchor artwork"
                  >
                    <svg width="18" height="18" viewBox="0 0 36 36">
                      <circle
                        cx="18"
                        cy="18"
                        r="15"
                        fill="none"
                        stroke="var(--border-subtle)"
                        strokeWidth="4"
                      />
                      <circle
                        cx="18"
                        cy="18"
                        r="15"
                        fill="none"
                        stroke="var(--accent-brass)"
                        strokeWidth="4"
                        strokeDasharray={ringCircumference}
                        strokeDashoffset={dashOffset}
                        transform="rotate(-90 18 18)"
                      />
                    </svg>
                    <span className="type-caliper-mono">
                      {Math.round(hit.harmony_score)}%
                    </span>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="font-editorial italic text-sm font-semibold"
                      style={{ color: "var(--accent-brass)" }}
                    >
                      {formatCatalogueNo(hit.id)}
                    </span>
                    <div className="flex items-center gap-1">
                      {hit.palette_hex.map((hex, i) => (
                        <span
                          key={`${hex}-${i}`}
                          className="w-3 h-3 rounded-full border"
                          style={{
                            backgroundColor: hex,
                            borderColor: "var(--border-strong)",
                          }}
                        />
                      ))}
                    </div>
                  </div>
                  <h3 className="font-editorial text-lg font-semibold leading-snug mt-0.5 line-clamp-1">
                    {hit.title}
                  </h3>
                  <p
                    className="text-xs line-clamp-1 mt-0.5"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {hit.medium_class}
                  </p>
                </div>
              </div>

              {/* Footer Specs & 1-Click Hang Action */}
              <div
                className="pt-2.5 border-t flex items-center justify-between gap-2 text-xs"
                style={{ borderColor: "var(--border-subtle)" }}
              >
                <span
                  className="type-caliper-mono text-[11px]"
                  style={{ color: "var(--text-muted)" }}
                >
                  {mmToInchesStr(hit.width_mm)}×{mmToInchesStr(hit.height_mm)} ·{" "}
                  ≤{hit.max_lux} lx
                </span>

                {isMounted ? (
                  <button
                    type="button"
                    onClick={() => onJumpToRoomArtwork(hit.id)}
                    className="px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    style={{
                      backgroundColor: "var(--safe-bg)",
                      color: "var(--safe-fg)",
                    }}
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>On Wall</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      void onHangArtworkAndVisitRoom({
                        id: hit.id,
                        width_mm: hit.width_mm,
                        height_mm: hit.height_mm,
                        title: hit.title,
                      })
                    }
                    className="px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    style={{
                      backgroundColor: "var(--accent-primary)",
                      color: "var(--accent-primary-fg)",
                    }}
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Hang in Room</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {loading && (
        <div
          className="text-center text-xs py-4"
          style={{ color: "var(--text-muted)" }}
        >
          Consulting archival collection...
        </div>
      )}
    </div>
  );
}
