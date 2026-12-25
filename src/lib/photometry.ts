export interface TrackSpotlight {
  id: string;
  sandbox_id: string;
  wall_id: string;
  label: string;
  rail_x_mm: number;
  mount_y_mm: number;
  setback_z_mm: number;
  aim_x_mm: number;
  aim_y_mm: number;
  intensity_cd: number;
  dimmer_pct: number;
  beam_half_deg: number;
  uv_filtered: boolean;
}

export interface GalleryWall {
  id: string;
  salon_id: string;
  title: string;
  width_mm: number;
  height_mm: number;
  open_hrs_per_day: number;
  ambient_lux: number;
  rh_pct: number;
}

export interface SealedConsignment {
  artwork_id: string;
  salon_id: string;
  artist_user_id: string;
  artist_legal_name: string;
  lender_collection: string;
  lender_address: string;
  reserve_price_cents: number;
  insurance_appraisal_cents: number;
  coop_split_bp: number;
}

export interface ArtworkRecord {
  id: string;
  salon_id: string;
  artist_user_id: string;
  title: string;
  public_attribution: string;
  medium_class: string;
  iso_sensitivity_tier: 1 | 2 | 3;
  width_mm: number;
  height_mm: number;
  weight_kg: number;
  max_lux: number;
  annual_lux_hr_cap: number;
  prior_ytd_lux_hrs: number;
  plate_asset: string;
  palette_hex: string[];
  artwork_sealed_consignment?: SealedConsignment | SealedConsignment[] | null;
}

export interface WallPlacement {
  id: string;
  sandbox_id: string;
  salon_id: string;
  wall_id: string;
  artwork_id: string;
  show_dates: string;
  x_frame_mm: string; // e.g. "[2490,2950)"
  y_frame_mm: string; // e.g. "[1390,1990)"
  x_halo_mm?: string;
  y_halo_mm?: string;
  hang_state: "SHORTLISTED" | "MOUNTED";
}

export interface ParsedPlacement extends WallPlacement {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  centerX: number;
  centerY: number;
}

// ADA & Architectural Reference Heights (measured from floor = 0mm)
export const ADA_WHEELCHAIR_EYE_MM = 1092; // 43.0 inches seated wheelchair eye-level
export const STANDING_EYE_MM = 1448;       // 57.0 inches traditional standing centerline
export const UNIVERSAL_COMFORT_CENTER_MM = 1250; // 49.2 inches optimal dual-access centerline
export const UNIVERSAL_MAX_CENTER_MM = 1520;     // Above this, seated wheelchair viewers suffer neck strain & glass glare
export const UNIVERSAL_MIN_BOTTOM_MM = 685;      // 27.0 inches ADA cane-detection base limit
export const FRAME_HALO_PAD_MM = 75;             // ±75mm per frame = 150mm (6") mandatory frame-to-frame clearance

export function parseInt4Range(rangeStr: string): [number, number] {
  const m = String(rangeStr).match(/([[(])\s*(-?\d+)\s*,\s*(-?\d+)\s*([\])])/);
  if (!m) return [0, 500];
  let lo = Number(m[2]);
  let hi = Number(m[3]);
  if (m[1] === "(") lo += 1;
  if (m[4] === "]") hi += 1;
  return [lo, hi];
}

export function formatInt4Range(lo: number, hi: number): string {
  return `[${Math.round(lo)},${Math.round(hi)})`;
}

export function enrichPlacement(p: WallPlacement): ParsedPlacement {
  const [x0, x1] = parseInt4Range(p.x_frame_mm);
  const [y0, y1] = parseInt4Range(p.y_frame_mm);
  return {
    ...p,
    x0,
    x1,
    y0,
    y1,
    centerX: (x0 + x1) / 2,
    centerY: (y0 + y1) / 2,
  };
}

/**
 * Exact 3D Inverse-Square Cosine + Gaussian-Beam Spotlight Illuminance (lux = lm/m^2).
 * Identical to PostgreSQL 17 `public.compute_point_lux` to 1e-4 precision.
 */
export function computePointLux(
  ambientLux: number,
  spotlights: ReadonlyArray<
    Pick<
      TrackSpotlight,
      | "rail_x_mm"
      | "mount_y_mm"
      | "setback_z_mm"
      | "aim_x_mm"
      | "aim_y_mm"
      | "intensity_cd"
      | "dimmer_pct"
      | "beam_half_deg"
    >
  >,
  xMm: number,
  yMm: number
): number {
  let total = Number.isFinite(ambientLux) ? ambientLux : 26.0;

  for (const r of spotlights) {
    const dimmer = Number(r.dimmer_pct);
    if (dimmer <= 0) continue;

    const vx = (xMm - Number(r.rail_x_mm)) / 1000.0;
    const vy = (yMm - Number(r.mount_y_mm)) / 1000.0;
    const vz = -(Number(r.setback_z_mm) / 1000.0);

    const ax = (Number(r.aim_x_mm) - Number(r.rail_x_mm)) / 1000.0;
    const ay = (Number(r.aim_y_mm) - Number(r.mount_y_mm)) / 1000.0;
    const az = -(Number(r.setback_z_mm) / 1000.0);

    const dm = Math.sqrt(vx * vx + vy * vy + vz * vz);
    const am = Math.sqrt(ax * ax + ay * ay + az * az);

    if (dm > 0.05 && am > 0.05) {
      const cosInc = Number(r.setback_z_mm) / 1000.0 / dm;
      let cosOff = (vx * ax + vy * ay + vz * az) / (dm * am);
      cosOff = Math.min(1.0, Math.max(-1.0, cosOff));
      const alpha = Math.acos(cosOff);
      const beta = (Number(r.beam_half_deg) * Math.PI) / 180.0;
      const spot = Math.exp(-Math.LN2 * Math.pow(alpha / beta, 2));
      total +=
        (Number(r.intensity_cd) * (dimmer / 100.0) * spot * cosInc) /
        (dm * dm);
    }
  }

  return Math.round(total * 10) / 10;
}

/**
 * Checks 2D half-open [) ±75mm halo collision matching PostgreSQL 17
 * `EXCLUDE USING gist (sandbox_id WITH =, wall_id WITH =, x_halo_mm WITH &&, y_halo_mm WITH &&)`.
 */
export function findHaloCollisions(
  candidateId: string,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  peers: ReadonlyArray<ParsedPlacement>
): ParsedPlacement[] {
  const cxLo = x0 - FRAME_HALO_PAD_MM;
  const cxHi = x1 + FRAME_HALO_PAD_MM;
  const cyLo = y0 - FRAME_HALO_PAD_MM;
  const cyHi = y1 + FRAME_HALO_PAD_MM;

  return peers.filter((other) => {
    if (other.id === candidateId || other.hang_state !== "MOUNTED") return false;
    const oxLo = other.x0 - FRAME_HALO_PAD_MM;
    const oxHi = other.x1 + FRAME_HALO_PAD_MM;
    const oyLo = other.y0 - FRAME_HALO_PAD_MM;
    const oyHi = other.y1 + FRAME_HALO_PAD_MM;
    // Half-open interval overlap [a, b) && [c, d) <=> a < d && c < b
    return cxLo < oxHi && oxLo < cxHi && cyLo < oyHi && oyLo < cyHi;
  });
}

export interface ArtworkDiagnostics {
  pointLux: number;
  projectedShowLuxHrs: number;
  projectedTotalYtdLuxHrs: number;
  isPeakLuxBreach: boolean;
  isAnnualDoseBreach: boolean;
  isWheelchairHighBreach: boolean;
  isTooLowBreach: boolean;
  inchesAboveWheelchairZone: number;
  isAllSafe: boolean;
}

export function evaluatePlacementSafety(
  art: ArtworkRecord,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  ambientLux: number,
  openHrsPerDay: number,
  showDays: number,
  spotlights: ReadonlyArray<TrackSpotlight>
): ArtworkDiagnostics {
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const pointLux = computePointLux(ambientLux, spotlights, cx, cy);
  const projectedShowLuxHrs = Math.round(pointLux * openHrsPerDay * showDays);
  const projectedTotalYtdLuxHrs = Math.round(
    Number(art.prior_ytd_lux_hrs) + projectedShowLuxHrs
  );
  const isPeakLuxBreach = pointLux > Number(art.max_lux);
  const isAnnualDoseBreach =
    projectedTotalYtdLuxHrs > Number(art.annual_lux_hr_cap);
  const isWheelchairHighBreach = cy > UNIVERSAL_MAX_CENTER_MM;
  const isTooLowBreach = y0 < UNIVERSAL_MIN_BOTTOM_MM;
  const inchesAboveWheelchairZone = isWheelchairHighBreach
    ? Math.max(1, Math.round((cy - UNIVERSAL_MAX_CENTER_MM) / 25.4))
    : 0;

  return {
    pointLux,
    projectedShowLuxHrs,
    projectedTotalYtdLuxHrs,
    isPeakLuxBreach,
    isAnnualDoseBreach,
    isWheelchairHighBreach,
    isTooLowBreach,
    inchesAboveWheelchairZone,
    isAllSafe:
      !isPeakLuxBreach &&
      !isAnnualDoseBreach &&
      !isWheelchairHighBreach &&
      !isTooLowBreach,
  };
}

export function mmToInchesStr(mm: number): string {
  const inches = mm / 25.4;
  return `${inches.toFixed(1)}"`;
}

export function mmToMetersStr(mm: number): string {
  return `${(mm / 1000).toFixed(2)}m`;
}

export function extractConsignment(
  art: ArtworkRecord
): SealedConsignment | null {
  const raw = art.artwork_sealed_consignment;
  if (!raw) return null;
  if (Array.isArray(raw)) return raw[0] ?? null;
  return raw;
}
