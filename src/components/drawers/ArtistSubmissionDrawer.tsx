"use client";

import React, { useState } from "react";
import { ArrowRight, CheckCircle2, Lock, PlusCircle, X } from "lucide-react";
import { PersonaId, submitNewArtistConsignment } from "@/lib/amplify-client";
import { formatCatalogueNo } from "@/lib/curatorial-formatting";

interface ArtistSubmissionDrawerProps {
  isOpen: boolean;
  activePersona: PersonaId;
  onClose: () => void;
  onSubmitted: (newArtworkId: string) => Promise<void>;
  onSwitchToJurorToVerifySeal: () => void;
  onSwitchToArtistMaya: () => void;
}

const SENSITIVITY_OPTIONS = [
  {
    maxLux: 50,
    title: "Delicate Paper / Textile",
    note: "Watercolor, cyanotype, ink, silk (≤50 lx)",
  },
  {
    maxLux: 150,
    title: "Tempera / Gouache Panel",
    note: "Casein, distemper, mixed media (≤150 lx)",
  },
  {
    maxLux: 200,
    title: "Varnished Oil / Bronze",
    note: "Linen canvas, metal, relief (≤200 lx)",
  },
];

export function ArtistSubmissionDrawer({
  isOpen,
  activePersona,
  onClose,
  onSubmitted,
  onSwitchToJurorToVerifySeal,
  onSwitchToArtistMaya,
}: ArtistSubmissionDrawerProps) {
  const [title, setTitle] = useState("Estuary Indigo Botanica VII");
  const [medium, setMedium] = useState(
    "Prussian Cyanotype & Walnut Ink on Cotton Rag"
  );
  const [widthMm, setWidthMm] = useState<number>(480);
  const [heightMm, setHeightMm] = useState<number>(580);
  const [maxLux, setMaxLux] = useState<number>(50);
  const [legalName, setLegalName] = useState(
    "Maya Lin-Chen (Studio 4B Direct)"
  );
  const [address, setAddress] = useState(
    "118 Riverfront Foundry Lofts, #4B, Providence, RI"
  );
  const [reserveUsd, setReserveUsd] = useState<number>(4800);
  const [busy, setBusy] = useState(false);
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorText(null);
    setBusy(true);
    try {
      const res = await submitNewArtistConsignment({
        title: title.trim(),
        mediumClass: medium.trim(),
        maxLux,
        widthMm,
        heightMm,
        legalName: legalName.trim(),
        lenderAddress: address.trim(),
        reserveDollars: reserveUsd,
      });
      if (res.ok && res.artworkId) {
        setCreatedId(res.artworkId);
        await onSubmitted(res.artworkId);
      } else {
        setErrorText(res.message ?? "Unable to submit artwork.");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs">
      <div className="flex-1" onClick={onClose} />
      <aside className="surface-card w-full sm:w-[460px] h-full overflow-y-auto p-6 space-y-5 animate-velvet-enter">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="type-section-eyebrow">Open-Call Artist Intake</div>
            <h2 className="type-exhibition-title text-2xl mt-0.5">
              Consign Work to Spring ’27 Salon
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full border cursor-pointer"
            style={{
              backgroundColor: "var(--bg-surface-subtle)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {activePersona === "anon" && (
          <div
            className="p-3.5 rounded-2xl border text-xs flex items-center justify-between gap-2"
            style={{
              backgroundColor: "var(--warn-bg)",
              borderColor: "var(--warn-border)",
              color: "var(--warn-fg)",
            }}
          >
            <span>
              Switch to Artist Maya (or sign in) to submit consigned works.
            </span>
            <button
              type="button"
              onClick={onSwitchToArtistMaya}
              className="px-3 py-1 rounded-full font-semibold cursor-pointer shrink-0"
              style={{
                backgroundColor: "var(--accent-primary)",
                color: "var(--accent-primary-fg)",
              }}
            >
              Switch to Maya
            </button>
          </div>
        )}

        {createdId ? (
          <div
            className="p-4 rounded-2xl border space-y-3"
            style={{
              backgroundColor: "var(--safe-bg)",
              borderColor: "var(--safe-border)",
            }}
          >
            <div
              className="flex items-center gap-2 font-semibold text-sm"
              style={{ color: "var(--safe-fg)" }}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {formatCatalogueNo(createdId)} Received into the Salon
              </span>
            </div>
            <p
              className="text-xs leading-relaxed"
              style={{ color: "var(--text-secondary)" }}
            >
              Your public medium and conservation care profile are ready for the
              wall, while your legal signature and{" "}
              <strong>${reserveUsd.toLocaleString()}</strong> reserve price are
              locked inside your private curatorial envelope.
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onSwitchToJurorToVerifySeal();
              }}
              className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              style={{
                backgroundColor: "var(--accent-primary)",
                color: "var(--accent-primary-fg)",
              }}
            >
              <span>Switch to Guest Juror Dr. Lin to Verify Seal</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {/* Step 1: Public Exhibition Dossier */}
            <div className="surface-subtle rounded-2xl p-4 space-y-3">
              <div className="type-section-eyebrow">
                1. Public Exhibition &amp; Conservation Profile
              </div>

              <div>
                <label className="block font-semibold mb-1">Artwork Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border outline-none"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-strong)",
                  }}
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">
                  Medium &amp; Support
                </label>
                <input
                  type="text"
                  required
                  value={medium}
                  onChange={(e) => setMedium(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border outline-none"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-strong)",
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold mb-1">
                    Frame Width (mm)
                  </label>
                  <input
                    type="number"
                    min={200}
                    max={1800}
                    required
                    value={widthMm}
                    onChange={(e) => setWidthMm(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border outline-none type-caliper-mono"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-strong)",
                    }}
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">
                    Frame Height (mm)
                  </label>
                  <input
                    type="number"
                    min={200}
                    max={1800}
                    required
                    value={heightMm}
                    onChange={(e) => setHeightMm(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border outline-none type-caliper-mono"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-strong)",
                    }}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block font-semibold">
                  Light Sensitivity Profile
                </span>
                {SENSITIVITY_OPTIONS.map((opt) => (
                  <button
                    key={opt.maxLux}
                    type="button"
                    onClick={() => setMaxLux(opt.maxLux)}
                    className="w-full p-2.5 rounded-xl border text-left flex items-center justify-between cursor-pointer"
                    style={
                      maxLux === opt.maxLux
                        ? {
                            backgroundColor: "var(--accent-soft)",
                            borderColor: "var(--accent-primary)",
                          }
                        : {
                            backgroundColor: "var(--bg-surface)",
                            borderColor: "var(--border-subtle)",
                          }
                    }
                  >
                    <div>
                      <div className="font-semibold">{opt.title}</div>
                      <div
                        className="text-[11px]"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {opt.note}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Step 2: Sealed Consignment Envelope */}
            <div
              className="rounded-2xl p-4 border space-y-3"
              style={{
                backgroundColor: "var(--bg-surface-subtle)",
                borderColor: "var(--border-brass)",
              }}
            >
              <div className="flex items-center gap-1.5">
                <Lock
                  className="w-3.5 h-3.5"
                  style={{ color: "var(--accent-brass)" }}
                />
                <span className="type-section-eyebrow">
                  2. Sealed Artist &amp; Reserve Envelope (Hidden From Jurors)
                </span>
              </div>

              <div>
                <label className="block font-semibold mb-1">
                  Legal Artist / Studio Name
                </label>
                <input
                  type="text"
                  required
                  value={legalName}
                  onChange={(e) => setLegalName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border outline-none"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-strong)",
                  }}
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">
                  Return / Collection Address
                </label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border outline-none"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-strong)",
                  }}
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">
                  Minimum Reserve Price (USD)
                </label>
                <input
                  type="number"
                  min={100}
                  step={50}
                  required
                  value={reserveUsd}
                  onChange={(e) => setReserveUsd(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border outline-none type-caliper-mono"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-strong)",
                  }}
                />
              </div>
            </div>

            {errorText && (
              <div
                className="p-2.5 rounded-xl border"
                style={{
                  backgroundColor: "var(--hazard-bg)",
                  borderColor: "var(--hazard-border)",
                  color: "var(--hazard-fg)",
                }}
              >
                {errorText}
              </div>
            )}

            <button
              type="submit"
              disabled={busy || activePersona === "anon"}
              className="w-full py-3 px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              style={{
                backgroundColor: "var(--accent-primary)",
                color: "var(--accent-primary-fg)",
              }}
            >
              <PlusCircle className="w-4 h-4" />
              <span>
                {busy
                  ? "Sealing Consignment..."
                  : "Seal Envelope & Submit to Salon"}
              </span>
            </button>
          </form>
        )}
      </aside>
    </div>
  );
}
