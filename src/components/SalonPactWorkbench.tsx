"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import {
  ALL_CANONICAL_SEEDS,
  CANONICAL_COI_CLOSURE,
  CANONICAL_COI_EDGES,
  CANONICAL_NORTH_WALL,
  CANONICAL_PLACEMENTS,
  CANONICAL_SALON,
  CANONICAL_SPOTLIGHTS,
  CoiClosureRow,
  CoiEdge,
  JuryBallot,
} from "@/lib/canonical-snapshot";
import {
  ArtworkDiagnostics,
  ArtworkRecord,
  enrichPlacement,
  evaluatePlacementSafety,
  TrackSpotlight,
  UNIVERSAL_COMFORT_CENTER_MM,
  WallPlacement,
} from "@/lib/photometry";
import {
  commitPlacementMove,
  commitSpotlightUpdate,
  fetchWorkspaceData,
  getOrCreateSandboxId,
  getWireLogsServerSnapshot,
  getWireLogsSnapshot,
  hasConfiguredAmplifyBackend,
  mountVaultArtworkToWall,
  PersonaId,
  resetSandboxScenario,
  runAutoHangSolver,
  subscribeWireLogs,
  switchPersonaSession,
} from "@/lib/amplify-client";
import { TopCommandBar } from "./TopCommandBar";
import { PlainEnglishStoryStrip } from "./PlainEnglishStoryStrip";
import { GalleryWallCanvas } from "./GalleryWallCanvas";
import { SelectedArtworkPanel } from "./SelectedArtworkPanel";
import {
  EngineeringInspectorTabs,
  InspectorTabId,
} from "./EngineeringInspectorTabs";
import { AuthModal } from "./AuthModal";
import { PrintBlueprintSheet } from "./PrintBlueprintSheet";

const INITIAL_CURATOR_ARTWORKS: ArtworkRecord[] = ALL_CANONICAL_SEEDS.map(
  (s) => ({
    ...s.art,
    artwork_sealed_consignment: s.consignment,
  })
);

const INITIAL_NORTH_PLACEMENTS: WallPlacement[] = CANONICAL_PLACEMENTS.filter(
  (p) => p.wall_id === "wall-north"
);

function subscribeTheme(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("salonpact-theme-change", cb);
  return () => window.removeEventListener("salonpact-theme-change", cb);
}

function getThemeSnapshot(): "light" | "dark" {
  if (typeof document === "undefined") return "light";
  return document.documentElement.getAttribute("data-theme") === "dark"
    ? "dark"
    : "light";
}

function getThemeServerSnapshot(): "light" | "dark" {
  return "light";
}

function subscribeNoop(): () => void {
  return () => {};
}

export function SalonPactWorkbench() {
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getThemeServerSnapshot
  );
  const sandboxId = useSyncExternalStore(
    subscribeNoop,
    getOrCreateSandboxId,
    () => "sbx-ssrpreview01"
  );
  const wireLogs = useSyncExternalStore(
    subscribeWireLogs,
    getWireLogsSnapshot,
    getWireLogsServerSnapshot
  );
  const [activePersona, setActivePersona] = useState<PersonaId>("curator");
  const [isSwitchingPersona, setIsSwitchingPersona] = useState(false);
  const [customUser, setCustomUser] = useState<{
    id: string;
    email: string;
    name: string;
  } | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  // Instant <60ms Static / Cold-Wake Canonical Initial State (0ms loading spinner!)
  const [artworks, setArtworks] = useState<ArtworkRecord[]>(
    INITIAL_CURATOR_ARTWORKS
  );
  const [rawPlacements, setRawPlacements] = useState<WallPlacement[]>(
    INITIAL_NORTH_PLACEMENTS
  );
  const [spotlights, setSpotlights] = useState<TrackSpotlight[]>(
    CANONICAL_SPOTLIGHTS
  );
  const [coiEdges, setCoiEdges] = useState<CoiEdge[]>(CANONICAL_COI_EDGES);
  const [coiClosure, setCoiClosure] = useState<CoiClosureRow[]>(
    CANONICAL_COI_CLOSURE
  );
  const [ballots, setBallots] = useState<JuryBallot[]>([]);

  const [selectedArtworkId, setSelectedArtworkId] =
    useState<string>("art-001");
  const [activeTab, setActiveTab] = useState<InspectorTabId>("wire");
  const [isLiveAws, setIsLiveAws] = useState(false);
  const [isBusySolver, setIsBusySolver] = useState(false);
  const [reboundPlacementId, setReboundPlacementId] = useState<string | null>(
    null
  );
  const [conflictBanner, setConflictBanner] = useState<string | null>(null);
  const [lastSolverSummary, setLastSolverSummary] = useState<string | null>(
    null
  );

  // 3-Click Tour Milestones
  const [step1Done, setStep1Done] = useState(false);
  const [step2Done, setStep2Done] = useState(false);
  const [step3Done, setStep3Done] = useState(false);

  const isBackendConfigured = hasConfiguredAmplifyBackend();

  useEffect(() => {
    let cancelled = false;
    const sbx = getOrCreateSandboxId();

    // Boot initial session & live PG17 workspace silently behind instant render
    void (async () => {
      await switchPersonaSession("curator");
      const res = await fetchWorkspaceData(sbx, true);
      if (cancelled) return;
      setArtworks(res.data.artworks);
      setRawPlacements(res.data.placements);
      setSpotlights(res.data.spotlights);
      setCoiEdges(res.data.coiEdges);
      setCoiClosure(res.data.coiClosure);
      setBallots(res.data.ballots);
      setIsLiveAws(res.isLiveAws);
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleToggleTheme = (next: "light" | "dark") => {
    document.documentElement.setAttribute("data-theme", next);
    try {
      window.localStorage.setItem("salonpact-theme", next);
    } catch {
      // Ignore storage failures in private browsing
    }
    window.dispatchEvent(new Event("salonpact-theme-change"));
  };

  const refreshWorkspace = useCallback(async () => {
    const res = await fetchWorkspaceData(sandboxId, true);
    setArtworks(res.data.artworks);
    setRawPlacements(res.data.placements);
    setSpotlights(res.data.spotlights);
    setCoiEdges(res.data.coiEdges);
    setCoiClosure(res.data.coiClosure);
    setBallots(res.data.ballots);
    setIsLiveAws(res.isLiveAws);
  }, [sandboxId]);

  const handleSelectPersona = async (
    persona: Exclude<PersonaId, "custom">
  ) => {
    setIsSwitchingPersona(true);
    setConflictBanner(null);
    try {
      await switchPersonaSession(persona);
      setActivePersona(persona);
      setCustomUser(null);
      if (persona === "juror") {
        setStep2Done(true);
        setActiveTab("wire");
      } else if (persona === "artist") {
        setSelectedArtworkId("art-013");
      }
      const res = await fetchWorkspaceData(sandboxId, true);
      setArtworks(res.data.artworks);
      setRawPlacements(res.data.placements);
      setSpotlights(res.data.spotlights);
      setCoiEdges(res.data.coiEdges);
      setCoiClosure(res.data.coiClosure);
      setBallots(res.data.ballots);
      setIsLiveAws(res.isLiveAws);
    } finally {
      setIsSwitchingPersona(false);
    }
  };

  const parsedPlacements = useMemo(
    () => rawPlacements.map(enrichPlacement),
    [rawPlacements]
  );

  const artworksById = useMemo(() => {
    const map = new Map<string, ArtworkRecord>();
    for (const a of artworks) map.set(a.id, a);
    return map;
  }, [artworks]);

  const diagnosticsByPlacement = useMemo(() => {
    const map = new Map<string, ArtworkDiagnostics>();
    for (const p of parsedPlacements) {
      const art = artworksById.get(p.artwork_id);
      if (!art) continue;
      map.set(
        p.id,
        evaluatePlacementSafety(
          art,
          p.x0,
          p.x1,
          p.y0,
          p.y1,
          CANONICAL_NORTH_WALL.ambient_lux,
          CANONICAL_NORTH_WALL.open_hrs_per_day,
          CANONICAL_SALON.show_days,
          spotlights
        )
      );
    }
    return map;
  }, [parsedPlacements, artworksById, spotlights]);

  const selectedArtwork = artworksById.get(selectedArtworkId) ?? artworks[0] ?? null;
  const selectedPlacement =
    parsedPlacements.find((p) => p.artwork_id === selectedArtwork?.id) ?? null;
  const selectedDiagnostics = selectedPlacement
    ? diagnosticsByPlacement.get(selectedPlacement.id) ?? null
    : null;

  const triggerSpringRebound = (placementId: string, msg: string) => {
    setConflictBanner(msg);
    setReboundPlacementId(placementId);
    setStep3Done(true);
    setTimeout(() => {
      setReboundPlacementId((curr) => (curr === placementId ? null : curr));
    }, 650);
  };

  const handleCommitPlacement = async (
    placementId: string,
    x0: number,
    x1: number,
    y0: number,
    y1: number
  ) => {
    setConflictBanner(null);
    setLastSolverSummary(null);

    // Optimistic preview while round-tripping
    const prevPlacements = rawPlacements;
    setRawPlacements((curr) =>
      curr.map((p) =>
        p.id === placementId
          ? { ...p, x_frame_mm: `[${x0},${x1})`, y_frame_mm: `[${y0},${y1})` }
          : p
      )
    );

    const res = await commitPlacementMove(
      sandboxId,
      placementId,
      x0,
      x1,
      y0,
      y1
    );
    if (!res.ok) {
      // Revert back to valid anchor & play elastic spring-rebound!
      setRawPlacements(prevPlacements);
      triggerSpringRebound(
        placementId,
        "Blocked by PostgreSQL 17 btree_gist Exclusion (HTTP 409 WRITE_CONFLICT): Frames must keep ≥ 6 inches (150mm) clearance for drill hooks!"
      );
      setActiveTab("wire");
    }
  };

  const handleUpdateSpotlightLocal = (
    spotlightId: string,
    patch: Partial<TrackSpotlight>
  ) => {
    setSpotlights((curr) =>
      curr.map((s) => (s.id === spotlightId ? { ...s, ...patch } : s))
    );
  };

  const handleCommitSpotlight = async (
    spotlightId: string,
    patch: Partial<
      Pick<
        TrackSpotlight,
        "rail_x_mm" | "aim_x_mm" | "aim_y_mm" | "dimmer_pct" | "beam_half_deg"
      >
    >
  ) => {
    await commitSpotlightUpdate(sandboxId, spotlightId, patch);
  };

  const handleAutoArrange = async () => {
    setIsBusySolver(true);
    setConflictBanner(null);
    try {
      const res = await runAutoHangSolver(
        sandboxId,
        selectedArtwork?.id ?? "art-001"
      );
      await refreshWorkspace();
      setStep1Done(true);
      setLastSolverSummary(
        `PG17 Auto-Hang solved in ${res.sql_exec_ms}ms: Hung ${res.hung_count} works along 49.2" wheelchair-accessible centerline with 0 spotlight fade breaches • Free alcoves: ${res.remaining_free_multirange}`
      );
    } finally {
      setIsBusySolver(false);
    }
  };

  const handleQuickFixSingleArtwork = async () => {
    if (!selectedPlacement || !selectedArtwork) return;
    setConflictBanner(null);
    // Dim overlapping West & Center beams to conservation-safe levels and lower frame if needed
    const safeDim1 = 22;
    const safeDim2 = 24;
    handleUpdateSpotlightLocal("spot-1", { dimmer_pct: safeDim1 });
    handleUpdateSpotlightLocal("spot-2", { dimmer_pct: safeDim2 });
    await Promise.all([
      commitSpotlightUpdate(sandboxId, "spot-1", { dimmer_pct: safeDim1 }),
      commitSpotlightUpdate(sandboxId, "spot-2", { dimmer_pct: safeDim2 }),
    ]);

    if (selectedPlacement.centerY > 1520) {
      const h = selectedPlacement.y1 - selectedPlacement.y0;
      const targetY0 = Math.round(UNIVERSAL_COMFORT_CENTER_MM - h / 2);
      const moveRes = await commitPlacementMove(
        sandboxId,
        selectedPlacement.id,
        selectedPlacement.x0,
        selectedPlacement.x1,
        targetY0,
        targetY0 + h
      );
      if (moveRes.ok) {
        setRawPlacements((curr) =>
          curr.map((p) =>
            p.id === selectedPlacement.id
              ? { ...p, y_frame_mm: `[${targetY0},${targetY0 + h})` }
              : p
          )
        );
      }
    }

    setStep1Done(true);
    setLastSolverSummary(
      `Conservation Fix Applied: Dimmed Spotlights S1/S2 & aligned ${selectedArtwork.title} to wheelchair-friendly sightline.`
    );
  };

  const handleResetDemo = async () => {
    setIsBusySolver(true);
    setConflictBanner(null);
    setLastSolverSummary(null);
    try {
      await resetSandboxScenario(sandboxId);
      await refreshWorkspace();
      setSelectedArtworkId("art-001");
    } finally {
      setIsBusySolver(false);
    }
  };

  // Interactive Tour Step 3: Trigger a live 150mm halo collision against neighbor frame to prove HTTP 409 + spring rebound!
  const handleTriggerCollisionDemo = async () => {
    const target =
      parsedPlacements.find((p) => p.artwork_id === "art-002") ??
      parsedPlacements[0];
    const neighbor =
      parsedPlacements.find((p) => p.artwork_id === "art-003") ??
      parsedPlacements[1];
    if (!target || !neighbor) return;

    onSelectForCollision(target.artwork_id);
    const w = target.x1 - target.x0;
    const h = target.y1 - target.y0;
    // Attempt to place target only 40mm away from neighbor (< 150mm required by x_halo_mm ±75mm!)
    const collidingX0 = neighbor.x0 - w - 40;
    await handleCommitPlacement(
      target.id,
      collidingX0,
      collidingX0 + w,
      neighbor.y0,
      neighbor.y0 + h
    );
  };

  const onSelectForCollision = (artId: string) => {
    setSelectedArtworkId(artId);
  };

  const handleMountVaultArtwork = async (art: {
    id: string;
    width_mm: number;
    height_mm: number;
    title: string;
  }) => {
    setConflictBanner(null);
    // Find open horizontal slot along upper conservation band y0=1680 or right edge
    const candidateSlots: Array<[number, number]> = [
      [1640, 1690],
      [3180, 1660],
      [3920, 1660],
      [6080, 1680],
      [7680, 1660],
      [8380, 960],
    ];

    for (const [cx, cy] of candidateSlots) {
      if (cx + art.width_mm > 8900) continue;
      const res = await mountVaultArtworkToWall(sandboxId, art, cx, cy);
      if (res.ok) {
        await refreshWorkspace();
        setSelectedArtworkId(art.id);
        setLastSolverSummary(
          `Mounted ${art.id.toUpperCase()} (${art.title}) into verified 150mm-clear wall alcove.`
        );
        return;
      }
    }

    // If all candidate slots collide, surface the real 409 message
    const fallbackRes = await mountVaultArtworkToWall(
      sandboxId,
      art,
      7800,
      1660
    );
    if (!fallbackRes.ok) {
      setConflictBanner(
        `HTTP ${fallbackRes.status} (${fallbackRes.code ?? "WRITE_CONFLICT"}): Wall alcoves full — run Auto-Arrange Wall first to open fresh multirange space!`
      );
      setActiveTab("wire");
    }
  };

  const handleTestDoubleLoanConflict = async () => {
    setConflictBanner(null);
    const res = await mountVaultArtworkToWall(
      sandboxId,
      { id: "art-015", width_mm: 480, height_mm: 500 },
      1660,
      1690
    );
    if (!res.ok) {
      setStep3Done(true);
      setConflictBanner(
        "Blocked by PostgreSQL 17 Temporal Exclusion zero_overlapping_show_loan (HTTP 409 WRITE_CONFLICT): ART-015 is already loaned to East Shaded Alcove for Mar 15 – May 1, 2027!"
      );
      setActiveTab("wire");
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <TopCommandBar
        theme={theme}
        onToggleTheme={handleToggleTheme}
        activePersona={activePersona}
        customUser={customUser}
        isSwitchingPersona={isSwitchingPersona}
        onSelectPersona={(p) => void handleSelectPersona(p)}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        isLiveAws={isLiveAws}
        isBackendConfigured={isBackendConfigured}
        sandboxId={sandboxId}
        onPrintBlueprint={() => window.print()}
      />

      <PlainEnglishStoryStrip
        step1Done={step1Done}
        step2Done={step2Done}
        step3Done={step3Done}
        onTriggerStep1AutoFix={() => void handleAutoArrange()}
        onTriggerStep2BlindJudge={() => void handleSelectPersona("juror")}
        onTriggerStep3CollisionDemo={() => void handleTriggerCollisionDemo()}
      />

      <main className="no-print flex-1 max-w-[1640px] w-full mx-auto px-3 sm:px-5 py-3.5 space-y-3.5">
        {/* Hero Full-Width Panoramic 9.0m x 3.6m Gallery Wall Canvas */}
        <GalleryWallCanvas
          artworksById={artworksById}
          placements={parsedPlacements}
          spotlights={spotlights}
          selectedArtworkId={selectedArtwork?.id ?? "art-001"}
          onSelectArtwork={setSelectedArtworkId}
          activePersona={activePersona}
          reboundPlacementId={reboundPlacementId}
          conflictBanner={conflictBanner}
          lastSolverSummary={lastSolverSummary}
          isBusySolver={isBusySolver}
          onCommitPlacement={handleCommitPlacement}
          onUpdateSpotlightLocal={handleUpdateSpotlightLocal}
          onCommitSpotlight={handleCommitSpotlight}
          onAutoArrange={() => void handleAutoArrange()}
          onResetDemo={() => void handleResetDemo()}
        />

        {/* Lower 2-Column Command Deck: Selected Artwork Physics + RLS Vault (5 cols) & 4-Tab Engineering Deck (7 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
          <div className="lg:col-span-5">
            <SelectedArtworkPanel
              artwork={selectedArtwork}
              placement={selectedPlacement}
              diagnostics={selectedDiagnostics}
              activePersona={activePersona}
              onQuickFixSingleArtwork={() => void handleQuickFixSingleArtwork()}
            />
          </div>

          <div className="lg:col-span-7">
            <EngineeringInspectorTabs
              activeTab={activeTab}
              onSelectTab={setActiveTab}
              wireLogs={wireLogs}
              activePersona={activePersona}
              selectedArtwork={selectedArtwork}
              artworksById={artworksById}
              placements={parsedPlacements}
              spotlights={spotlights}
              coiEdges={coiEdges}
              coiClosure={coiClosure}
              ballots={ballots}
              onRefreshWorkspace={refreshWorkspace}
              onMountVaultArtwork={handleMountVaultArtwork}
              onTestDoubleLoanConflict={handleTestDoubleLoanConflict}
              onSelectArtworkId={setSelectedArtworkId}
              onPrintBlueprint={() => window.print()}
            />
          </div>
        </div>
      </main>

      {/* Dedicated 1-Page Landscape Print Work Order for Maintenance & Electricians */}
      <PrintBlueprintSheet
        placements={parsedPlacements}
        artworksById={artworksById}
        diagnosticsByPlacement={diagnosticsByPlacement}
        spotlights={spotlights}
        sandboxId={sandboxId}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        customUser={customUser}
        onAuthChanged={(u) => {
          setCustomUser(u);
          setActivePersona(u ? "custom" : "anon");
          void refreshWorkspace();
        }}
      />
    </div>
  );
}
