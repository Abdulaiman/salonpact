"use client";

import React, { useState } from "react";
import {
  ChevronDown,
  Database,
  Eye,
  EyeOff,
  Frame,
  KeyRound,
  Moon,
  Palette,
  ShieldCheck,
  Sun,
  UserCheck,
} from "lucide-react";
import { PersonaId } from "@/lib/amplify-client";

interface StudioHeaderProps {
  theme: "light" | "dark";
  onToggleTheme: (next: "light" | "dark") => void;
  activePersona: PersonaId;
  customUser: { id: string; email: string; name: string } | null;
  isSwitchingPersona: boolean;
  onSelectPersona: (persona: Exclude<PersonaId, "custom">) => void;
  onOpenAuthModal: () => void;
  isLiveAws: boolean;
  wireCount: number;
  hasRecentConflict: boolean;
  onOpenProofDrawer: () => void;
  onGoToStory?: () => void;
}

const STUDIO_LENSES: Array<{
  id: Exclude<PersonaId, "custom">;
  name: string;
  role: string;
  hint: string;
}> = [
  {
    id: "curator",
    name: "Elena",
    role: "Curator",
    hint: "Full studio view: all 14 works & private collector reserves open",
  },
  {
    id: "juror",
    name: "Dr. Lin",
    role: "Guest Juror",
    hint: "Anonymous easel: signatures & prices sealed; 2 studio-tie works step aside",
  },
  {
    id: "artist",
    name: "Maya",
    role: "Artist",
    hint: "Artist lens: your own studio consignment open; fellow artists remain private",
  },
  {
    id: "anon",
    name: "Visitor",
    role: "Walk-In",
    hint: "Public gallery walk-in: artwork stories open; private ledgers hidden",
  },
];

export function StudioHeader({
  theme,
  onToggleTheme,
  activePersona,
  customUser,
  isSwitchingPersona,
  onSelectPersona,
  onOpenAuthModal,
  isLiveAws,
  wireCount,
  hasRecentConflict,
  onOpenProofDrawer,
  onGoToStory,
}: StudioHeaderProps) {
  const [mobileLensOpen, setMobileLensOpen] = useState(false);

  const lensIcon = (id: Exclude<PersonaId, "custom">) => {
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

  const currentLens =
    activePersona === "custom" && customUser
      ? { name: customUser.name, role: "Account" }
      : STUDIO_LENSES.find((l) => l.id === activePersona) ?? STUDIO_LENSES[0];

  return (
    <header
      className="no-print sticky top-0 z-40 h-14 border-b backdrop-blur-md transition-colors"
      style={{
        backgroundColor: "var(--bg-glass-dock)",
        borderColor: "var(--border-subtle)",
      }}
    >
      <div className="max-w-[1640px] h-full mx-auto px-3.5 sm:px-6 flex items-center justify-between gap-3 flex-nowrap">
        {/* Left: Editorial Wordmark & Quiet Room Context */}
        <button
          type="button"
          onClick={onGoToStory}
          title="Return to The Story & Savings Overview (0)"
          className="flex items-center gap-2.5 min-w-0 shrink-0 text-left cursor-pointer hover:opacity-85 transition-opacity"
        >
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center border shrink-0"
            style={{
              backgroundColor: "var(--accent-soft)",
              borderColor: "var(--border-brass)",
              color: "var(--accent-primary)",
            }}
          >
            <Frame className="w-4 h-4" />
          </div>
          <div className="flex items-baseline gap-2.5 min-w-0">
            <span className="font-editorial text-2xl font-semibold tracking-tight leading-none">
              SalonPact
            </span>
            <span
              className="hidden xl:inline font-editorial italic text-sm truncate"
              style={{ color: "var(--text-muted)" }}
            >
              Spring ’27 Salon · North Limestone Gallery
            </span>
          </div>
        </button>

        {/* Center: Desktop Unified Studio Perspective Capsule (>=1120px) */}
        <div className="hidden lg:flex items-center gap-2">
          <span
            className="hidden 2xl:inline text-[11px] font-medium tracking-wide"
            style={{ color: "var(--text-muted)" }}
          >
            Viewing as
          </span>
          <div
            className="inline-flex items-center p-1 rounded-full border gap-0.5"
            style={{
              backgroundColor: "var(--bg-surface-subtle)",
              borderColor: "var(--border-subtle)",
            }}
            role="group"
            aria-label="Studio Perspective Switcher"
          >
            {STUDIO_LENSES.map((lens) => {
              const active = activePersona === lens.id;
              return (
                <button
                  key={lens.id}
                  type="button"
                  disabled={isSwitchingPersona}
                  onClick={() => onSelectPersona(lens.id)}
                  title={lens.hint}
                  className="px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap"
                  style={
                    active
                      ? {
                          backgroundColor: "var(--bg-surface)",
                          color: "var(--text-primary)",
                          boxShadow: "0 1px 4px rgba(0,0,0,0.12)",
                        }
                      : {
                          color: "var(--text-secondary)",
                        }
                  }
                >
                  <span
                    style={{
                      color: active
                        ? "var(--accent-primary)"
                        : "var(--text-muted)",
                    }}
                  >
                    {lensIcon(lens.id)}
                  </span>
                  <span className="font-semibold">{lens.name}</span>
                  <span
                    className="text-[11px] opacity-75 hidden xl:inline"
                  >
                    · {lens.role}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={onOpenAuthModal}
              title="Sign in or create your own studio account"
              className="px-2.5 py-1 rounded-full text-xs font-medium flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap"
              style={
                activePersona === "custom"
                  ? {
                      backgroundColor: "var(--safe-bg)",
                      color: "var(--safe-fg)",
                    }
                  : {
                      color: "var(--text-muted)",
                    }
              }
            >
              {activePersona === "custom" && customUser ? (
                <>
                  <UserCheck className="w-3.5 h-3.5" />
                  <span className="max-w-[90px] truncate font-semibold">
                    {customUser.name}
                  </span>
                </>
              ) : (
                <>
                  <KeyRound className="w-3.5 h-3.5" />
                  <span className="hidden xl:inline">Account</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Compact Mobile/Tablet Perspective Dropdown (<1024px) */}
        <div className="relative lg:hidden">
          <button
            type="button"
            onClick={() => setMobileLensOpen((v) => !v)}
            className="px-3 py-1.5 rounded-full border text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <span>
              {currentLens.name} · {currentLens.role}
            </span>
            <ChevronDown className="w-3.5 h-3.5" />
          </button>

          {mobileLensOpen && (
            <div
              className="surface-card absolute right-0 mt-2 w-60 rounded-2xl p-1.5 z-50 space-y-1"
            >
              {STUDIO_LENSES.map((lens) => (
                <button
                  key={lens.id}
                  type="button"
                  onClick={() => {
                    setMobileLensOpen(false);
                    onSelectPersona(lens.id);
                  }}
                  className="w-full px-3 py-2 rounded-xl text-left text-xs flex items-center justify-between cursor-pointer"
                  style={
                    activePersona === lens.id
                      ? {
                          backgroundColor: "var(--accent-soft)",
                          color: "var(--accent-primary)",
                        }
                      : undefined
                  }
                >
                  <span className="font-semibold">
                    {lens.name} · {lens.role}
                  </span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileLensOpen(false);
                  onOpenAuthModal();
                }}
                className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold border-t cursor-pointer"
                style={{ borderColor: "var(--border-subtle)" }}
              >
                {customUser ? `Account: ${customUser.name}` : "Sign In / Create Account"}
              </button>
            </div>
          )}
        </div>

        {/* Right: Sunlit / Evening Atmosphere Switch + Quiet Ledger Proof Trigger */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onToggleTheme(theme === "light" ? "dark" : "light")}
            className="px-3 py-1.5 rounded-full border text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer hover:opacity-90 whitespace-nowrap"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-primary)",
            }}
            title="Switch between Sunlit Travertine Gallery and Evening Exhibition Opening"
          >
            {theme === "light" ? (
              <>
                <Sun
                  className="w-3.5 h-3.5"
                  style={{ color: "var(--accent-brass)" }}
                />
                <span className="hidden sm:inline">Sunlit Gallery</span>
              </>
            ) : (
              <>
                <Moon
                  className="w-3.5 h-3.5"
                  style={{ color: "var(--accent-brass)" }}
                />
                <span className="hidden sm:inline">Evening Opening</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenProofDrawer}
            className="px-2.5 py-1.5 rounded-full border text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer hover:opacity-90 whitespace-nowrap"
            style={
              hasRecentConflict
                ? {
                    backgroundColor: "var(--hazard-bg)",
                    borderColor: "var(--hazard-border)",
                    color: "var(--hazard-fg)",
                  }
                : {
                    backgroundColor: "var(--bg-surface-subtle)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-secondary)",
                  }
            }
            title="Inspect live AWS PostgreSQL 17 & privacy ledger under the hood"
          >
            <span
              className="w-2 h-2 rounded-full"
              style={{
                backgroundColor: hasRecentConflict
                  ? "var(--hazard-fg)"
                  : isLiveAws
                    ? "var(--safe-fg)"
                    : "var(--accent-brass)",
              }}
            />
            <Database className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Ledger</span>
            <span
              className="type-caliper-mono text-[10px] px-1.5 py-0.2 rounded-full"
              style={{ backgroundColor: "var(--bg-surface)" }}
            >
              {wireCount}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
