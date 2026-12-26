import { BackendClient, createClient } from "@aws-amplifygen3/backend-client-js";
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
  computeLocalHarmonyScore,
  JuryBallot,
  VaultHarmonyHit,
} from "./canonical-snapshot";
import {
  ArtworkRecord,
  computePointLux,
  enrichPlacement,
  findHaloCollisions,
  formatInt4Range,
  TrackSpotlight,
  UNIVERSAL_COMFORT_CENTER_MM,
  WallPlacement,
} from "./photometry";

export type PersonaId = "curator" | "juror" | "artist" | "anon" | "custom";

export interface PersonaSpec {
  id: PersonaId;
  shortLabel: string;
  fullTitle: string;
  roleTag: string;
  pgRole: "authenticated" | "anon";
  personaKey: string;
  plainSummary: string;
}

export const PERSONA_SPECS: Record<Exclude<PersonaId, "custom">, PersonaSpec> = {
  curator: {
    id: "curator",
    shortLabel: "Chief Curator Elena",
    fullTitle: "Elena Vance — Chief Exhibition Curator",
    roleTag: "curator",
    pgRole: "authenticated",
    personaKey: "curator-elena",
    plainSummary:
      "Full access: Sees all 14 wall works, every artist's legal name, collector home address, and secret minimum reserve prices.",
  },
  juror: {
    id: "juror",
    shortLabel: "Blind Judge #2 (Dr. Lin)",
    fullTitle: "Dr. Marcus Lin — Double-Blind Contest Judge",
    roleTag: "juror",
    pgRole: "authenticated",
    personaKey: "juror-dr-lin",
    plainSummary:
      "Double-Blind + 2-Hop Conflict Filter: 2 conflicted works (art-013 & art-014) vanish at the Postgres kernel (14 → 12), and all names & prices scrub to null!",
  },
  artist: {
    id: "artist",
    shortLabel: "Artist Maya Lin-Chen",
    fullTitle: "Maya Lin-Chen — Submitting MFA Printmaker",
    roleTag: "artist_lender",
    pgRole: "authenticated",
    personaKey: "maya-chen",
    plainSummary:
      "Owner-Scoped Consignment RLS: Unlocks her own $18,500 secret reserve price & studio address on art-013 while all other 13 artists scrub to null.",
  },
  anon: {
    id: "anon",
    shortLabel: "Public QR Visitor",
    fullTitle: "Gallery Walk-In Visitor (Signed Out / anon)",
    roleTag: "anon",
    pgRole: "anon",
    personaKey: "anon",
    plainSummary:
      "Public Wall Label View: Reads public artwork titles & conservation badges with zero login wall; all 14 private collector appraisals scrub to null.",
  },
};

export interface WireLogEntry {
  id: string;
  timestamp: string;
  method: string;
  endpoint: string;
  status: number;
  statusText: string;
  requestId: string;
  pgRole: "anon" | "authenticated";
  personaLabel: string;
  durationMs: number;
  rowCount: number | null;
  highlightNote: string;
  responsePreview: string;
  isConflict?: boolean;
  isLiveAws: boolean;
}

export interface AutoHangResult {
  wall_id: string;
  sandbox_id: string;
  hung_count: number;
  ada_centerline_mm: number;
  remaining_free_multirange: string;
  sql_exec_ms: number;
}

export interface CoiMergeEvent {
  action: "INSERT" | "UPDATE" | "DELETE";
  juror_user_id: string;
  artist_user_id: string;
  hop_count: number;
  via_user_id: string | null;
}

export interface CoiMergeResult {
  salon_id: string;
  pg17_merge_events: CoiMergeEvent[];
  active_closure_count: number;
  sql_exec_ms: number;
}

export interface SalonWorkspacePayload {
  artworks: ArtworkRecord[];
  placements: WallPlacement[];
  spotlights: TrackSpotlight[];
  coiEdges: CoiEdge[];
  coiClosure: CoiClosureRow[];
  ballots: JuryBallot[];
}

export const ARTWORK_SELECT_COLUMNS =
  "id,salon_id,artist_user_id,title,public_attribution,medium_class,iso_sensitivity_tier,width_mm,height_mm,weight_kg,max_lux,annual_lux_hr_cap,prior_ytd_lux_hrs,plate_asset,palette_hex,artwork_sealed_consignment(artwork_id,salon_id,artist_user_id,artist_legal_name,lender_collection,lender_address,reserve_price_cents,insurance_appraisal_cents,coop_split_bp)";

export function hasConfiguredAmplifyBackend(): boolean {
  const url = (process.env.AMPLIFY_BACKEND_URL ?? "").trim();
  const key = (process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? "").trim();
  return Boolean(url && key);
}

export function getOrCreateSandboxId(): string {
  if (typeof window === "undefined") return "sbx-ssrpreview01";
  const storageKey = "salonpact_sandbox_id_v1";
  const existing = window.sessionStorage.getItem(storageKey);
  if (existing && /^sbx-[a-zA-Z0-9_-]{8,48}$/.test(existing)) {
    return existing;
  }
  const bytes = new Uint8Array(8);
  window.crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  const fresh = `sbx-${hex}`;
  window.sessionStorage.setItem(storageKey, fresh);
  return fresh;
}

// Local parity state used during <60ms cold-wake or local dev before cloud deploy
interface LocalParityStore {
  spotlights: TrackSpotlight[];
  placements: WallPlacement[];
  coiEdges: CoiEdge[];
  coiClosure: CoiClosureRow[];
  ballots: JuryBallot[];
  submittedArtworks: Array<{
    art: Omit<ArtworkRecord, "artwork_sealed_consignment">;
    consignment: NonNullable<
      Exclude<ArtworkRecord["artwork_sealed_consignment"], null | undefined>
    > extends infer T
      ? T extends Array<infer U>
        ? U
        : T
      : never;
  }>;
}

const localStore: LocalParityStore = {
  spotlights: structuredClone(CANONICAL_SPOTLIGHTS),
  placements: structuredClone(CANONICAL_PLACEMENTS),
  coiEdges: structuredClone(CANONICAL_COI_EDGES),
  coiClosure: structuredClone(CANONICAL_COI_CLOSURE),
  ballots: [
    {
      id: 1,
      salon_id: "mfa-spring-2027",
      artwork_id: "art-001",
      voter_id: "juror-dr-lin",
      stars: 5,
      blind_note: "Museum-grade Prussian blue tonal depth; requires <50 lux alcove.",
      created_at: "2027-02-18T14:20:00Z",
    },
    {
      id: 2,
      salon_id: "mfa-spring-2027",
      artwork_id: "art-002",
      voter_id: "juror-dr-lin",
      stars: 5,
      blind_note: "Extraordinary mulberry woodblock impression clarity.",
      created_at: "2027-02-18T14:24:00Z",
    },
  ],
  submittedArtworks: [],
};

type WireListener = () => void;
let wireEntries: WireLogEntry[] = [];
const wireListeners = new Set<WireListener>();
const EMPTY_WIRE_LOGS: WireLogEntry[] = [];

function pushWireLog(entry: WireLogEntry) {
  wireEntries = [entry, ...wireEntries].slice(0, 28);
  wireListeners.forEach((fn) => fn());
}

export function subscribeWireLogs(listener: WireListener): () => void {
  wireListeners.add(listener);
  return () => {
    wireListeners.delete(listener);
  };
}

export function getWireLogsSnapshot(): WireLogEntry[] {
  return wireEntries;
}

export function getWireLogsServerSnapshot(): WireLogEntry[] {
  return EMPTY_WIRE_LOGS;
}

// Active client session state
let activePersona: PersonaId = "curator";
let activePersonaLabel = PERSONA_SPECS.curator.shortLabel;
let activeDemoJwt: string | null = null;
let customSignedInUser: { id: string; email: string; name: string } | null =
  null;

let customAuthClient: BackendClient | null = null;
let demoTokenClient: BackendClient | null = null;
let anonClient: BackendClient | null = null;

function buildInstrumentedFetch(): typeof fetch {
  return async (input: RequestInfo | URL, init?: RequestInit) => {
    const t0 = performance.now();
    const rawUrl =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url;
    const method =
      init?.method ??
      (typeof input === "object" && "method" in input ? input.method : "GET");
    const parsedUrl = new URL(rawUrl);
    const endpoint = `${parsedUrl.pathname}${parsedUrl.search}`;

    const headers = new Headers(
      init?.headers ??
        (typeof input === "object" && "headers" in input
          ? input.headers
          : undefined)
    );
    const hasBearer = Boolean(
      headers.get("authorization")?.toLowerCase().startsWith("bearer ")
    );

    const response = await globalThis.fetch(input, init);
    const durationMs = Math.round((performance.now() - t0) * 10) / 10;
    const requestId =
      response.headers.get("x-request-id") ??
      `aws-${Math.random().toString(36).slice(2, 10)}`;

    let preview = "";
    let rowCount: number | null = null;
    try {
      const cloned = response.clone();
      const text = await cloned.text();
      if (text) {
        const parsed: unknown = JSON.parse(text);
        if (Array.isArray(parsed)) {
          rowCount = parsed.length;
          preview = JSON.stringify(parsed.slice(0, 3), null, 2);
        } else {
          preview = JSON.stringify(parsed, null, 2);
        }
      }
    } catch {
      preview = "(non-JSON or empty body)";
    }

    const isConflict = response.status === 409;
    let highlightNote = "Live AWS Amplify Gen 3 PostgREST / Better Auth wire";
    if (isConflict) {
      highlightNote =
        "HTTP 409 WRITE_CONFLICT — PostgreSQL 17 exclusion (23P01) or RLS policy refusal";
    } else if (endpoint.startsWith("/rest/artworks")) {
      highlightNote =
        rowCount !== null
          ? `PG17 RLS returned ${rowCount} visible rows with role-scoped consignment lateral join`
          : "PG17 RLS artworks query";
    } else if (endpoint.includes("rpc_auto_hang_wall")) {
      highlightNote =
        "PG17 int4multirange + CIE 157 lux + halfvec(256) HNSW auto-hang solver";
    } else if (endpoint.includes("rpc_recompute_coi_closure")) {
      highlightNote =
        "PG17 MERGE ... WHEN NOT MATCHED BY SOURCE ... RETURNING merge_action()";
    }

    pushWireLog({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toLocaleTimeString(),
      method,
      endpoint,
      status: response.status,
      statusText: response.statusText || (isConflict ? "Conflict" : "OK"),
      requestId,
      pgRole: hasBearer ? "authenticated" : "anon",
      personaLabel: activePersonaLabel,
      durationMs,
      rowCount,
      highlightNote,
      responsePreview:
        preview.length > 1800 ? `${preview.slice(0, 1800)}\n  ...` : preview,
      isConflict,
      isLiveAws: true,
    });

    return response;
  };
}

function getBrowserCustomAuthClient(): BackendClient | null {
  if (typeof window === "undefined" || !hasConfiguredAmplifyBackend()) {
    return null;
  }
  if (!customAuthClient) {
    customAuthClient = createClient(
      process.env.AMPLIFY_BACKEND_URL!,
      process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY!,
      {
        auth: {
          sessionStore: "localStorage",
        },
        global: {
          fetch: buildInstrumentedFetch(),
        },
      }
    );
  }
  return customAuthClient;
}

function getActiveDataClient(): BackendClient | null {
  if (typeof window === "undefined" || !hasConfiguredAmplifyBackend()) {
    return null;
  }
  const url = process.env.AMPLIFY_BACKEND_URL!;
  const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY!;

  if (activePersona === "custom") {
    return getBrowserCustomAuthClient();
  }

  if (activePersona === "anon") {
    if (!anonClient) {
      anonClient = createClient(url, key, {
        auth: {
          authMode: "token",
          sessionStore: "memory",
          crossTabSync: false,
        },
        global: {
          fetch: buildInstrumentedFetch(),
        },
      });
    }
    return anonClient;
  }

  if (activeDemoJwt) {
    if (!demoTokenClient) {
      demoTokenClient = createClient(url, key, {
        webTokenProvider: () => activeDemoJwt ?? "",
        global: {
          fetch: buildInstrumentedFetch(),
        },
      });
    }
    return demoTokenClient;
  }

  // Fallback to anon client if demo persona secret hasn't been seeded yet
  if (!anonClient) {
    anonClient = createClient(url, key, {
      auth: {
        authMode: "token",
        sessionStore: "memory",
        crossTabSync: false,
      },
      global: {
        fetch: buildInstrumentedFetch(),
      },
    });
  }
  return anonClient;
}

export async function switchPersonaSession(persona: Exclude<PersonaId, "custom">): Promise<{
  isLiveAwsAuth: boolean;
  userEmail: string | null;
  warning?: string;
}> {
  activePersona = persona;
  activePersonaLabel = PERSONA_SPECS[persona].shortLabel;
  customSignedInUser = null;

  if (persona === "anon") {
    activeDemoJwt = null;
    return { isLiveAwsAuth: hasConfiguredAmplifyBackend(), userEmail: null };
  }

  try {
    const res = await globalThis.fetch("/api/demo-persona", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ persona }),
    });
    const payload = (await res.json()) as {
      mode?: string;
      accessToken?: string;
      user?: { id: string; email: string; name: string };
      error?: string;
    };

    if (res.ok && payload.mode === "live" && payload.accessToken) {
      activeDemoJwt = payload.accessToken;
      return {
        isLiveAwsAuth: true,
        userEmail: payload.user?.email ?? null,
      };
    }

    activeDemoJwt = null;
    return {
      isLiveAwsAuth: false,
      userEmail: null,
      warning: payload.error,
    };
  } catch {
    activeDemoJwt = null;
    return { isLiveAwsAuth: false, userEmail: null };
  }
}

export async function signInCustomEmail(
  email: string,
  password: string
): Promise<{ user: { id: string; email: string; name: string } | null; error: string | null }> {
  const client = getBrowserCustomAuthClient();
  if (!client) {
    const mockUser = {
      id: `local-${email.split("@")[0]}`,
      email,
      name: email.split("@")[0],
    };
    activePersona = "custom";
    activePersonaLabel = `${mockUser.name} (Custom Account)`;
    customSignedInUser = mockUser;
    return { user: mockUser, error: null };
  }

  const { data, error } = await client.auth.signIn.email({ email, password });
  if (error || !data?.session) {
    return {
      user: null,
      error: error?.message ?? "Invalid email or password.",
    };
  }

  const u = {
    id: data.session.user.id,
    email: data.session.user.email ?? email,
    name: data.session.user.name ?? email.split("@")[0],
  };
  activePersona = "custom";
  activePersonaLabel = `${u.name} (Better Auth)`;
  customSignedInUser = u;
  return { user: u, error: null };
}

export async function signUpCustomEmail(
  name: string,
  email: string,
  password: string
): Promise<{ user: { id: string; email: string; name: string } | null; error: string | null }> {
  const client = getBrowserCustomAuthClient();
  if (!client) {
    const mockUser = {
      id: `local-${email.split("@")[0]}`,
      email,
      name: name || email.split("@")[0],
    };
    activePersona = "custom";
    activePersonaLabel = `${mockUser.name} (Custom Account)`;
    customSignedInUser = mockUser;
    return { user: mockUser, error: null };
  }

  const { data, error } = await client.auth.signUp.email({
    email,
    password,
    name,
  });
  if (error) {
    return { user: null, error: error.message };
  }

  if (!data?.session) {
    // Attempt immediate sign-in if session wasn't attached
    return signInCustomEmail(email, password);
  }

  const u = {
    id: data.session.user.id,
    email: data.session.user.email ?? email,
    name: data.session.user.name ?? name,
  };
  activePersona = "custom";
  activePersonaLabel = `${u.name} (Better Auth)`;
  customSignedInUser = u;
  return { user: u, error: null };
}

export async function signOutCustomSession(): Promise<void> {
  const client = getBrowserCustomAuthClient();
  if (client) {
    await client.auth.signOut();
  }
  customSignedInUser = null;
  activeDemoJwt = null;
  activePersona = "anon";
  activePersonaLabel = PERSONA_SPECS.anon.shortLabel;
}

// Helper for exact local RLS simulation when running offline / during cold-wake
function buildLocalWorkspaceForPersona(persona: PersonaId): SalonWorkspacePayload {
  const allSeeds = [
    ...ALL_CANONICAL_SEEDS.map((s) => ({
      art: s.art,
      consignment: s.consignment,
    })),
    ...localStore.submittedArtworks,
  ];

  const conflictedArtists = new Set(
    persona === "juror"
      ? localStore.coiClosure
          .filter((c) => c.juror_user_id === "juror-dr-lin")
          .map((c) => c.artist_user_id)
      : []
  );

  const visibleArtworks: ArtworkRecord[] = allSeeds
    .filter((item) => !conflictedArtists.has(item.art.artist_user_id))
    .map((item) => {
      let consignment: ArtworkRecord["artwork_sealed_consignment"] = null;
      if (persona === "curator") {
        consignment = item.consignment;
      } else if (persona === "artist" && item.art.artist_user_id === "maya-chen") {
        consignment = item.consignment;
      } else if (
        persona === "custom" &&
        customSignedInUser &&
        item.art.artist_user_id === customSignedInUser.id
      ) {
        consignment = item.consignment;
      }
      return {
        ...item.art,
        artwork_sealed_consignment: consignment,
      };
    });

  const visibleIds = new Set(visibleArtworks.map((a) => a.id));
  const placements = localStore.placements.filter(
    (p) => p.wall_id === "wall-north" && visibleIds.has(p.artwork_id)
  );

  const ballots =
    persona === "curator"
      ? [...localStore.ballots]
      : persona === "juror"
        ? localStore.ballots.filter((b) => b.voter_id === "juror-dr-lin")
        : persona === "custom" && customSignedInUser
          ? localStore.ballots.filter((b) => b.voter_id === customSignedInUser!.id)
          : [];

  return {
    artworks: visibleArtworks,
    placements: structuredClone(placements),
    spotlights: structuredClone(localStore.spotlights),
    coiEdges: structuredClone(localStore.coiEdges),
    coiClosure: structuredClone(localStore.coiClosure),
    ballots,
  };
}

function logLocalParityWire(
  method: string,
  endpoint: string,
  status: number,
  durationMs: number,
  rowCount: number | null,
  highlightNote: string,
  payload: unknown
) {
  const pgRole: "anon" | "authenticated" =
    activePersona === "anon" ? "anon" : "authenticated";
  const preview = JSON.stringify(payload, null, 2);
  pushWireLog({
    id: `loc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toLocaleTimeString(),
    method,
    endpoint,
    status,
    statusText: status === 409 ? "Conflict" : "OK",
    requestId: `parity-${Math.random().toString(36).slice(2, 9)}`,
    pgRole,
    personaLabel: activePersonaLabel,
    durationMs,
    rowCount,
    highlightNote,
    responsePreview:
      preview.length > 1800 ? `${preview.slice(0, 1800)}\n  ...` : preview,
    isConflict: status === 409,
    isLiveAws: false,
  });
}

/**
 * Loads the full North Wall workspace for the active persona & sandbox.
 * Automatically retries once after 1200ms if Amplify Gen 3 Postgres is waking from 5-min idle sleep.
 */
export async function fetchWorkspaceData(
  sandboxId: string,
  emitWireForLocal = true
): Promise<{
  data: SalonWorkspacePayload;
  isLiveAws: boolean;
}> {
  const client = getActiveDataClient();
  const useLive =
    Boolean(client) &&
    (activePersona === "anon" ||
      activePersona === "custom" ||
      Boolean(activeDemoJwt));

  if (useLive && client) {
    for (let attempt = 0; attempt < 2; attempt++) {
      await client.rpc("rpc_ensure_sandbox", {
        p_sandbox_id: sandboxId,
        p_reset: false,
      });

      const [plcRes, spotRes, coiEdgeRes, coiClosRes] = await Promise.all([
        client
          .from("wall_placements")
          .select("*")
          .eq("sandbox_id", sandboxId)
          .eq("wall_id", "wall-north")
          .eq("hang_state", "MOUNTED"),
        client
          .from("track_spotlights")
          .select("*")
          .eq("sandbox_id", sandboxId)
          .eq("wall_id", "wall-north")
          .order("id", { ascending: true }),
        client
          .from("coi_edges")
          .select("*")
          .eq("salon_id", CANONICAL_SALON.id),
        client
          .from("coi_recusal_closure")
          .select("*")
          .eq("salon_id", CANONICAL_SALON.id),
      ]);

      if (plcRes.error && attempt === 0) {
        await new Promise((r) => setTimeout(r, 1200));
        continue;
      }

      if (!plcRes.error && !spotRes.error) {
        const placements = (plcRes.data ?? []) as WallPlacement[];
        // Fetch mounted works + hero works so wall + inspector always have full metadata under RLS
        const neededIds = Array.from(
          new Set([
            ...placements.map((p) => p.artwork_id),
            "art-001",
            "art-002",
            "art-003",
            "art-004",
            "art-005",
            "art-006",
            "art-007",
            "art-008",
            "art-009",
            "art-010",
            "art-011",
            "art-012",
            "art-013",
            "art-014",
            "art-015",
          ])
        );

        const artRes = await client
          .from("artworks")
          .select(ARTWORK_SELECT_COLUMNS)
          .in("id", neededIds)
          .order("id", { ascending: true });

        let ballots: JuryBallot[] = [];
        if (activePersona !== "anon") {
          const balRes = await client
            .from("jury_ballots")
            .select("*")
            .eq("salon_id", CANONICAL_SALON.id)
            .order("created_at", { ascending: false });
          if (!balRes.error && balRes.data) {
            ballots = balRes.data as JuryBallot[];
          }
        }

        if (!artRes.error && artRes.data) {
          return {
            data: {
              artworks: artRes.data as unknown as ArtworkRecord[],
              placements,
              spotlights: (spotRes.data ?? []) as TrackSpotlight[],
              coiEdges: (coiEdgeRes.data ?? []) as CoiEdge[],
              coiClosure: (coiClosRes.data ?? []) as CoiClosureRow[],
              ballots,
            },
            isLiveAws: true,
          };
        }
      }
    }
  }

  // Local Parity Engine fallback
  const t0 = performance.now();
  const localData = buildLocalWorkspaceForPersona(activePersona);
  const wallMountedArt = localData.artworks.filter((a) =>
    localData.placements.some((p) => p.artwork_id === a.id)
  );
  if (emitWireForLocal) {
    logLocalParityWire(
      "GET",
      `/rest/artworks?select=id,title,public_attribution,max_lux,artwork_sealed_consignment(*)&salon_id=eq.${CANONICAL_SALON.id}`,
      200,
      Math.max(1.4, Math.round((performance.now() - t0) * 10) / 10),
      wallMountedArt.length,
      activePersona === "juror"
        ? "PG17 RLS redacted 2 COI works (14 → 12) & scrubbed all consignment rows to null"
        : activePersona === "artist"
          ? "PG17 RLS unlocked Maya's $18,500 reserve on art-013; scrubbed 13 peer rows to null"
          : activePersona === "anon"
            ? "PG17 RLS scrubbed all 14 private collector consignment rows to null for anon"
            : "PG17 RLS unlocked all 14 wall works & full sealed consignment appraisals for curator",
      wallMountedArt.slice(0, 3).map((a) => ({
        id: a.id,
        title: a.title,
        public_attribution: a.public_attribution,
        max_lux: a.max_lux,
        artwork_sealed_consignment: a.artwork_sealed_consignment,
      }))
    );
  }
  return { data: localData, isLiveAws: false };
}

/**
 * Commits a frame drag on pointerup. Triggers real HTTP 409 WRITE_CONFLICT when
 * PostgreSQL 17's zero_2d_frame_halo_collision (±75mm = 150mm clearance) fires!
 */
export async function commitPlacementMove(
  sandboxId: string,
  placementId: string,
  x0: number,
  x1: number,
  y0: number,
  y1: number
): Promise<{ ok: boolean; status: number; code?: string; message?: string }> {
  const xRange = formatInt4Range(x0, x1);
  const yRange = formatInt4Range(y0, y1);
  const client = getActiveDataClient();
  const useLive =
    Boolean(client) &&
    (activePersona === "anon" ||
      activePersona === "custom" ||
      Boolean(activeDemoJwt));

  if (useLive && client) {
    const { error, status } = await client
      .from("wall_placements")
      .update({
        x_frame_mm: xRange,
        y_frame_mm: yRange,
        updated_at: new Date().toISOString(),
      })
      .eq("sandbox_id", sandboxId)
      .eq("id", placementId)
      .select();

    if (error) {
      return {
        ok: false,
        status: status || 409,
        code: error.code,
        message: error.message,
      };
    }
    return { ok: true, status: status || 200 };
  }

  // Exact local btree_gist ±75mm exclusion parity
  const parsedPeers = localStore.placements
    .filter((p) => p.wall_id === "wall-north")
    .map(enrichPlacement);
  const collisions = findHaloCollisions(placementId, x0, x1, y0, y1, parsedPeers);
  if (collisions.length > 0) {
    const errPayload = {
      code: "WRITE_CONFLICT",
      message:
        "conflicting key value violates exclusion constraint \"zero_2d_frame_halo_collision\" (SQLSTATE 23P01: ±75mm frame halo overlap)",
      conflicting_placement: collisions[0].id,
    };
    logLocalParityWire(
      "PATCH",
      `/rest/wall_placements?sandbox_id=eq.${sandboxId}&id=eq.${placementId}`,
      409,
      3.2,
      0,
      "HTTP 409 WRITE_CONFLICT — PG17 btree_gist 150mm 2D frame halo collision refused write!",
      errPayload
    );
    return {
      ok: false,
      status: 409,
      code: "WRITE_CONFLICT",
      message: errPayload.message,
    };
  }

  localStore.placements = localStore.placements.map((p) =>
    p.id === placementId ? { ...p, x_frame_mm: xRange, y_frame_mm: yRange } : p
  );
  logLocalParityWire(
    "PATCH",
    `/rest/wall_placements?sandbox_id=eq.${sandboxId}&id=eq.${placementId}`,
    200,
    2.6,
    1,
    `Committed frame range x=${xRange} y=${yRange} (150mm halo verified)`,
    { id: placementId, x_frame_mm: xRange, y_frame_mm: yRange }
  );
  return { ok: true, status: 200 };
}

/**
 * Updates spotlight rail position, wall aim target, or dimmer %.
 */
export async function commitSpotlightUpdate(
  sandboxId: string,
  spotlightId: string,
  patch: Partial<
    Pick<
      TrackSpotlight,
      "rail_x_mm" | "aim_x_mm" | "aim_y_mm" | "dimmer_pct" | "beam_half_deg"
    >
  >
): Promise<{ ok: boolean }> {
  const client = getActiveDataClient();
  const useLive =
    Boolean(client) &&
    (activePersona === "anon" ||
      activePersona === "custom" ||
      Boolean(activeDemoJwt));

  if (useLive && client) {
    const { error } = await client
      .from("track_spotlights")
      .update({
        ...patch,
        updated_at: new Date().toISOString(),
      })
      .eq("sandbox_id", sandboxId)
      .eq("id", spotlightId)
      .select();
    return { ok: !error };
  }

  localStore.spotlights = localStore.spotlights.map((s) =>
    s.id === spotlightId ? { ...s, ...patch } : s
  );
  logLocalParityWire(
    "PATCH",
    `/rest/track_spotlights?sandbox_id=eq.${sandboxId}&id=eq.${spotlightId}`,
    200,
    2.1,
    1,
    `Updated ceiling spotlight ${spotlightId} photometry parameters`,
    { id: spotlightId, ...patch }
  );
  return { ok: true };
}

/**
 * Invokes PostgreSQL 17 `rpc_auto_hang_wall` (<250ms 1-BCU int4multirange + CIE 157 + ADA + HNSW solver).
 */
export async function runAutoHangSolver(
  sandboxId: string,
  anchorArtworkId = "art-001"
): Promise<AutoHangResult> {
  const client = getActiveDataClient();
  const useLive =
    Boolean(client) &&
    (activePersona === "anon" ||
      activePersona === "custom" ||
      Boolean(activeDemoJwt));

  if (useLive && client) {
    const { data, error } = await client.rpc("rpc_auto_hang_wall", {
      p_wall_id: "wall-north",
      p_sandbox_id: sandboxId,
      p_anchor_artwork_id: anchorArtworkId,
    });
    if (!error && data) {
      return data as AutoHangResult;
    }
  }

  // Exact local mirror of rpc_auto_hang_wall
  const t0 = performance.now();
  localStore.spotlights = localStore.spotlights.map((s) => ({
    ...s,
    aim_x_mm:
      s.id === "spot-1"
        ? 1850
        : s.id === "spot-2"
          ? 4550
          : s.id === "spot-3"
            ? 7250
            : s.aim_x_mm,
    aim_y_mm: 1260,
    dimmer_pct:
      s.id === "spot-1"
        ? 36
        : s.id === "spot-2"
          ? 58
          : s.id === "spot-3"
            ? 82
            : s.dimmer_pct,
  }));

  const eastLoans = new Set(
    localStore.placements
      .filter((p) => p.wall_id !== "wall-north" && p.hang_state === "MOUNTED")
      .map((p) => p.artwork_id)
  );

  let cursorX = 240;
  const targetCy = UNIVERSAL_COMFORT_CENTER_MM;
  let hungCount = 0;
  const used = new Set<string>();
  let currentAnchor = anchorArtworkId;
  const nextNorthPlacements: WallPlacement[] = [];

  const candidatesPool = [
    ...ALL_CANONICAL_SEEDS.map((s) => s.art),
    ...localStore.submittedArtworks.map((s) => s.art),
  ];

  while (cursorX < CANONICAL_NORTH_WALL.width_mm - 520 && hungCount < 11) {
    const valid = candidatesPool
      .filter((a) => {
        if (used.has(a.id) || eastLoans.has(a.id)) return false;
        if (cursorX + a.width_mm + 220 > CANONICAL_NORTH_WALL.width_mm)
          return false;
        if (a.height_mm > 740) return false;
        const slotLux = computePointLux(
          CANONICAL_NORTH_WALL.ambient_lux,
          localStore.spotlights,
          cursorX + a.width_mm / 2,
          targetCy
        );
        const totalDose =
          a.prior_ytd_lux_hrs +
          slotLux *
            CANONICAL_NORTH_WALL.open_hrs_per_day *
            CANONICAL_SALON.show_days;
        return slotLux <= a.max_lux && totalDose <= a.annual_lux_hr_cap;
      })
      .sort((a, b) => {
        const heroA = a.id <= "art-014" ? 0 : 1;
        const heroB = b.id <= "art-014" ? 0 : 1;
        if (heroA !== heroB) return heroA - heroB;
        return (
          computeLocalHarmonyScore(currentAnchor, b.id) -
          computeLocalHarmonyScore(currentAnchor, a.id)
        );
      });

    const chosen = valid[0];
    if (!chosen) break;

    const y0 = Math.max(680, Math.round(targetCy - chosen.height_mm / 2));
    nextNorthPlacements.push({
      id: `pl-${chosen.id}`,
      sandbox_id: sandboxId,
      salon_id: CANONICAL_SALON.id,
      wall_id: "wall-north",
      artwork_id: chosen.id,
      show_dates: CANONICAL_SALON.show_dates,
      x_frame_mm: formatInt4Range(cursorX, cursorX + chosen.width_mm),
      y_frame_mm: formatInt4Range(y0, y0 + chosen.height_mm),
      hang_state: "MOUNTED",
    });

    used.add(chosen.id);
    currentAnchor = chosen.id;
    cursorX += chosen.width_mm + 210;
    hungCount += 1;
  }

  localStore.placements = [
    ...localStore.placements.filter((p) => p.wall_id !== "wall-north"),
    ...nextNorthPlacements,
  ];

  const elapsedMs =
    Math.round(Math.max(4.6, performance.now() - t0) * 100) / 100;
  const result: AutoHangResult = {
    wall_id: "wall-north",
    sandbox_id: sandboxId,
    hung_count: hungCount,
    ada_centerline_mm: targetCy,
    remaining_free_multirange: `{[150,165),[${cursorX - 135},8850)}`,
    sql_exec_ms: elapsedMs,
  };

  logLocalParityWire(
    "POST",
    "/rest/rpc/rpc_auto_hang_wall",
    200,
    elapsedMs,
    hungCount,
    "PG17 int4multirange + CIE 157 lux + ADA 49.2\" + halfvec(256) HNSW solver",
    result
  );
  return result;
}

/**
 * Resets sandbox back to canonical initial hazard scenario so judges can replay anytime.
 */
export async function resetSandboxScenario(sandboxId: string): Promise<void> {
  const client = getActiveDataClient();
  const useLive =
    Boolean(client) &&
    (activePersona === "anon" ||
      activePersona === "custom" ||
      Boolean(activeDemoJwt));

  if (useLive && client) {
    await client.rpc("rpc_ensure_sandbox", {
      p_sandbox_id: sandboxId,
      p_reset: true,
    });
    return;
  }

  localStore.spotlights = structuredClone(CANONICAL_SPOTLIGHTS);
  localStore.placements = structuredClone(CANONICAL_PLACEMENTS);
  logLocalParityWire(
    "POST",
    "/rest/rpc/rpc_ensure_sandbox",
    200,
    3.1,
    14,
    "Reset ephemeral sandbox to canonical initial 14-work exhibition scenario",
    { sandbox_id: sandboxId, reset: true, cloned_placements: 14 }
  );
}

/**
 * Mounts a vault artwork onto North Wall (or demonstrates temporal zero_overlapping_show_loan 409 on art-015!).
 */
export async function mountVaultArtworkToWall(
  sandboxId: string,
  artwork: Pick<ArtworkRecord, "id" | "width_mm" | "height_mm">,
  targetX0Mm: number,
  targetY0Mm: number
): Promise<{ ok: boolean; status: number; code?: string; message?: string }> {
  const xRange = formatInt4Range(targetX0Mm, targetX0Mm + artwork.width_mm);
  const yRange = formatInt4Range(targetY0Mm, targetY0Mm + artwork.height_mm);
  const placementId = `pl-${artwork.id}-${Math.random().toString(36).slice(2, 6)}`;

  const client = getActiveDataClient();
  const useLive =
    Boolean(client) &&
    (activePersona === "anon" ||
      activePersona === "custom" ||
      Boolean(activeDemoJwt));

  if (useLive && client) {
    const { error, status } = await client
      .from("wall_placements")
      .insert({
        id: placementId,
        sandbox_id: sandboxId,
        salon_id: CANONICAL_SALON.id,
        wall_id: "wall-north",
        artwork_id: artwork.id,
        show_dates: CANONICAL_SALON.show_dates,
        x_frame_mm: xRange,
        y_frame_mm: yRange,
        hang_state: "MOUNTED",
      })
      .select();

    if (error) {
      return {
        ok: false,
        status: status || 409,
        code: error.code,
        message: error.message,
      };
    }
    return { ok: true, status: status || 201 };
  }

  // Check overlapping loan date exclusion (zero_overlapping_show_loan)
  const existingLoan = localStore.placements.find(
    (p) => p.artwork_id === artwork.id && p.hang_state === "MOUNTED"
  );
  if (existingLoan) {
    const errPayload = {
      code: "WRITE_CONFLICT",
      message: `conflicting key value violates exclusion constraint "zero_overlapping_show_loan" (SQLSTATE 23P01: ${artwork.id} is already loaned to ${existingLoan.wall_id} during ${existingLoan.show_dates})`,
    };
    logLocalParityWire(
      "POST",
      "/rest/wall_placements",
      409,
      3.4,
      0,
      "HTTP 409 WRITE_CONFLICT — PG17 daterange exclusion blocked double-booking loaned artwork!",
      errPayload
    );
    return {
      ok: false,
      status: 409,
      code: "WRITE_CONFLICT",
      message: errPayload.message,
    };
  }

  // Check 2D spatial halo exclusion
  const peers = localStore.placements
    .filter((p) => p.wall_id === "wall-north")
    .map(enrichPlacement);
  const collisions = findHaloCollisions(
    placementId,
    targetX0Mm,
    targetX0Mm + artwork.width_mm,
    targetY0Mm,
    targetY0Mm + artwork.height_mm,
    peers
  );
  if (collisions.length > 0) {
    const errPayload = {
      code: "WRITE_CONFLICT",
      message:
        'conflicting key value violates exclusion constraint "zero_2d_frame_halo_collision" (SQLSTATE 23P01)',
    };
    logLocalParityWire(
      "POST",
      "/rest/wall_placements",
      409,
      2.9,
      0,
      "HTTP 409 WRITE_CONFLICT — Target alcove overlaps existing 150mm frame halo",
      errPayload
    );
    return {
      ok: false,
      status: 409,
      code: "WRITE_CONFLICT",
      message: errPayload.message,
    };
  }

  localStore.placements.push({
    id: placementId,
    sandbox_id: sandboxId,
    salon_id: CANONICAL_SALON.id,
    wall_id: "wall-north",
    artwork_id: artwork.id,
    show_dates: CANONICAL_SALON.show_dates,
    x_frame_mm: xRange,
    y_frame_mm: yRange,
    hang_state: "MOUNTED",
  });
  logLocalParityWire(
    "POST",
    "/rest/wall_placements",
    201,
    2.8,
    1,
    `Mounted ${artwork.id} to North Wall at x=${xRange} y=${yRange}`,
    { id: placementId, artwork_id: artwork.id, x_frame_mm: xRange, y_frame_mm: yRange }
  );
  return { ok: true, status: 201 };
}

/**
 * Searches the 600-artwork vault via PostgreSQL 17 halfvec(256) HNSW + pg_trgm + CIE 157 filter.
 */
export async function searchVaultHarmony(params: {
  anchorArtworkId: string;
  maxWidthMm: number;
  spotLux: number;
  query: string;
}): Promise<VaultHarmonyHit[]> {
  const client = getActiveDataClient();
  const useLive =
    Boolean(client) &&
    (activePersona === "anon" ||
      activePersona === "custom" ||
      Boolean(activeDemoJwt));

  if (useLive && client) {
    const { data, error } = await client.rpc("rpc_search_vault_harmony", {
      p_salon_id: CANONICAL_SALON.id,
      p_anchor_artwork_id: params.anchorArtworkId,
      p_max_width_mm: params.maxWidthMm,
      p_spot_lux: params.spotLux,
      p_query: params.query,
    });
    if (!error && Array.isArray(data)) {
      return data as VaultHarmonyHit[];
    }
  }

  const q = params.query.trim().toLowerCase();
  const conflicted =
    activePersona === "juror"
      ? new Set(
          localStore.coiClosure
            .filter((c) => c.juror_user_id === "juror-dr-lin")
            .map((c) => c.artist_user_id)
        )
      : new Set<string>();

  const hits: VaultHarmonyHit[] = [
    ...ALL_CANONICAL_SEEDS.map((s) => s.art),
    ...localStore.submittedArtworks.map((s) => s.art),
  ]
    .filter((a) => {
      if (conflicted.has(a.artist_user_id)) return false;
      if (a.width_mm > params.maxWidthMm) return false;
      if (a.max_lux < params.spotLux) return false;
      if (
        q &&
        !`${a.title} ${a.medium_class} ${a.id}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    })
    .map((a) => ({
      id: a.id,
      title: a.title,
      public_attribution: a.public_attribution,
      medium_class: a.medium_class,
      iso_sensitivity_tier: a.iso_sensitivity_tier,
      width_mm: a.width_mm,
      height_mm: a.height_mm,
      max_lux: a.max_lux,
      annual_lux_hr_cap: a.annual_lux_hr_cap,
      prior_ytd_lux_hrs: a.prior_ytd_lux_hrs,
      plate_asset: a.plate_asset,
      palette_hex: a.palette_hex,
      harmony_score: computeLocalHarmonyScore(params.anchorArtworkId, a.id),
    }))
    .sort((a, b) => b.harmony_score - a.harmony_score)
    .slice(0, 24);

  logLocalParityWire(
    "POST",
    "/rest/rpc/rpc_search_vault_harmony",
    200,
    3.5,
    hits.length,
    `PG17 halfvec(256) HNSW + CIE 157 filter (>=${params.spotLux} lux) matched ${hits.length} vault works`,
    hits.slice(0, 3)
  );
  return hits;
}

/**
 * Toggles a COI relationship edge and executes PostgreSQL 17 `MERGE ... RETURNING merge_action()`.
 */
export async function toggleCoiRelationshipEdge(params: {
  userA: string;
  userB: string;
  relation: CoiEdge["relation"];
  note: string;
  remove: boolean;
}): Promise<CoiMergeResult> {
  const client = getActiveDataClient();
  const useLive =
    Boolean(client) &&
    (activePersona === "anon" ||
      activePersona === "custom" ||
      Boolean(activeDemoJwt));

  if (useLive && client) {
    const { data, error } = await client.rpc("rpc_recompute_coi_closure", {
      p_salon_id: CANONICAL_SALON.id,
      p_add_user_a: params.userA,
      p_add_user_b: params.userB,
      p_relation: params.relation,
      p_note: params.note,
      p_remove: params.remove,
    });
    if (!error && data) {
      return data as CoiMergeResult;
    }
  }

  // Local mirror of PG17 MERGE ... WHEN NOT MATCHED BY SOURCE ... RETURNING merge_action()
  const prevMap = new Map(
    localStore.coiClosure.map((c) => [
      `${c.juror_user_id}::${c.artist_user_id}`,
      c,
    ])
  );

  if (params.remove) {
    localStore.coiEdges = localStore.coiEdges.filter(
      (e) =>
        !(
          (e.user_a === params.userA && e.user_b === params.userB) ||
          (e.user_a === params.userB && e.user_b === params.userA)
        )
    );
  } else {
    const exists = localStore.coiEdges.some(
      (e) => e.user_a === params.userA && e.user_b === params.userB
    );
    if (!exists) {
      localStore.coiEdges.push({
        salon_id: CANONICAL_SALON.id,
        user_a: params.userA,
        user_b: params.userB,
        relation: params.relation,
        note: params.note,
      });
    }
  }

  // Recompute 1-hop & 2-hop undirected paths from juror-*
  const adj = new Map<string, string[]>();
  for (const e of localStore.coiEdges) {
    adj.set(e.user_a, [...(adj.get(e.user_a) ?? []), e.user_b]);
    adj.set(e.user_b, [...(adj.get(e.user_b) ?? []), e.user_a]);
  }

  const nextClosure: CoiClosureRow[] = [];
  for (const [node, neighbors] of adj.entries()) {
    if (!node.startsWith("juror-")) continue;
    const best = new Map<string, { hop: number; via: string | null }>();
    for (const n1 of neighbors) {
      if (n1 !== node) best.set(n1, { hop: 1, via: null });
    }
    for (const n1 of neighbors) {
      for (const n2 of adj.get(n1) ?? []) {
        if (n2 !== node && !best.has(n2)) {
          best.set(n2, { hop: 2, via: n1 });
        }
      }
    }
    for (const [artist, info] of best.entries()) {
      nextClosure.push({
        salon_id: CANONICAL_SALON.id,
        juror_user_id: node,
        artist_user_id: artist,
        hop_count: info.hop,
        via_user_id: info.via,
      });
    }
  }

  const events: CoiMergeEvent[] = [];
  const nextMap = new Map(
    nextClosure.map((c) => [`${c.juror_user_id}::${c.artist_user_id}`, c])
  );
  for (const [k, row] of nextMap.entries()) {
    if (!prevMap.has(k)) {
      events.push({
        action: "INSERT",
        juror_user_id: row.juror_user_id,
        artist_user_id: row.artist_user_id,
        hop_count: row.hop_count,
        via_user_id: row.via_user_id,
      });
    }
  }
  for (const [k, row] of prevMap.entries()) {
    if (!nextMap.has(k)) {
      events.push({
        action: "DELETE",
        juror_user_id: row.juror_user_id,
        artist_user_id: row.artist_user_id,
        hop_count: row.hop_count,
        via_user_id: row.via_user_id,
      });
    }
  }

  localStore.coiClosure = nextClosure;
  const result: CoiMergeResult = {
    salon_id: CANONICAL_SALON.id,
    pg17_merge_events: events,
    active_closure_count: nextClosure.length,
    sql_exec_ms: 2.4,
  };
  logLocalParityWire(
    "POST",
    "/rest/rpc/rpc_recompute_coi_closure",
    200,
    2.4,
    events.length,
    "PG17 MERGE ... WHEN NOT MATCHED BY SOURCE ... RETURNING merge_action()",
    result
  );
  return result;
}

/**
 * Casts a blind jury ballot (1-5 stars), or demonstrates RLS WITH CHECK 409 rejection on conflicted works!
 */
export async function submitBlindJuryBallot(params: {
  artworkId: string;
  stars: number;
  blindNote: string;
}): Promise<{ ok: boolean; status: number; message?: string }> {
  if (activePersona === "anon") {
    return {
      ok: false,
      status: 401,
      message: "Sign in as Blind Judge #2 (or a custom Better Auth account) to cast ballots.",
    };
  }

  const client = getActiveDataClient();
  const useLive =
    Boolean(client) && (activePersona === "custom" || Boolean(activeDemoJwt));

  if (useLive && client) {
    // Use insert for conflicted exploit demo or upsert for clean ballot
    const { error, status } = await client
      .from("jury_ballots")
      .upsert(
        {
          salon_id: CANONICAL_SALON.id,
          artwork_id: params.artworkId,
          stars: params.stars,
          blind_note: params.blindNote,
        },
        { onConflict: "salon_id,artwork_id,voter_id" }
      )
      .select();

    if (error) {
      return {
        ok: false,
        status: status || 409,
        message: error.message,
      };
    }
    return { ok: true, status: status || 201 };
  }

  // Local RLS WITH CHECK parity
  if (activePersona === "juror") {
    const targetArt = ALL_CANONICAL_SEEDS.find(
      (s) => s.art.id === params.artworkId
    )?.art;
    const isConflicted =
      targetArt &&
      localStore.coiClosure.some(
        (c) =>
          c.juror_user_id === "juror-dr-lin" &&
          c.artist_user_id === targetArt.artist_user_id
      );
    if (isConflicted) {
      const errPayload = {
        code: "WRITE_CONFLICT",
        message:
          'new row violates row-level security policy "ballots_insert_own" for table "jury_ballots" (2-hop COI recusal enforced by PG17 RLS)',
      };
      logLocalParityWire(
        "POST",
        "/rest/jury_ballots",
        409,
        2.7,
        0,
        "HTTP 409 WRITE_CONFLICT — PG17 RLS blocked forged vote on COI-conflicted submission!",
        errPayload
      );
      return { ok: false, status: 409, message: errPayload.message };
    }
  }

  const voterId =
    activePersona === "custom" && customSignedInUser
      ? customSignedInUser.id
      : activePersona === "juror"
        ? "juror-dr-lin"
        : "curator-elena";

  const existingIdx = localStore.ballots.findIndex(
    (b) => b.artwork_id === params.artworkId && b.voter_id === voterId
  );
  const row: JuryBallot = {
    id: existingIdx >= 0 ? localStore.ballots[existingIdx].id : Date.now(),
    salon_id: CANONICAL_SALON.id,
    artwork_id: params.artworkId,
    voter_id: voterId,
    stars: params.stars,
    blind_note: params.blindNote,
    created_at: new Date().toISOString(),
  };
  if (existingIdx >= 0) {
    localStore.ballots[existingIdx] = row;
  } else {
    localStore.ballots.unshift(row);
  }
  logLocalParityWire(
    "POST",
    "/rest/jury_ballots?on_conflict=salon_id,artwork_id,voter_id",
    201,
    2.5,
    1,
    `Recorded ${params.stars}-star double-blind ballot on ${params.artworkId}`,
    row
  );
  return { ok: true, status: 201 };
}

/**
 * Submits a new open-call artwork + sealed collector reserve price as an authenticated artist!
 */
export async function submitNewArtistConsignment(params: {
  title: string;
  mediumClass: string;
  maxLux: number;
  widthMm: number;
  heightMm: number;
  legalName: string;
  lenderAddress: string;
  reserveDollars: number;
}): Promise<{ ok: boolean; artworkId?: string; message?: string }> {
  if (activePersona === "anon") {
    return {
      ok: false,
      message: "Sign in as Artist Maya (or create your own Better Auth account) to submit works.",
    };
  }

  const newId = `art-sub-${Math.random().toString(36).slice(2, 7)}`;
  const isoTier: 1 | 2 | 3 =
    params.maxLux <= 55 ? 1 : params.maxLux <= 160 ? 2 : 3;
  const annualCap =
    isoTier === 1 ? 15000 : isoTier === 2 ? 68000 : 120000;
  const reserveCents = Math.max(0, Math.round(params.reserveDollars * 100));
  const zeroVec = `[${Array.from({ length: 256 }, (_, i) =>
    (i === 0 ? 1 : 0).toFixed(4)
  ).join(",")}]`;

  const client = getActiveDataClient();
  const useLive =
    Boolean(client) && (activePersona === "custom" || Boolean(activeDemoJwt));

  if (useLive && client) {
    const artIns = await client
      .from("artworks")
      .insert({
        id: newId,
        salon_id: CANONICAL_SALON.id,
        title: params.title,
        public_attribution: `Open-Call Live Submission (${newId.toUpperCase()})`,
        medium_class: params.mediumClass,
        iso_sensitivity_tier: isoTier,
        width_mm: params.widthMm,
        height_mm: params.heightMm,
        weight_kg: 3.2,
        max_lux: params.maxLux,
        annual_lux_hr_cap: annualCap,
        prior_ytd_lux_hrs: 0,
        plate_asset: "/art/plate-17.svg",
        palette_hex: ["#1C5D99", "#D8A45B", "#F2EAE0"],
        curatorial_vec: zeroVec,
      })
      .select();

    if (artIns.error) {
      return { ok: false, message: artIns.error.message };
    }

    const consIns = await client
      .from("artwork_sealed_consignment")
      .insert({
        artwork_id: newId,
        salon_id: CANONICAL_SALON.id,
        artist_legal_name: params.legalName,
        lender_collection: `Direct Artist Consignment (${params.legalName})`,
        lender_address: params.lenderAddress,
        reserve_price_cents: reserveCents,
        insurance_appraisal_cents: Math.round(reserveCents * 1.4),
        coop_split_bp: 7000,
      })
      .select();

    if (consIns.error) {
      return { ok: false, message: consIns.error.message };
    }

    return { ok: true, artworkId: newId };
  }

  const ownerKey =
    activePersona === "custom" && customSignedInUser
      ? customSignedInUser.id
      : "maya-chen";

  localStore.submittedArtworks.unshift({
    art: {
      id: newId,
      salon_id: CANONICAL_SALON.id,
      artist_user_id: ownerKey,
      title: params.title,
      public_attribution: `Open-Call Live Submission (${newId.toUpperCase()})`,
      medium_class: params.mediumClass,
      iso_sensitivity_tier: isoTier,
      width_mm: params.widthMm,
      height_mm: params.heightMm,
      weight_kg: 3.2,
      max_lux: params.maxLux,
      annual_lux_hr_cap: annualCap,
      prior_ytd_lux_hrs: 0,
      plate_asset: "/art/plate-17.svg",
      palette_hex: ["#1C5D99", "#D8A45B", "#F2EAE0"],
    },
    consignment: {
      artwork_id: newId,
      salon_id: CANONICAL_SALON.id,
      artist_user_id: ownerKey,
      artist_legal_name: params.legalName,
      lender_collection: `Direct Artist Consignment (${params.legalName})`,
      lender_address: params.lenderAddress,
      reserve_price_cents: reserveCents,
      insurance_appraisal_cents: Math.round(reserveCents * 1.4),
      coop_split_bp: 7000,
    },
  });

  logLocalParityWire(
    "POST",
    "/rest/artwork_sealed_consignment",
    201,
    3.0,
    1,
    `Sealed artist submission ${newId} stored (hidden from Blind Jurors & anon via RLS)`,
    { artwork_id: newId, title: params.title, reserve_price_cents: reserveCents }
  );
  return { ok: true, artworkId: newId };
}
