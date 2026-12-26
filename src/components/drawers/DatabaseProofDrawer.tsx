"use client";

import React, { useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Database,
  RefreshCw,
  ShieldAlert,
  X,
  Zap,
} from "lucide-react";
import { PersonaId, WireLogEntry } from "@/lib/amplify-client";

interface DatabaseProofDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  isLiveAws: boolean;
  isBackendConfigured: boolean;
  sandboxId: string;
  activePersona: PersonaId;
  wireLogs: WireLogEntry[];
  onRefreshWorkspace: () => Promise<void>;
  onTestHaloCollision: () => Promise<void>;
  onTestLoanConflict: () => Promise<void>;
  onTestForgedCoiVote: () => Promise<void>;
}

export function DatabaseProofDrawer({
  isOpen,
  onClose,
  isLiveAws,
  isBackendConfigured,
  sandboxId,
  activePersona,
  wireLogs,
  onRefreshWorkspace,
  onTestHaloCollision,
  onTestLoanConflict,
  onTestForgedCoiVote,
}: DatabaseProofDrawerProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (!isOpen) return null;

  return (
    <div className="no-print fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs">
      <div className="flex-1" onClick={onClose} />
      <aside className="surface-card w-full sm:w-[480px] h-full overflow-y-auto p-5 space-y-4 animate-velvet-enter">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Database
                className="w-4 h-4"
                style={{ color: "var(--accent-primary)" }}
              />
              <span className="type-section-eyebrow">
                Under the Hood · Live AWS Amplify Gen 3 Ledger
              </span>
            </div>
            <h2 className="type-exhibition-title text-2xl mt-0.5">
              PostgREST <code>/rest</code> &amp; PG17 RLS Wire
            </h2>
            <div
              className="type-caliper-mono text-[11px] mt-1"
              style={{ color: "var(--text-secondary)" }}
            >
              {isLiveAws
                ? "Connected: AWS Managed PostgreSQL 17"
                : isBackendConfigured
                  ? "Waking AWS PG17 Compute..."
                  : "Local PG17 Parity Engine"}{" "}
              · {sandboxId} · lens: {activePersona}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close database ledger drawer"
            className="p-1.5 rounded-full border cursor-pointer"
            style={{
              backgroundColor: "var(--bg-surface-subtle)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 1-Click Constraint & RLS Verification Bar for Judges */}
        <div className="surface-subtle rounded-2xl p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="type-section-eyebrow">
              1-Click PG17 Kernel Guard Proofs
            </span>
            <button
              type="button"
              onClick={() => void onRefreshWorkspace()}
              className="text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
              style={{ color: "var(--accent-primary)" }}
            >
              <RefreshCw className="w-3 h-3" />
              <span>Re-Query /rest</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1.5 text-[11px]">
            <button
              type="button"
              onClick={() => void onTestHaloCollision()}
              className="p-2 rounded-xl border font-semibold flex flex-col items-start gap-1 cursor-pointer text-left"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <Zap
                className="w-3.5 h-3.5"
                style={{ color: "var(--hazard-fg)" }}
              />
              <span>6″ Halo 409</span>
            </button>

            <button
              type="button"
              onClick={() => void onTestLoanConflict()}
              className="p-2 rounded-xl border font-semibold flex flex-col items-start gap-1 cursor-pointer text-left"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <ShieldAlert
                className="w-3.5 h-3.5"
                style={{ color: "var(--hazard-fg)" }}
              />
              <span>Loan Dates 409</span>
            </button>

            <button
              type="button"
              onClick={() => void onTestForgedCoiVote()}
              className="p-2 rounded-xl border font-semibold flex flex-col items-start gap-1 cursor-pointer text-left"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <ShieldAlert
                className="w-3.5 h-3.5"
                style={{ color: "var(--warn-fg)" }}
              />
              <span>COI Ballot 409</span>
            </button>
          </div>
        </div>

        {/* Live Wire Packet Stream */}
        <div className="space-y-2">
          {wireLogs.map((entry, idx) => {
            const open =
              expandedId === entry.id || (expandedId === null && idx === 0);
            return (
              <div
                key={entry.id}
                className="rounded-2xl border overflow-hidden text-xs"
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
                  onClick={() => setExpandedId(open ? "__closed__" : entry.id)}
                  className="w-full px-3 py-2.5 text-left flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {open ? (
                      <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span
                      className="type-caliper-mono font-bold px-1.5 py-0.5 rounded text-[10px] shrink-0"
                      style={{
                        backgroundColor: entry.isConflict
                          ? "var(--hazard-fg)"
                          : "var(--accent-primary)",
                        color: "#ffffff",
                      }}
                    >
                      {entry.method} {entry.status}
                    </span>
                    <span className="type-caliper-mono truncate text-[11px]">
                      {entry.endpoint}
                    </span>
                  </div>

                  <span className="type-caliper-mono text-[10px] shrink-0">
                    {entry.rowCount !== null ? `${entry.rowCount}r · ` : ""}
                    {entry.durationMs}ms
                  </span>
                </button>

                <div
                  className="px-3 pb-2 text-[11px]"
                  style={{
                    color: entry.isConflict
                      ? "var(--hazard-fg)"
                      : "var(--text-secondary)",
                  }}
                >
                  {entry.highlightNote} ·{" "}
                  <span className="type-caliper-mono opacity-80">
                    {entry.pgRole} · {entry.requestId}
                  </span>
                </div>

                {open && (
                  <pre
                    className="p-3 border-t text-[11px] type-caliper-mono overflow-x-auto max-h-56"
                    style={{
                      backgroundColor: "var(--code-bg)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    {entry.responsePreview}
                  </pre>
                )}
              </div>
            );
          })}
        </div>
      </aside>
    </div>
  );
}
