"use client";

import React from "react";
import {
  Database,
  Eye,
  EyeOff,
  Frame,
  KeyRound,
  Moon,
  Palette,
  Printer,
  ShieldCheck,
  Sun,
  UserCheck,
} from "lucide-react";
import { PERSONA_SPECS, PersonaId } from "@/lib/amplify-client";

interface TopCommandBarProps {
  theme: "light" | "dark";
  onToggleTheme: (next: "light" | "dark") => void;
  activePersona: PersonaId;
  customUser: { id: string; email: string; name: string } | null;
  isSwitchingPersona: boolean;
  onSelectPersona: (persona: Exclude<PersonaId, "custom">) => void;
  onOpenAuthModal: () => void;
  isLiveAws: boolean;
  isBackendConfigured: boolean;
  sandboxId: string;
  onPrintBlueprint: () => void;
}

const PERSONA_ORDER: Array<Exclude<PersonaId, "custom">> = [
  "curator",
  "juror",
  "artist",
  "anon",
];

export function TopCommandBar({
  theme,
  onToggleTheme,
  activePersona,
  customUser,
  isSwitchingPersona,
  onSelectPersona,
  onOpenAuthModal,
  isLiveAws,
  isBackendConfigured,
  sandboxId,
  onPrintBlueprint,
}: TopCommandBarProps) {
  const personaIcon = (id: Exclude<PersonaId, "custom">) => {
    switch (id) {
      case "curator":
        return <ShieldCheck className="w-3.5 h-3.5 shrink-0" />;
      case "juror":
        return <EyeOff className="w-3.5 h-3.5 shrink-0" />;
      case "artist":
        return <Palette className="w-3.5 h-3.5 shrink-0" />;
      case "anon":
        return <Eye className="w-3.5 h-3.5 shrink-0" />;
    }
  };

  return (
    <header
      className="no-print sticky top-0 z-40 border-b transition-colors"
      style={{
        backgroundColor: "var(--bg-surface)",
        borderColor: "var(--border-subtle)",
      }}
    >
      <div className="max-w-[1640px] mx-auto px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        {/* Brand + Instant Plain-English Value Proposition */}
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border"
            style={{
              backgroundColor: "var(--accent-soft)",
              borderColor: "var(--border-strong)",
              color: "var(--accent-primary)",
            }}
          >
            <Frame className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-editorial text-xl sm:text-2xl font-bold tracking-tight leading-none">
                SalonPact
              </span>
              <span
                className="text-[11px] font-semibold px-2 py-0.5 rounded-full border"
                style={{
                  backgroundColor: "var(--accent-brass-soft)",
                  borderColor: "var(--warn-border)",
                  color: "var(--warn-fg)",
                }}
              >
                Replaces $5k–$14k/yr • 3-in-1 Gallery OS
              </span>
            </div>
            <p
              className="text-xs truncate max-w-[440px]"
              style={{ color: "var(--text-secondary)" }}
            >
              Unbiased Contest Voting + Real-Room Wall, Spotlight Fade &amp;
              Wheelchair Sightline Blueprint
            </p>
          </div>
        </div>

        {/* Center: 1-Click 4-Role Postgres RLS Persona Switcher */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span
            className="hidden 2xl:inline text-[11px] font-medium uppercase tracking-wider mr-1"
            style={{ color: "var(--text-muted)" }}
          >
            Live DB Role:
          </span>
          <div
            className="inline-flex flex-wrap items-center p-1 rounded-xl border gap-1"
            style={{
              backgroundColor: "var(--bg-surface-subtle)",
              borderColor: "var(--border-subtle)",
            }}
            role="group"
            aria-label="Database Role Persona Switcher"
          >
            {PERSONA_ORDER.map((pid) => {
              const spec = PERSONA_SPECS[pid];
              const isActive = activePersona === pid;
              return (
                <button
                  key={pid}
                  type="button"
                  disabled={isSwitchingPersona}
                  onClick={() => onSelectPersona(pid)}
                  title={spec.plainSummary}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-60"
                  style={
                    isActive
                      ? {
                          backgroundColor: "var(--accent-primary)",
                          color: "var(--accent-primary-fg)",
                          boxShadow: "0 1px 4px rgba(0,0,0,0.18)",
                        }
                      : {
                          color: "var(--text-secondary)",
                        }
                  }
                >
                  {personaIcon(pid)}
                  <span>{spec.shortLabel}</span>
                </button>
              );
            })}

            {/* Custom Managed Better Auth Account Button */}
            <button
              type="button"
              onClick={onOpenAuthModal}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition-all cursor-pointer"
              style={
                activePersona === "custom"
                  ? {
                      backgroundColor: "var(--safe-bg)",
                      borderColor: "var(--safe-border)",
                      color: "var(--safe-fg)",
                    }
                  : {
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-subtle)",
                      color: "var(--text-primary)",
                    }
              }
              title="Sign in or sign up with your own email via AWS Amplify Gen 3 Managed Better Auth"
            >
              {activePersona === "custom" && customUser ? (
                <>
                  <UserCheck className="w-3.5 h-3.5" />
                  <span className="max-w-[110px] truncate">
                    {customUser.name}
                  </span>
                </>
              ) : (
                <>
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Sign In</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right: Dual Light/Dark Mode Pill + PG17 Status + Print Handyman Sheet */}
        <div className="flex items-center gap-2">
          {/* Prominent 2-Segment Daylight Limestone / Night Vault Switcher */}
          <div
            className="inline-flex items-center p-0.5 rounded-lg border"
            style={{
              backgroundColor: "var(--bg-surface-subtle)",
              borderColor: "var(--border-subtle)",
            }}
            role="group"
            aria-label="Gallery Lighting Theme"
          >
            <button
              type="button"
              onClick={() => onToggleTheme("light")}
              className="px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
              style={
                theme === "light"
                  ? {
                      backgroundColor: "var(--bg-surface)",
                      color: "var(--text-primary)",
                      boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                    }
                  : { color: "var(--text-muted)" }
              }
            >
              <Sun className="w-3.5 h-3.5 text-amber-500" />
              <span className="hidden sm:inline">Daylight</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleTheme("dark")}
              className="px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
              style={
                theme === "dark"
                  ? {
                      backgroundColor: "var(--bg-elevated)",
                      color: "var(--text-primary)",
                      boxShadow: "0 1px 3px rgba(0,0,0,0.35)",
                    }
                  : { color: "var(--text-muted)" }
              }
            >
              <Moon className="w-3.5 h-3.5 text-sky-400" />
              <span className="hidden sm:inline">Night Vault</span>
            </button>
          </div>

          {/* Engine Status Pill */}
          <div
            className="hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-mono-tabular"
            style={{
              backgroundColor: isLiveAws
                ? "var(--safe-bg)"
                : "var(--bg-surface-subtle)",
              borderColor: isLiveAws
                ? "var(--safe-border)"
                : "var(--border-subtle)",
              color: isLiveAws ? "var(--safe-fg)" : "var(--text-secondary)",
            }}
            title={`Isolated Ephemeral Sandbox: ${sandboxId}`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>
              {isLiveAws
                ? "AWS PG17 Live (/rest)"
                : isBackendConfigured
                  ? "Waking AWS PG17..."
                  : "PG17 Parity Snapshot"}
            </span>
          </div>

          {/* 1-Click Print Handyman Install Blueprint */}
          <button
            type="button"
            onClick={onPrintBlueprint}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition-all cursor-pointer hover:opacity-90"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-strong)",
              color: "var(--text-primary)",
            }}
            title="Print 1-page nail-drill height & spotlight dimmer schedule for maintenance crew"
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Print Drill Sheet</span>
          </button>
        </div>
      </div>
    </header>
  );
}
