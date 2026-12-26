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
  submitBlindJuryBallot,
  subscribeWireLogs,
  switchPersonaSession,
} from "@/lib/amplify-client";
import {
  formatCatalogueNo,
  StudioSpaceId,
} from "@/lib/curatorial-formatting";
import { StudioHeader } from "./chrome/StudioHeader";
import { StudioDock } from "./chrome/StudioDock";
import { CuratorialCompanionPill } from "./chrome/CuratorialCompanionPill";
import { ExhibitionFoyerSpace } from "./spaces/ExhibitionFoyerSpace";
import { GalleryRoomSpace } from "./spaces/GalleryRoomSpace";
import { BlindJurySpace } from "./spaces/BlindJurySpace";
import { ArtVaultSpace } from "./spaces/ArtVaultSpace";
import { InstallAndValueSpace } from "./spaces/InstallAndValueSpace";
import { ArtworkCompanionDrawer } from "./drawers/ArtworkCompanionDrawer";
import { ArtistSubmissionDrawer } from "./drawers/ArtistSubmissionDrawer";
import { DatabaseProofDrawer } from "./drawers/DatabaseProofDrawer";
import { VisitorPovModal } from "./modals/VisitorPovModal";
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

  // Studio Navigation & Overlay Drawers (Opens on serene 1-screen Exhibition Foyer visual hook; all drawers closed!)
  const [activeSpace, setActiveSpace] = useState<StudioSpaceId>("foyer");
  const [isPlacardOpen, setIsPlacardOpen] = useState(false);
  const [isSubmissionOpen, setIsSubmissionOpen] = useState(false);
  const [isProofDrawerOpen, setIsProofDrawerOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [povState, setPovState] = useState<{
    open: boolean;
    mode: "wheelchair" | "standing";
  }>({ open: false, mode: "wheelchair" });

  // Strolling Floor Visitors (Default: Wheelchair guest in front of Atkins No. 01; Standing guest in front of Vermeer No. 09)
  const [wheelchairVisitorX, setWheelchairVisitorX] = useState<number>(2720);
  const [standingVisitorX, setStandingVisitorX] = useState<number>(6350);

  // Live AWS Workspace State
  const [activePersona, setActivePersona] = useState<PersonaId>("curator");
  const [isSwitchingPersona, setIsSwitchingPersona] = useState(false);
  const [customUser, setCustomUser] = useState<{
    id: string;
    email: string;
    name: string;
  } | null>(null);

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
  const [isLiveAws, setIsLiveAws] = useState(false);
  const [isBusySolver, setIsBusySolver] = useState(false);
  const [isHarmonizing, setIsHarmonizing] = useState(false);
  const [reboundInfo, setReboundInfo] = useState<{
    placementId: string;
    dxPx: number;
  } | null>(null);
  const [whisperNotice, setWhisperNotice] = useState<string | null>(null);

  const isBackendConfigured = hasConfiguredAmplifyBackend();

  useEffect(() => {
    let cancelled = false;
    const sbx = getOrCreateSandboxId();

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

  // Keyboard shortcuts: 1-4 switch studio spaces; Escape closes active drawer/modal
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (e.key === "Escape") {
        setPovState((s) => ({ ...s, open: false }));
        setIsPlacardOpen(false);
        setIsSubmissionOpen(false);
        setIsProofDrawerOpen(false);
        setIsAuthModalOpen(false);
      } else if (e.key === "0") {
        setActiveSpace("foyer");
      } else if (e.key === "1") {
        setActiveSpace("room");
      } else if (e.key === "2") {
        setActiveSpace("jury");
      } else if (e.key === "3") {
        setActiveSpace("vault");
      } else if (e.key === "4") {
        setActiveSpace("install");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const showWhisper = (msg: string) => {
    setWhisperNotice(msg);
  };

  // Vernissage House-Lights Dimmer Theme Switch
  const handleToggleTheme = (next: "light" | "dark") => {
    const apply = () => {
      document.documentElement.setAttribute("data-theme", next);
      try {
        window.localStorage.setItem("salonpact-theme", next);
      } catch {
        // Ignore storage restrictions
      }
      window.dispatchEvent(new Event("salonpact-theme-change"));
    };

    if (
      typeof document !== "undefined" &&
      "startViewTransition" in document &&
      typeof (document as Document & { startViewTransition?: unknown })
        .startViewTransition === "function"
    ) {
      (
        document as Document & {
          startViewTransition: (cb: () => void) => void;
        }
      ).startViewTransition(apply);
    } else {
      apply();
    }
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
    try {
      await switchPersonaSession(persona);
      setActivePersona(persona);
      setCustomUser(null);

      if (persona === "juror") {
        showWhisper(
          "Viewing as Guest Juror Dr. Lin — 2 studio-connected works stepped off the wall, and all artist names & reserves are sealed."
        );
      } else if (persona === "artist") {
        setSelectedArtworkId("art-013");
        setIsPlacardOpen(true);
        showWhisper(
          "Viewing as Artist Maya Lin-Chen — your $18,500 consignment envelope on No. 13 is open, while fellow artists remain private."
        );
      } else if (persona === "anon") {
        showWhisper(
          "Viewing as Walk-In Gallery Visitor — public artwork stories are open; private collector ledgers stay behind the scenes."
        );
      } else {
        showWhisper(
          "Viewing as Curator Elena Vance — all 14 works and private collector envelopes are open."
        );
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

  const roomHealth = useMemo(() => {
    let luxIssues = 0;
    let heightIssues = 0;
    let totalAttention = 0;
    for (const d of diagnosticsByPlacement.values()) {
      if (d.isPeakLuxBreach || d.isAnnualDoseBreach) luxIssues += 1;
      if (d.isWheelchairHighBreach || d.isTooLowBreach) heightIssues += 1;
      if (!d.isAllSafe) totalAttention += 1;
    }
    return { luxIssues, heightIssues, totalAttention };
  }, [diagnosticsByPlacement]);

  const selectedArtwork =
    artworksById.get(selectedArtworkId) ?? artworks[0] ?? null;
  const selectedPlacement =
    parsedPlacements.find((p) => p.artwork_id === selectedArtwork?.id) ?? null;
  const selectedDiagnostics = selectedPlacement
    ? diagnosticsByPlacement.get(selectedPlacement.id) ?? null
    : null;

  const triggerCushionedRebound = (
    placementId: string,
    dxPx: number,
    message: string
  ) => {
    setReboundInfo({ placementId, dxPx });
    showWhisper(message);
    setTimeout(() => {
      setReboundInfo((curr) =>
        curr?.placementId === placementId ? null : curr
      );
    }, 620);
  };

  const handleCommitPlacement = async (
    placementId: string,
    x0: number,
    x1: number,
    y0: number,
    y1: number
  ) => {
    const prevPlacements = rawPlacements;
    const prevTarget = parsedPlacements.find((p) => p.id === placementId);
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
      setRawPlacements(prevPlacements);
      const attemptedCenter = (x0 + x1) / 2;
      const origCenter = prevTarget?.centerX ?? attemptedCenter;
      const dxPx = attemptedCenter >= origCenter ? -22 : 22;
      const catLabel = prevTarget
        ? formatCatalogueNo(prevTarget.artwork_id)
        : "Frame";
      triggerCushionedRebound(
        placementId,
        dxPx,
        `Gently eased ${catLabel} back to its resting mark — neighboring works keep 6 inches of breathing room so neither crowds the other.`
      );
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

  // 880ms Staggered Room & Lighting Harmonizing Choreography
  const handleHarmonizeRoom = async () => {
    setIsBusySolver(true);
    setIsHarmonizing(true);
    setWhisperNotice(null);
    try {
      await runAutoHangSolver(sandboxId, selectedArtwork?.id ?? "art-001");
      await refreshWorkspace();
      // Move seated visitor calmly in front of No. 01's new alcove so gaze fan aligns
      setWheelchairVisitorX(520);
    } finally {
      setIsBusySolver(false);
      setTimeout(() => {
        setIsHarmonizing(false);
      }, 900);
    }
  };

  const handleQuickFixArtwork = async (artworkId: string) => {
    const targetPl = parsedPlacements.find((p) => p.artwork_id === artworkId);
    const targetArt = artworksById.get(artworkId);
    if (!targetPl || !targetArt) return;

    setIsHarmonizing(true);
    const safeDim1 = 22;
    const safeDim2 = 24;
    handleUpdateSpotlightLocal("spot-1", { dimmer_pct: safeDim1 });
    handleUpdateSpotlightLocal("spot-2", { dimmer_pct: safeDim2 });
    await Promise.all([
      commitSpotlightUpdate(sandboxId, "spot-1", { dimmer_pct: safeDim1 }),
      commitSpotlightUpdate(sandboxId, "spot-2", { dimmer_pct: safeDim2 }),
    ]);

    if (targetPl.centerY > 1520) {
      const h = targetPl.y1 - targetPl.y0;
      const targetY0 = Math.round(UNIVERSAL_COMFORT_CENTER_MM - h / 2);
      const moveRes = await commitPlacementMove(
        sandboxId,
        targetPl.id,
        targetPl.x0,
        targetPl.x1,
        targetY0,
        targetY0 + h
      );
      if (moveRes.ok) {
        setRawPlacements((curr) =>
          curr.map((p) =>
            p.id === targetPl.id
              ? { ...p, y_frame_mm: `[${targetY0},${targetY0 + h})` }
              : p
          )
        );
      }
    }

    showWhisper(
      `Softened the overhead lamps and settled ${formatCatalogueNo(artworkId)} onto the 49.2″ shared horizon.`
    );
    setTimeout(() => setIsHarmonizing(false), 750);
  };

  const handleResetRoom = async () => {
    setIsBusySolver(true);
    setWhisperNotice(null);
    try {
      await resetSandboxScenario(sandboxId);
      await refreshWorkspace();
      setSelectedArtworkId("art-001");
      setWheelchairVisitorX(2720);
      setStandingVisitorX(6350);
    } finally {
      setIsBusySolver(false);
    }
  };

  const handleHangVaultArtwork = async (art: {
    id: string;
    width_mm: number;
    height_mm: number;
    title: string;
  }) => {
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
        setActiveSpace("room");
        showWhisper(
          `Hung ${formatCatalogueNo(art.id)} (${art.title}) in an open alcove with 6 inches of breathing room.`
        );
        return;
      }
    }

    showWhisper(
      "The North Wall alcoves are currently full — harmonize the room first to open fresh wall space."
    );
    setActiveSpace("room");
  };

  // Judge Stress-Test Helpers
  const handleTestHaloCollision = async () => {
    setActiveSpace("room");
    const target =
      parsedPlacements.find((p) => p.artwork_id === "art-002") ??
      parsedPlacements[0];
    const neighbor =
      parsedPlacements.find((p) => p.artwork_id === "art-003") ??
      parsedPlacements[1];
    if (!target || !neighbor) return;

    setSelectedArtworkId(target.artwork_id);
    const w = target.x1 - target.x0;
    const h = target.y1 - target.y0;
    const collidingX0 = neighbor.x0 - w - 40;
    await handleCommitPlacement(
      target.id,
      collidingX0,
      collidingX0 + w,
      neighbor.y0,
      neighbor.y0 + h
    );
  };

  const handleTestLoanConflict = async () => {
    const res = await mountVaultArtworkToWall(
      sandboxId,
      { id: "art-015", width_mm: 480, height_mm: 500 },
      1660,
      1690
    );
    if (!res.ok) {
      showWhisper(
        "Loan Schedule Protected: No. 15 is already promised to the East Paper Alcove during overlapping exhibition dates."
      );
    }
  };

  const handleTestForgedCoiVote = async () => {
    if (activePersona !== "juror") {
      await handleSelectPersona("juror");
    }
    const res = await submitBlindJuryBallot({
      artworkId: "art-013",
      stars: 5,
      blindNote: "Direct API ballot attempt on studio-connected work",
    });
    if (!res.ok) {
      showWhisper(
        "Fairness Shield Held: The database declined a ballot on stepped-aside No. 13 due to Dr. Lin's shared studio tie."
      );
    }
  };

  const eligibleJuryCount = useMemo(
    () =>
      artworks.filter((a) => a.id <= "art-014" || a.id.startsWith("art-sub-"))
        .length,
    [artworks]
  );

  const hasRecentConflict = Boolean(wireLogs[0]?.isConflict);

  return (
    <div className="min-h-screen flex flex-col">
      <StudioHeader
        theme={theme}
        onToggleTheme={handleToggleTheme}
        activePersona={activePersona}
        customUser={customUser}
        isSwitchingPersona={isSwitchingPersona}
        onSelectPersona={(p) => void handleSelectPersona(p)}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        isLiveAws={isLiveAws}
        wireCount={wireLogs.length}
        hasRecentConflict={hasRecentConflict}
        onOpenProofDrawer={() => setIsProofDrawerOpen(true)}
        onGoToStory={() => {
          setIsPlacardOpen(false);
          setActiveSpace("foyer");
        }}
      />

      {/* ACTIVE STUDIO SPACE STAGE */}
      <main className="no-print flex-1 flex flex-col">
        {activeSpace === "foyer" && (
          <ExhibitionFoyerSpace
            artworksById={artworksById}
            placements={parsedPlacements}
            spotlights={spotlights}
            luxIssueCount={roomHealth.luxIssues}
            heightIssueCount={roomHealth.heightIssues}
            isLiveAws={isLiveAws}
            onEnterSpace={(sp) => setActiveSpace(sp)}
            onEnterBlindSalonAsJuror={() => {
              void handleSelectPersona("juror");
              setActiveSpace("jury");
            }}
            onOpenProofDrawer={() => setIsProofDrawerOpen(true)}
          />
        )}

        {activeSpace === "room" && (
          <div className="flex-1 max-w-[1640px] w-full mx-auto px-3 sm:px-6 pt-3 pb-24 flex flex-col justify-between gap-3">
            <GalleryRoomSpace
              artworksById={artworksById}
              placements={parsedPlacements}
              spotlights={spotlights}
              selectedArtworkId={selectedArtwork?.id ?? "art-001"}
              isHarmonizing={isHarmonizing}
              isBusySolver={isBusySolver}
              activePersona={activePersona}
              reboundInfo={reboundInfo}
              wheelchairVisitorX={wheelchairVisitorX}
              standingVisitorX={standingVisitorX}
              onChangeWheelchairVisitorX={setWheelchairVisitorX}
              onChangeStandingVisitorX={setStandingVisitorX}
              onSelectArtworkOnWall={(artId, openDrawer) => {
                setSelectedArtworkId(artId);
                if (openDrawer) setIsPlacardOpen(true);
              }}
              onOpenVisitorPov={(artId, mode) => {
                setSelectedArtworkId(artId);
                setPovState({ open: true, mode });
              }}
              onCommitPlacement={handleCommitPlacement}
              onUpdateSpotlightLocal={handleUpdateSpotlightLocal}
              onCommitSpotlight={handleCommitSpotlight}
              onHarmonizeRoom={() => void handleHarmonizeRoom()}
              onQuickFixArtwork={(artId) => void handleQuickFixArtwork(artId)}
              onResetRoom={() => void handleResetRoom()}
            />

            <CuratorialCompanionPill
              activePersona={activePersona}
              luxIssueCount={roomHealth.luxIssues}
              heightIssueCount={roomHealth.heightIssues}
              isBusySolver={isBusySolver}
              whisperNotice={whisperNotice}
              onClearWhisper={() => setWhisperNotice(null)}
              onHarmonizeRoom={() => void handleHarmonizeRoom()}
              onEnterBlindSalon={() => {
                void handleSelectPersona("juror");
                setActiveSpace("jury");
              }}
              onOpenVisitorPov={() => {
                setSelectedArtworkId("art-001");
                setPovState({ open: true, mode: "wheelchair" });
              }}
              onResetHang={() => void handleResetRoom()}
              onOpenProofDrawer={() => setIsProofDrawerOpen(true)}
            />
          </div>
        )}

        {activeSpace === "jury" && (
          <BlindJurySpace
            artworks={artworks}
            selectedArtworkId={selectedArtwork?.id ?? "art-001"}
            onSelectArtworkId={setSelectedArtworkId}
            activePersona={activePersona}
            onSwitchToJurorLens={() => void handleSelectPersona("juror")}
            coiEdges={coiEdges}
            coiClosure={coiClosure}
            ballots={ballots}
            onRefreshWorkspace={refreshWorkspace}
            onOpenProofDrawer={() => setIsProofDrawerOpen(true)}
          />
        )}

        {activeSpace === "vault" && (
          <ArtVaultSpace
            artworks={artworks}
            placements={parsedPlacements}
            selectedArtworkId={selectedArtwork?.id ?? "art-001"}
            onSelectAnchorId={setSelectedArtworkId}
            onHangArtworkAndVisitRoom={handleHangVaultArtwork}
            onJumpToRoomArtwork={(id) => {
              setSelectedArtworkId(id);
              setActiveSpace("room");
              setIsPlacardOpen(true);
            }}
            onOpenSubmissionDrawer={() => setIsSubmissionOpen(true)}
            onTestLoanOverlapGuard={async () => {
              await handleTestLoanConflict();
              setIsProofDrawerOpen(true);
            }}
          />
        )}

        {activeSpace === "install" && (
          <InstallAndValueSpace
            artworksById={artworksById}
            placements={parsedPlacements}
            spotlights={spotlights}
            selectedArtworkId={selectedArtwork?.id ?? "art-001"}
            onSelectArtworkId={setSelectedArtworkId}
            onPrintBlueprint={() => window.print()}
            onOpenProofDrawer={() => setIsProofDrawerOpen(true)}
          />
        )}
      </main>

      {/* Tactile Floating 4-Space Bottom Studio Dock */}
      <StudioDock
        activeSpace={activeSpace}
        onSelectSpace={(sp) => {
          setActiveSpace(sp);
          if (sp !== "room") setIsPlacardOpen(false);
        }}
        roomAttentionCount={roomHealth.totalAttention}
        eligibleJuryCount={eligibleJuryCount}
      />

      {/* Slide-Over Curatorial Placard & Interactive Paper-Fade Time-Lapse */}
      <ArtworkCompanionDrawer
        isOpen={isPlacardOpen && activeSpace === "room"}
        artwork={selectedArtwork}
        placement={selectedPlacement}
        diagnostics={selectedDiagnostics}
        activePersona={activePersona}
        onClose={() => setIsPlacardOpen(false)}
        onQuickFixArtwork={(id) => void handleQuickFixArtwork(id)}
        onOpenVisitorPov={(id, mode) => {
          setSelectedArtworkId(id);
          setPovState({ open: true, mode });
        }}
        onOpenProofDrawer={() => setIsProofDrawerOpen(true)}
      />

      {/* First-Person Visitor Sightline & Specular Glass Glare Simulator */}
      <VisitorPovModal
        isOpen={povState.open}
        initialMode={povState.mode}
        artwork={selectedArtwork}
        placement={selectedPlacement}
        diagnostics={selectedDiagnostics}
        onClose={() => setPovState((s) => ({ ...s, open: false }))}
        onHarmonizeArtwork={(id) => void handleQuickFixArtwork(id)}
      />

      {/* Open-Call Artist Intake Companion Drawer */}
      <ArtistSubmissionDrawer
        isOpen={isSubmissionOpen}
        activePersona={activePersona}
        onClose={() => setIsSubmissionOpen(false)}
        onSubmitted={async (newId) => {
          await refreshWorkspace();
          setSelectedArtworkId(newId);
        }}
        onSwitchToJurorToVerifySeal={() => {
          void handleSelectPersona("juror");
          setActiveSpace("jury");
        }}
        onSwitchToArtistMaya={() => void handleSelectPersona("artist")}
      />

      {/* On-Demand Live AWS PostgreSQL 17 & RLS Ledger Drawer */}
      <DatabaseProofDrawer
        isOpen={isProofDrawerOpen}
        onClose={() => setIsProofDrawerOpen(false)}
        isLiveAws={isLiveAws}
        isBackendConfigured={isBackendConfigured}
        sandboxId={sandboxId}
        activePersona={activePersona}
        wireLogs={wireLogs}
        onRefreshWorkspace={refreshWorkspace}
        onTestHaloCollision={handleTestHaloCollision}
        onTestLoanConflict={handleTestLoanConflict}
        onTestForgedCoiVote={handleTestForgedCoiVote}
      />

      {/* Managed Better Auth Account Modal */}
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

      {/* Landscape 1-Page Crew Installation Print Work Order */}
      <PrintBlueprintSheet
        placements={parsedPlacements}
        artworksById={artworksById}
        diagnosticsByPlacement={diagnosticsByPlacement}
        spotlights={spotlights}
        sandboxId={sandboxId}
      />
    </div>
  );
}
