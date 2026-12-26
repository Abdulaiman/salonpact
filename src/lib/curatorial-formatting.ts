import { ArtworkRecord } from "./photometry";

export type StudioSpaceId = "foyer" | "room" | "jury" | "vault" | "install";

export type FrameStyleKind =
  | "maple-rag-glazed"
  | "walnut-silk-glazed"
  | "modernist-floater"
  | "antique-gilt-oil"
  | "bronze-shadowbox";

/**
 * Formats an artwork identifier like "art-001" into an editorial museum catalogue number ("No. 01").
 */
export function formatCatalogueNo(artworkId: string): string {
  const m = artworkId.match(/(\d+)$/);
  if (!m) return `No. ${artworkId.toUpperCase()}`;
  const num = Number(m[1]);
  if (num < 100) {
    return `No. ${String(num).padStart(2, "0")}`;
  }
  return `No. ${num}`;
}

/**
 * Derives an authentic museum frame molding & mounting style from the work's medium & conservation tier.
 */
export function resolveFrameStyle(art: ArtworkRecord): FrameStyleKind {
  const m = art.medium_class.toLowerCase();
  if (m.includes("bronze") || m.includes("relief") || m.includes("copper")) {
    return "bronze-shadowbox";
  }
  if (
    m.includes("ultramarine") ||
    m.includes("impasto") ||
    m.includes("varnish") ||
    m.includes("lapis") ||
    m.includes("belgian linen")
  ) {
    return "antique-gilt-oil";
  }
  if (
    art.iso_sensitivity_tier >= 2 ||
    m.includes("tempera") ||
    m.includes("panel") ||
    m.includes("stretched canvas")
  ) {
    return "modernist-floater";
  }
  if (
    m.includes("woodblock") ||
    m.includes("sumi") ||
    m.includes("indigo") ||
    m.includes("albumen") ||
    m.includes("mulberry")
  ) {
    return "walnut-silk-glazed";
  }
  return "maple-rag-glazed";
}

export function describeFrameMaterial(style: FrameStyleKind): string {
  switch (style) {
    case "maple-rag-glazed":
      return "Blonde maple molding · 8-ply cotton rag mat · UV museum glass";
    case "walnut-silk-glazed":
      return "Ebonized walnut molding · Kozo silk mat · UV museum glass";
    case "modernist-floater":
      return "Slim walnut L-floater · 10mm shadow-gap reveal · Unmatted";
    case "antique-gilt-oil":
      return "Rubbed antique gilt cove · Raw Belgian linen liner · Unmatted";
    case "bronze-shadowbox":
      return "Charcoal linen plinth mount · 4 brass L-cleats · Open relief";
  }
}

/**
 * CIE 157 Reciprocity Photobleaching Curve for the interactive Time-Lapse Paper-Fade Scrubber.
 */
export function computePaperBleach(
  pointLux: number,
  art: Pick<
    ArtworkRecord,
    "max_lux" | "annual_lux_hr_cap" | "iso_sensitivity_tier"
  >,
  yearsEquivalent: number,
  isConservationCapped = false
): { fade: number; pigmentIntegrityPct: number } {
  if (yearsEquivalent <= 0) {
    return { fade: 0, pigmentIntegrityPct: 100 };
  }
  const openHrsPerYr = 2080; // 8h/day x 260 open days
  const rawAnnualDose = pointLux * openHrsPerYr;
  const effectiveLuxHrs =
    (isConservationCapped
      ? Math.min(rawAnnualDose, art.annual_lux_hr_cap)
      : rawAnnualDose) * yearsEquivalent;

  const tierK =
    art.iso_sensitivity_tier === 1
      ? 1.0
      : art.iso_sensitivity_tier === 2
        ? 0.28
        : 0.06;
  const norm = effectiveLuxHrs / Math.max(12000, art.annual_lux_hr_cap * 32);
  const fade = Math.min(0.86, tierK * 0.88 * Math.pow(norm, 0.54));
  return {
    fade,
    pigmentIntegrityPct: Math.max(12, Math.round((1 - fade) * 100)),
  };
}

export function formatUsdFromCents(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(cents / 100);
}
