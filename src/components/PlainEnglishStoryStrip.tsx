"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  EyeOff,
  HelpCircle,
  Sparkles,
  Zap,
} from "lucide-react";

interface PlainEnglishStoryStripProps {
  step1Done: boolean;
  step2Done: boolean;
  step3Done: boolean;
  onTriggerStep1AutoFix: () => void;
  onTriggerStep2BlindJudge: () => void;
  onTriggerStep3CollisionDemo: () => void;
}

export function PlainEnglishStoryStrip({
  step1Done,
  step2Done,
  step3Done,
  onTriggerStep1AutoFix,
  onTriggerStep2BlindJudge,
  onTriggerStep3CollisionDemo,
}: PlainEnglishStoryStripProps) {
  const [expanded, setExpanded] = useState(true);

  return (
    <section
      className="no-print border-b transition-colors"
      style={{
        backgroundColor: "var(--bg-surface-subtle)",
        borderColor: "var(--border-subtle)",
      }}
    >
      <div className="max-w-[1640px] mx-auto px-3 sm:px-5 py-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs">
            <HelpCircle
              className="w-4 h-4 shrink-0"
              style={{ color: "var(--accent-primary)" }}
            />
            <span className="font-semibold">
              New to art exhibitions? Here&apos;s what SalonPact solves in plain
              English:
            </span>
            <span
              className="hidden lg:inline"
              style={{ color: "var(--text-secondary)" }}
            >
              Galleries pay <strong>$10,832/yr</strong> for 3 separate tools
              (contest voting, price inventory &amp; room CAD) — yet still
              bleach fragile paper under spotlights and hang art too high for
              wheelchairs.
            </span>
          </div>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="text-[11px] font-semibold flex items-center gap-1 px-2 py-0.5 rounded-md cursor-pointer"
            style={{ color: "var(--accent-primary)" }}
          >
            <span>{expanded ? "Hide 3-Click Tour" : "Show 3-Click Tour"}</span>
            {expanded ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {expanded && (
          <div className="mt-2 grid grid-cols-1 md:grid-cols-3 gap-2">
            {/* Interactive Proof 1 */}
            <button
              type="button"
              onClick={onTriggerStep1AutoFix}
              className="text-left p-2.5 rounded-xl border transition-all cursor-pointer hover:opacity-95 flex items-start gap-2.5"
              style={{
                backgroundColor: step1Done
                  ? "var(--safe-bg)"
                  : "var(--bg-surface)",
                borderColor: step1Done
                  ? "var(--safe-border)"
                  : "var(--border-subtle)",
              }}
            >
              <div
                className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                style={{
                  backgroundColor: step1Done
                    ? "var(--safe-fg)"
                    : "var(--accent-soft)",
                  color: step1Done ? "#ffffff" : "var(--accent-primary)",
                }}
              >
                {step1Done ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold flex items-center gap-1.5">
                  <span>1. Fix Spotlight Fade &amp; Wheelchair Height</span>
                </div>
                <p
                  className="text-[11px] leading-snug mt-0.5"
                  style={{ color: "var(--text-secondary)" }}
                >
                  <em>Atkins&apos; 1853 Cyanotype</em> is burning under{" "}
                  <strong>158.4 Lux</strong> (max safe: 50) &amp; hung{" "}
                  <strong>7&quot; too high</strong>. Click to run the{" "}
                  <code>&lt;9ms</code> PG17 solver!
                </p>
              </div>
            </button>

            {/* Interactive Proof 2 */}
            <button
              type="button"
              onClick={onTriggerStep2BlindJudge}
              className="text-left p-2.5 rounded-xl border transition-all cursor-pointer hover:opacity-95 flex items-start gap-2.5"
              style={{
                backgroundColor: step2Done
                  ? "var(--safe-bg)"
                  : "var(--bg-surface)",
                borderColor: step2Done
                  ? "var(--safe-border)"
                  : "var(--border-subtle)",
              }}
            >
              <div
                className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                style={{
                  backgroundColor: step2Done
                    ? "var(--safe-fg)"
                    : "var(--accent-soft)",
                  color: step2Done ? "#ffffff" : "var(--accent-primary)",
                }}
              >
                {step2Done ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5" />
                )}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold">
                  2. Prove Unbiased Blind Voting (PG17 RLS)
                </div>
                <p
                  className="text-[11px] leading-snug mt-0.5"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Click to switch to <strong>Blind Judge #2</strong>: watch{" "}
                  <strong>2 conflicted artworks vanish</strong> (14 → 12) &amp;
                  every artist name + $18.5k price scrub to <code>null</code>!
                </p>
              </div>
            </button>

            {/* Interactive Proof 3 */}
            <button
              type="button"
              onClick={onTriggerStep3CollisionDemo}
              className="text-left p-2.5 rounded-xl border transition-all cursor-pointer hover:opacity-95 flex items-start gap-2.5"
              style={{
                backgroundColor: step3Done
                  ? "var(--safe-bg)"
                  : "var(--bg-surface)",
                borderColor: step3Done
                  ? "var(--safe-border)"
                  : "var(--border-subtle)",
              }}
            >
              <div
                className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                style={{
                  backgroundColor: step3Done
                    ? "var(--safe-fg)"
                    : "var(--accent-soft)",
                  color: step3Done ? "#ffffff" : "var(--accent-primary)",
                }}
              >
                {step3Done ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <Zap className="w-3.5 h-3.5" />
                )}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold">
                  3. Trigger 6-Inch Collision Lock (HTTP 409)
                </div>
                <p
                  className="text-[11px] leading-snug mt-0.5"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Drag any frame within <strong>6&quot; (150mm)</strong> of a
                  neighbor (or click here to test live) — PG17{" "}
                  <code>btree_gist</code> rejects it with elastic spring-rebound!
                </p>
              </div>
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
