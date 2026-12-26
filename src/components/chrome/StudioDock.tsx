"use client";

import React from "react";
import { Compass, EyeOff, Frame, Layers, Sparkles } from "lucide-react";
import { StudioSpaceId } from "@/lib/curatorial-formatting";

interface StudioDockProps {
  activeSpace: StudioSpaceId;
  onSelectSpace: (space: StudioSpaceId) => void;
  roomAttentionCount: number;
  eligibleJuryCount: number;
}

export function StudioDock({
  activeSpace,
  onSelectSpace,
  roomAttentionCount,
  eligibleJuryCount,
}: StudioDockProps) {
  const items: Array<{
    id: StudioSpaceId;
    label: string;
    shortLabel: string;
    keyNum: string;
    icon: React.ReactNode;
    badge?: string;
    badgeTone?: "warn" | "safe" | "neutral";
  }> = [
    {
      id: "foyer",
      label: "The Story",
      shortLabel: "Story",
      keyNum: "0",
      icon: <Sparkles className="w-4 h-4" />,
      badge: "-$10.4k",
      badgeTone: "safe",
    },
    {
      id: "room",
      label: "Gallery Room",
      shortLabel: "Room",
      keyNum: "1",
      icon: <Frame className="w-4 h-4" />,
      badge: roomAttentionCount > 0 ? `${roomAttentionCount}` : "✓",
      badgeTone: roomAttentionCount > 0 ? "warn" : "safe",
    },
    {
      id: "jury",
      label: "Blind Salon",
      shortLabel: "Jury",
      keyNum: "2",
      icon: <EyeOff className="w-4 h-4" />,
      badge: `${eligibleJuryCount}`,
      badgeTone: "neutral",
    },
    {
      id: "vault",
      label: "Art Vault",
      shortLabel: "Vault",
      keyNum: "3",
      icon: <Layers className="w-4 h-4" />,
      badge: "600",
      badgeTone: "neutral",
    },
    {
      id: "install",
      label: "Hanging Plan",
      shortLabel: "Plan",
      keyNum: "4",
      icon: <Compass className="w-4 h-4" />,
    },
  ];

  return (
    <nav
      aria-label="Studio Spaces"
      className="no-print fixed bottom-3.5 inset-x-0 z-30 flex justify-center px-3 pointer-events-none"
    >
      <div className="surface-floating-dock pointer-events-auto inline-flex items-center gap-1 p-1.5 rounded-2xl">
        {items.map((item) => {
          const active = activeSpace === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSpace(item.id)}
              className="px-3 sm:px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap"
              style={
                active
                  ? {
                      backgroundColor: "var(--accent-primary)",
                      color: "var(--accent-primary-fg)",
                      boxShadow: "0 2px 10px rgba(0,0,0,0.16)",
                    }
                  : {
                      color: "var(--text-secondary)",
                    }
              }
            >
              {item.icon}
              <span className="hidden sm:inline">{item.label}</span>
              <span className="sm:hidden">{item.shortLabel}</span>
              {item.badge && (
                <span
                  className="text-[10px] px-1.5 py-0.5 rounded-full font-medium leading-none"
                  style={
                    active
                      ? {
                          backgroundColor: "rgba(255,255,255,0.2)",
                          color: "var(--accent-primary-fg)",
                        }
                      : item.badgeTone === "warn"
                        ? {
                            backgroundColor: "var(--hazard-bg)",
                            color: "var(--hazard-fg)",
                          }
                        : item.badgeTone === "safe"
                          ? {
                              backgroundColor: "var(--safe-bg)",
                              color: "var(--safe-fg)",
                            }
                          : {
                              backgroundColor: "var(--bg-surface-subtle)",
                              color: "var(--text-muted)",
                            }
                  }
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
