"use client";

import React, { useState } from "react";
import { ArrowRight, Eye, RotateCcw, Sparkles, X } from "lucide-react";
import { PersonaId } from "@/lib/amplify-client";

interface CuratorialCompanionPillProps {
  activePersona: PersonaId;
  luxIssueCount: number;
  heightIssueCount: number;
  isBusySolver: boolean;
  whisperNotice: string | null;
  onClearWhisper: () => void;
  onHarmonizeRoom: () => void;
  onEnterBlindSalon: () => void;
  onOpenVisitorPov: () => void;
  onResetHang: () => void;
  onOpenProofDrawer: () => void;
}

export function CuratorialCompanionPill({
  activePersona,
  luxIssueCount,
  heightIssueCount,
  isBusySolver,
  whisperNotice,
  onClearWhisper,
  onHarmonizeRoom,
  onEnterBlindSalon,
  onOpenVisitorPov,
  onResetHang,
  onOpenProofDrawer,
}: CuratorialCompanionPillProps) {
  const [minimized, setMinimized] = useState(false);

  if (minimized && !whisperNotice) {
    return (
      <button
        type="button"
        onClick={() => setMinimized(false)}
        className="surface-floating-dock px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-2 cursor-pointer transition-transform hover:scale-102"
        style={{ color: "var(--text-primary)" }}
      >
        <span
          className="w-2 h-2 rounded-full"
          style={{
            backgroundColor:
              luxIssueCount + heightIssueCount > 0
                ? "var(--hazard-fg)"
                : "var(--safe-fg)",
          }}
        />
        <span>Curatorial Companion</span>
      </button>
    );
  }

  const hasRoomIssues = luxIssueCount > 0 || heightIssueCount > 0;

  let orbColor = "var(--safe-fg)";
  if (whisperNotice) {
    orbColor = "var(--accent-brass)";
  } else if (hasRoomIssues) {
    orbColor = "var(--hazard-fg)";
  } else if (activePersona === "juror") {
    orbColor = "var(--accent-brass)";
  }

  return (
    <div className="surface-floating-dock max-w-[820px] w-full mx-auto px-4 py-2.5 rounded-2xl flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 animate-velvet-enter">
      {/* Left: Living Mineral Orb + Conversational Studio Observation */}
      <div className="flex items-center gap-3 min-w-0">
        <span
          className="w-2.5 h-2.5 rounded-full shrink-0 transition-colors"
          style={{
            backgroundColor: orbColor,
            boxShadow: `0 0 0 4px color-mix(in srgb, ${orbColor} 20%, transparent)`,
          }}
        />

        <p
          className="text-xs sm:text-[13px] leading-snug"
          style={{ color: "var(--text-primary)" }}
        >
          {whisperNotice ? (
            <span>{whisperNotice}</span>
          ) : activePersona === "juror" ? (
            <span>
              Welcome, <strong>Dr. Lin</strong>. Signatures and reserves are
              sealed, and{" "}
              <span className="font-editorial italic text-[15px]">
                2 studio-connected works
              </span>{" "}
              have quietly stepped off the wall for fair judging.
            </span>
          ) : hasRoomIssues ? (
            <span>
              <span className="font-editorial italic text-[15px] font-semibold">
                Dictyota Dichotoma
              </span>{" "}
              {luxIssueCount > 1
                ? `and ${luxIssueCount - 1} delicate paper works are`
                : "is"}{" "}
              catching bright spotlight glare, with{" "}
              {heightIssueCount > 0
                ? `${heightIssueCount} hung above a comfortable seated gaze.`
                : "overhead reflection."}
            </span>
          ) : (
            <span>
              The North Limestone Wall is in quiet harmony — every piece shares
              the <strong>49.2″ horizon</strong> under gentle conservation light.
            </span>
          )}
        </p>
      </div>

      {/* Right: Context-Aware Warm Action Pills */}
      <div className="flex items-center gap-1.5 shrink-0 ml-auto">
        {whisperNotice ? (
          <>
            <button
              type="button"
              onClick={onOpenProofDrawer}
              className="px-2.5 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-secondary)",
              }}
            >
              Peek at Ledger ↗
            </button>
            <button
              type="button"
              onClick={onClearWhisper}
              aria-label="Dismiss companion note"
              className="p-1.5 rounded-lg cursor-pointer hover:opacity-75"
              style={{ color: "var(--text-muted)" }}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </>
        ) : hasRoomIssues ? (
          <>
            <button
              type="button"
              onClick={onOpenVisitorPov}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-primary)",
              }}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>See From 43″ Eyes</span>
            </button>
            <button
              type="button"
              disabled={isBusySolver}
              onClick={onHarmonizeRoom}
              className="px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-transform active:scale-98 disabled:opacity-60 whitespace-nowrap"
              style={{
                backgroundColor: "var(--accent-primary)",
                color: "var(--accent-primary-fg)",
              }}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {isBusySolver ? "Harmonizing..." : "Harmonize Room & Lighting"}
              </span>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onEnterBlindSalon}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: "var(--accent-primary)",
                color: "var(--accent-primary-fg)",
              }}
            >
              <span>Enter Blind Salon</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onResetHang}
              className="px-2.5 py-1.5 rounded-xl text-xs font-medium border flex items-center gap-1 cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-secondary)",
              }}
              title="Restore initial opening hang"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Restore</span>
            </button>
          </>
        )}

        {!whisperNotice && (
          <button
            type="button"
            onClick={() => setMinimized(true)}
            aria-label="Minimize companion bar"
            className="p-1 rounded-lg cursor-pointer hover:opacity-75"
            style={{ color: "var(--text-muted)" }}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
