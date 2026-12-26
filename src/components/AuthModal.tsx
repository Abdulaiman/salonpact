"use client";

import React, { useState } from "react";
import { KeyRound, LogOut, Shield, UserPlus, X } from "lucide-react";
import {
  hasConfiguredAmplifyBackend,
  signInCustomEmail,
  signOutCustomSession,
  signUpCustomEmail,
} from "@/lib/amplify-client";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  customUser: { id: string; email: string; name: string } | null;
  onAuthChanged: (
    user: { id: string; email: string; name: string } | null
  ) => void;
}

export function AuthModal({
  isOpen,
  onClose,
  customUser,
  onAuthChanged,
}: AuthModalProps) {
  const [mode, setMode] = useState<"signin" | "signup">("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const isLiveBackend = hasConfiguredAmplifyBackend();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (password.length < 10) {
      setErrorMsg(
        "Password must be at least 10 characters (configured in amplify.jsonc backend.auth)."
      );
      return;
    }

    setBusy(true);
    try {
      const res =
        mode === "signup"
          ? await signUpCustomEmail(name.trim() || "Visiting Curator", email.trim(), password)
          : await signInCustomEmail(email.trim(), password);

      if (res.error || !res.user) {
        setErrorMsg(res.error ?? "Authentication failed.");
      } else {
        onAuthChanged(res.user);
        onClose();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    try {
      await signOutCustomSession();
      onAuthChanged(null);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="surface-card w-full max-w-md rounded-2xl p-6 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close authentication modal"
          className="absolute top-4 right-4 p-1.5 rounded-lg cursor-pointer hover:opacity-75"
          style={{ color: "var(--text-muted)" }}
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2.5 mb-2">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{
              backgroundColor: "var(--accent-soft)",
              color: "var(--accent-primary)",
            }}
          >
            <KeyRound className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-editorial text-2xl font-semibold leading-tight">
              Studio Member Pass
            </h2>
            <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
              {isLiveBackend
                ? "Artist & Curatorial Sign-In · AWS Amplify Gen 3 Better Auth"
                : "Local Studio Preview · Deploys to AWS Amplify Gen 3 /auth"}
            </p>
          </div>
        </div>

        {customUser ? (
          <div className="mt-4 space-y-4">
            <div
              className="p-3.5 rounded-xl border text-xs space-y-1"
              style={{
                backgroundColor: "var(--safe-bg)",
                borderColor: "var(--safe-border)",
                color: "var(--safe-fg)",
              }}
            >
              <div className="font-semibold">
                Signed in as {customUser.name}
              </div>
              <div className="font-mono-tabular opacity-90">
                {customUser.email} • uid: {customUser.id.slice(0, 16)}
              </div>
            </div>
            <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
              Your studio session is active. Open <strong>Art Vault</strong> and
              choose <strong>Submit Your Work</strong> to consign an artwork
              with a sealed reserve envelope that stays private from guest
              jurors and walk-in visitors.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={handleSignOut}
              className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 border cursor-pointer"
              style={{
                backgroundColor: "var(--hazard-bg)",
                borderColor: "var(--hazard-border)",
                color: "var(--hazard-fg)",
              }}
            >
              <LogOut className="w-4 h-4" />
              <span>Step Out to Walk-In Visitor View</span>
            </button>
          </div>
        ) : (
          <>
            <div
              className="grid grid-cols-2 p-1 rounded-xl border my-4"
              style={{
                backgroundColor: "var(--bg-surface-subtle)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setErrorMsg(null);
                }}
                className="py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all"
                style={
                  mode === "signup"
                    ? {
                        backgroundColor: "var(--bg-surface)",
                        color: "var(--text-primary)",
                      }
                    : { color: "var(--text-muted)" }
                }
              >
                Create Account
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("signin");
                  setErrorMsg(null);
                }}
                className="py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all"
                style={
                  mode === "signin"
                    ? {
                        backgroundColor: "var(--bg-surface)",
                        color: "var(--text-primary)",
                      }
                    : { color: "var(--text-muted)" }
                }
              >
                Sign In
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {mode === "signup" && (
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Display Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera (Guest Artist)"
                    className="w-full px-3 py-2 rounded-lg border text-xs outline-none"
                    style={{
                      backgroundColor: "var(--bg-surface-subtle)",
                      borderColor: "var(--border-strong)",
                      color: "var(--text-primary)",
                    }}
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="artist@university.edu"
                  className="w-full px-3 py-2 rounded-lg border text-xs outline-none"
                  style={{
                    backgroundColor: "var(--bg-surface-subtle)",
                    borderColor: "var(--border-strong)",
                    color: "var(--text-primary)",
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Password (min 10 characters)
                </label>
                <input
                  type="password"
                  required
                  minLength={10}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••"
                  className="w-full px-3 py-2 rounded-lg border text-xs outline-none"
                  style={{
                    backgroundColor: "var(--bg-surface-subtle)",
                    borderColor: "var(--border-strong)",
                    color: "var(--text-primary)",
                  }}
                />
              </div>

              {errorMsg && (
                <div
                  className="p-2.5 rounded-lg border text-xs"
                  style={{
                    backgroundColor: "var(--hazard-bg)",
                    borderColor: "var(--hazard-border)",
                    color: "var(--hazard-fg)",
                  }}
                >
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                style={{
                  backgroundColor: "var(--accent-primary)",
                  color: "var(--accent-primary-fg)",
                }}
              >
                <UserPlus className="w-4 h-4" />
                <span>
                  {busy
                    ? "Authenticating with Better Auth..."
                    : mode === "signup"
                      ? "Create Account & Mint Better Auth JWT"
                      : "Sign In with Better Auth"}
                </span>
              </button>
            </form>

            <div
              className="mt-4 p-3 rounded-xl border text-[11px] flex items-start gap-2"
              style={{
                backgroundColor: "var(--bg-surface-subtle)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-secondary)",
              }}
            >
              <Shield className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                <strong>Instant Studio Lenses:</strong> Use the{" "}
                <em>Viewing as</em> bar in the top header (
                <em>Elena · Curator</em>, <em>Dr. Lin · Guest Juror</em>,{" "}
                <em>Maya · Artist</em>, <em>Visitor</em>) to experience real
                server-side Better Auth sessions in 1 click—no typing required.
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
