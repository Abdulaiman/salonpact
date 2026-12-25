import {
  ArtworkRecord,
  GalleryWall,
  SealedConsignment,
  TrackSpotlight,
  WallPlacement,
} from "./photometry";

export interface SalonMetadata {
  id: string;
  title: string;
  venue_name: string;
  phase: "SUBMISSION" | "JURY" | "CURATION" | "PUBLISHED";
  show_dates: string;
  show_days: number;
}

export interface CoiEdge {
  salon_id: string;
  user_a: string;
  user_b: string;
  relation: "mfa_advisor" | "shared_studio" | "gallery_rep" | "family_coauthor";
  note: string;
}

export interface CoiClosureRow {
  salon_id: string;
  juror_user_id: string;
  artist_user_id: string;
  hop_count: number;
  via_user_id: string | null;
}

export interface JuryBallot {
  id: number;
  salon_id: string;
  artwork_id: string;
  voter_id: string;
  stars: number;
  blind_note: string;
  created_at: string;
}

export interface VaultHarmonyHit {
  id: string;
  title: string;
  public_attribution: string;
  medium_class: string;
  iso_sensitivity_tier: 1 | 2 | 3;
  width_mm: number;
  height_mm: number;
  max_lux: number;
  annual_lux_hr_cap: number;
  prior_ytd_lux_hrs: number;
  plate_asset: string;
  palette_hex: string[];
  harmony_score: number;
}

export const CANONICAL_SALON: SalonMetadata = {
  id: "mfa-spring-2027",
  title: "Spring 2027 Archival Paper & Open-Call Salon",
  venue_name: "University MFA & Works-on-Paper Teaching Gallery",
  phase: "CURATION",
  show_dates: "[2027-03-10,2027-04-25)",
  show_days: 46,
};

export const CANONICAL_NORTH_WALL: GalleryWall & {
  stud_spans: Array<[number, number]>;
} = {
  id: "wall-north",
  salon_id: "mfa-spring-2027",
  title: "North Limestone Main Wall (9.0m × 3.6m)",
  width_mm: 9000,
  height_mm: 3600,
  open_hrs_per_day: 8.0,
  ambient_lux: 26.0,
  rh_pct: 48.0,
  stud_spans: [
    [400, 450],
    [1600, 1650],
    [2800, 2850],
    [4000, 4050],
    [5200, 5250],
    [6400, 6450],
    [7600, 7650],
    [8600, 8650],
  ],
};

export const CANONICAL_SPOTLIGHTS: TrackSpotlight[] = [
  {
    id: "spot-1",
    sandbox_id: "canonical",
    wall_id: "wall-north",
    label: "Track S1 (West Wash)",
    rail_x_mm: 2350,
    mount_y_mm: 3450,
    setback_z_mm: 1800,
    aim_x_mm: 2660,
    aim_y_mm: 1680,
    intensity_cd: 640.0,
    dimmer_pct: 96,
    beam_half_deg: 23.0,
    uv_filtered: true,
  },
  {
    id: "spot-2",
    sandbox_id: "canonical",
    wall_id: "wall-north",
    label: "Track S2 (Center Beam)",
    rail_x_mm: 3220,
    mount_y_mm: 3450,
    setback_z_mm: 1800,
    aim_x_mm: 2790,
    aim_y_mm: 1690,
    intensity_cd: 640.0,
    dimmer_pct: 96,
    beam_half_deg: 23.0,
    uv_filtered: true,
  },
  {
    id: "spot-3",
    sandbox_id: "canonical",
    wall_id: "wall-north",
    label: "Track S3 (East Oils)",
    rail_x_mm: 6850,
    mount_y_mm: 3450,
    setback_z_mm: 1800,
    aim_x_mm: 6920,
    aim_y_mm: 1280,
    intensity_cd: 720.0,
    dimmer_pct: 88,
    beam_half_deg: 25.0,
    uv_filtered: true,
  },
];

interface CanonicalWorkSeed {
  art: Omit<ArtworkRecord, "artwork_sealed_consignment">;
  consignment: SealedConsignment;
  hueDeg: number;
  warmth: number;
  mounted?: {
    wallId: string;
    x0: number;
    y0: number;
    dates: string;
  };
}

const HERO_SEED: CanonicalWorkSeed[] = [
  {
    art: {
      id: "art-001",
      salon_id: "mfa-spring-2027",
      artist_user_id: "atkins-archive",
      title: "Dictyota Dichotoma (Botanical Cyanotype Pl. XIV)",
      public_attribution: "Anna Atkins Heritage Loan (1853)",
      medium_class: "Cyanotype on Hand-Sized Whatman Rag Paper",
      iso_sensitivity_tier: 1,
      width_mm: 460,
      height_mm: 600,
      weight_kg: 3.4,
      max_lux: 50,
      annual_lux_hr_cap: 15000,
      prior_ytd_lux_hrs: 11200,
      plate_asset: "/art/plate-01.svg",
      palette_hex: ["#0B3968", "#1C5D99", "#E6EEF6"],
    },
    consignment: {
      artwork_id: "art-001",
      salon_id: "mfa-spring-2027",
      artist_user_id: "atkins-archive",
      artist_legal_name: "Estate of Anna Atkins (Halstead Archival Trust)",
      lender_collection: "University Rare Print Study Vault",
      lender_address: "412 Conservatory Walk, Vault B-04, New Haven, CT",
      reserve_price_cents: 4200000,
      insurance_appraisal_cents: 6800000,
      coop_split_bp: 8000,
    },
    hueDeg: 212,
    warmth: -0.82,
    mounted: {
      wallId: "wall-north",
      x0: 2490,
      y0: 1390,
      dates: "[2027-03-10,2027-04-25)",
    },
  },
  {
    art: {
      id: "art-002",
      salon_id: "mfa-spring-2027",
      artist_user_id: "edo-print-trust",
      title: "South Wind, Clear Sky (Red Fuji Woodblock)",
      public_attribution: "Katsushika Hokusai Print Study (1831)",
      medium_class: "Polychrome Nishiki-e Woodblock on Mulberry Kozo",
      iso_sensitivity_tier: 1,
      width_mm: 540,
      height_mm: 380,
      weight_kg: 2.6,
      max_lux: 50,
      annual_lux_hr_cap: 18000,
      prior_ytd_lux_hrs: 6400,
      plate_asset: "/art/plate-02.svg",
      palette_hex: ["#B5442A", "#1E3F66", "#EFE5D1"],
    },
    consignment: {
      artwork_id: "art-002",
      salon_id: "mfa-spring-2027",
      artist_user_id: "edo-print-trust",
      artist_legal_name: "Edo Ukiyo-e Teaching Collection (Ref #HK-31)",
      lender_collection: "East Asian Works-on-Paper Cabinet",
      lender_address: "88 Museum Row, Suite 300, Boston, MA",
      reserve_price_cents: 2950000,
      insurance_appraisal_cents: 4500000,
      coop_split_bp: 7500,
    },
    hueDeg: 16,
    warmth: 0.45,
    mounted: {
      wallId: "wall-north",
      x0: 320,
      y0: 1020,
      dates: "[2027-03-10,2027-04-25)",
    },
  },
  {
    art: {
      id: "art-003",
      salon_id: "mfa-spring-2027",
      artist_user_id: "homer-marine-loan",
      title: "Gloucester Harbor Dory at Low Tide",
      public_attribution: "Winslow Homer Study Portfolio (1895)",
      medium_class: "Transparent Watercolor & Graphite on Wove Paper",
      iso_sensitivity_tier: 1,
      width_mm: 580,
      height_mm: 420,
      weight_kg: 3.1,
      max_lux: 50,
      annual_lux_hr_cap: 16000,
      prior_ytd_lux_hrs: 5200,
      plate_asset: "/art/plate-03.svg",
      palette_hex: ["#2F6680", "#D8A45B", "#F4EFE4"],
    },
    consignment: {
      artwork_id: "art-003",
      salon_id: "mfa-spring-2027",
      artist_user_id: "homer-marine-loan",
      artist_legal_name: "Prouts Neck Marine Watercolor Foundation",
      lender_collection: "Atlantic Paper Conservation Trust",
      lender_address: "19 Cliffside Road, Scarborough, ME",
      reserve_price_cents: 3100000,
      insurance_appraisal_cents: 5200000,
      coop_split_bp: 7500,
    },
    hueDeg: 198,
    warmth: -0.25,
    mounted: {
      wallId: "wall-north",
      x0: 1040,
      y0: 990,
      dates: "[2027-03-10,2027-04-25)",
    },
  },
  {
    art: {
      id: "art-004",
      salon_id: "mfa-spring-2027",
      artist_user_id: "indigo-textile-archive",
      title: "Aizome Seigaiha (Indigo Ceremonial Hemp Panel)",
      public_attribution: "Late Edo Katazome Guild (c. 1845)",
      medium_class: "Fermented Sukumo Indigo Paste-Resist on Bast Fiber",
      iso_sensitivity_tier: 1,
      width_mm: 520,
      height_mm: 680,
      weight_kg: 4.8,
      max_lux: 45,
      annual_lux_hr_cap: 14000,
      prior_ytd_lux_hrs: 4900,
      plate_asset: "/art/plate-04.svg",
      palette_hex: ["#13294B", "#3A608F", "#EAE4D7"],
    },
    consignment: {
      artwork_id: "art-004",
      salon_id: "mfa-spring-2027",
      artist_user_id: "indigo-textile-archive",
      artist_legal_name: "Kyoto Natural Dye & Textile Study Archive",
      lender_collection: "Pacific Fiber Arts Collection",
      lender_address: "740 Loom Street, Apt 4B, Portland, OR",
      reserve_price_cents: 1650000,
      insurance_appraisal_cents: 2400000,
      coop_split_bp: 7000,
    },
    hueDeg: 218,
    warmth: -0.74,
    mounted: {
      wallId: "wall-north",
      x0: 1790,
      y0: 880,
      dates: "[2027-03-10,2027-04-25)",
    },
  },
  {
    art: {
      id: "art-005",
      salon_id: "mfa-spring-2027",
      artist_user_id: "sumie-scroll-loan",
      title: "Haboku Mist Ridge (Splashed-Ink Hanging Scroll)",
      public_attribution: "Muromachi Ink Tradition Study",
      medium_class: "Pine-Soot Sumi Ink on Aged Mulberry Paper",
      iso_sensitivity_tier: 1,
      width_mm: 380,
      height_mm: 720,
      weight_kg: 2.2,
      max_lux: 50,
      annual_lux_hr_cap: 15000,
      prior_ytd_lux_hrs: 4100,
      plate_asset: "/art/plate-05.svg",
      palette_hex: ["#1E2022", "#6F7378", "#EDE7DA"],
    },
    consignment: {
      artwork_id: "art-005",
      salon_id: "mfa-spring-2027",
      artist_user_id: "sumie-scroll-loan",
      artist_legal_name: "Kamakura Ink & Calligraphy Foundation",
      lender_collection: "University Asian Scroll Vault",
      lender_address: "210 Cedar Pavilion Way, Princeton, NJ",
      reserve_price_cents: 1900000,
      insurance_appraisal_cents: 2800000,
      coop_split_bp: 7000,
    },
    hueDeg: 45,
    warmth: -0.1,
    mounted: {
      wallId: "wall-north",
      x0: 320,
      y0: 1580,
      dates: "[2027-03-10,2027-04-25)",
    },
  },
  {
    art: {
      id: "art-006",
      salon_id: "mfa-spring-2027",
      artist_user_id: "watkins-photo-loan",
      title: "Yosemite Cathedral Rocks (Mammoth Albumen Print)",
      public_attribution: "Carleton Watkins Survey Plate (1861)",
      medium_class: "Gold-Toned Albumen Silver Print from Wet Collodion",
      iso_sensitivity_tier: 1,
      width_mm: 540,
      height_mm: 420,
      weight_kg: 3.3,
      max_lux: 50,
      annual_lux_hr_cap: 15000,
      prior_ytd_lux_hrs: 5800,
      plate_asset: "/art/plate-06.svg",
      palette_hex: ["#4A3525", "#8C6D53", "#EFE6D8"],
    },
    consignment: {
      artwork_id: "art-006",
      salon_id: "mfa-spring-2027",
      artist_user_id: "watkins-photo-loan",
      artist_legal_name: "Sierra Survey Silver & Albumen Archive",
      lender_collection: "Western Photographic History Trust",
      lender_address: "505 Sutter Creek Blvd, San Francisco, CA",
      reserve_price_cents: 2400000,
      insurance_appraisal_cents: 3800000,
      coop_split_bp: 7500,
    },
    hueDeg: 28,
    warmth: 0.32,
    mounted: {
      wallId: "wall-north",
      x0: 880,
      y0: 1590,
      dates: "[2027-03-10,2027-04-25)",
    },
  },
  {
    art: {
      id: "art-013",
      salon_id: "mfa-spring-2027",
      artist_user_id: "maya-chen",
      title: "Tidal Salt & Iron Oxide Monoprint III",
      public_attribution: "Open-Call Submission #A-104 (MFA Candidate)",
      medium_class: "Natural Iron-Gall & Sea-Salt Monoprint on Gampi Paper",
      iso_sensitivity_tier: 1,
      width_mm: 480,
      height_mm: 580,
      weight_kg: 2.9,
      max_lux: 50,
      annual_lux_hr_cap: 16000,
      prior_ytd_lux_hrs: 2400,
      plate_asset: "/art/plate-07.svg",
      palette_hex: ["#8C4A27", "#2B5B6C", "#F2EAE0"],
    },
    consignment: {
      artwork_id: "art-013",
      salon_id: "mfa-spring-2027",
      artist_user_id: "maya-chen",
      artist_legal_name: "Maya Lin-Chen (MFA Printmaking Studio 4B)",
      lender_collection: "Artist Direct Consignment (Maya Lin-Chen)",
      lender_address: "118 Riverfront Foundry Lofts, #4B, Providence, RI",
      reserve_price_cents: 1850000,
      insurance_appraisal_cents: 2600000,
      coop_split_bp: 7000,
    },
    hueDeg: 22,
    warmth: 0.41,
    mounted: {
      wallId: "wall-north",
      x0: 3180,
      y0: 940,
      dates: "[2027-03-10,2027-04-25)",
    },
  },
  {
    art: {
      id: "art-014",
      salon_id: "mfa-spring-2027",
      artist_user_id: "julian-vance",
      title: "Basalt Photogram & Prussian Blueprint IV",
      public_attribution: "Open-Call Submission #A-119 (Graduate Fellow)",
      medium_class: "Double-Coated Ferric Cyanotype on Cotton Rag",
      iso_sensitivity_tier: 1,
      width_mm: 460,
      height_mm: 540,
      weight_kg: 2.7,
      max_lux: 50,
      annual_lux_hr_cap: 15000,
      prior_ytd_lux_hrs: 3100,
      plate_asset: "/art/plate-08.svg",
      palette_hex: ["#0E4175", "#3B78A8", "#E9F0F7"],
    },
    consignment: {
      artwork_id: "art-014",
      salon_id: "mfa-spring-2027",
      artist_user_id: "julian-vance",
      artist_legal_name: "Julian R. Vance (Direct Thesis Advisee of Dr. Lin)",
      lender_collection: "Artist Direct Consignment (Julian Vance)",
      lender_address: "62 College Hill Terrace, Apt 2, Providence, RI",
      reserve_price_cents: 920000,
      insurance_appraisal_cents: 1450000,
      coop_split_bp: 7000,
    },
    hueDeg: 210,
    warmth: -0.78,
    mounted: {
      wallId: "wall-north",
      x0: 3860,
      y0: 960,
      dates: "[2027-03-10,2027-04-25)",
    },
  },
  {
    art: {
      id: "art-007",
      salon_id: "mfa-spring-2027",
      artist_user_id: "klint-study-archive",
      title: "Altarpiece Chromatic Spiral No. 1",
      public_attribution: "Hilma af Klint Geometric Study (1915)",
      medium_class: "Casein Tempera & Burnished Gold Leaf on Linen",
      iso_sensitivity_tier: 2,
      width_mm: 520,
      height_mm: 680,
      weight_kg: 5.4,
      max_lux: 150,
      annual_lux_hr_cap: 65000,
      prior_ytd_lux_hrs: 18500,
      plate_asset: "/art/plate-09.svg",
      palette_hex: ["#D99B26", "#2A5C8A", "#C8523B"],
    },
    consignment: {
      artwork_id: "art-007",
      salon_id: "mfa-spring-2027",
      artist_user_id: "klint-study-archive",
      artist_legal_name: "Nordic Abstract Color Study Collection",
      lender_collection: "Modernist Tempera & Gilt Loan",
      lender_address: "304 Birger Jarlsgatan Way, Minneapolis, MN",
      reserve_price_cents: 3800000,
      insurance_appraisal_cents: 6100000,
      coop_split_bp: 7500,
    },
    hueDeg: 42,
    warmth: 0.56,
    mounted: {
      wallId: "wall-north",
      x0: 4540,
      y0: 890,
      dates: "[2027-03-10,2027-04-25)",
    },
  },
  {
    art: {
      id: "art-008",
      salon_id: "mfa-spring-2027",
      artist_user_id: "bauhaus-workshop",
      title: "Concentric Tension Circles in Ochre & Cobalt",
      public_attribution: "Bauhaus Dessau Workshop Study (1926)",
      medium_class: "Distemper & Oil Glaze on Primed Panel",
      iso_sensitivity_tier: 2,
      width_mm: 620,
      height_mm: 480,
      weight_kg: 6.1,
      max_lux: 150,
      annual_lux_hr_cap: 70000,
      prior_ytd_lux_hrs: 14200,
      plate_asset: "/art/plate-10.svg",
      palette_hex: ["#1F3B73", "#D9A02B", "#B83A2D"],
    },
    consignment: {
      artwork_id: "art-008",
      salon_id: "mfa-spring-2027",
      artist_user_id: "bauhaus-workshop",
      artist_legal_name: "Weimar-Dessau Constructivist Study Fund",
      lender_collection: "University Modernist Cabinet",
      lender_address: "14 Gropius Courtyard, Cambridge, MA",
      reserve_price_cents: 2750000,
      insurance_appraisal_cents: 4400000,
      coop_split_bp: 7000,
    },
    hueDeg: 38,
    warmth: 0.48,
    mounted: {
      wallId: "wall-north",
      x0: 5260,
      y0: 990,
      dates: "[2027-03-10,2027-04-25)",
    },
  },
  {
    art: {
      id: "art-009",
      salon_id: "mfa-spring-2027",
      artist_user_id: "delft-oil-collection",
      title: "Interior Light with Lapis Pitcher (Delft Study)",
      public_attribution: "Johannes Vermeer School Study (c. 1665)",
      medium_class: "Natural Ultramarine & Lead-Tin Yellow Oil on Oak",
      iso_sensitivity_tier: 3,
      width_mm: 540,
      height_mm: 640,
      weight_kg: 8.4,
      max_lux: 200,
      annual_lux_hr_cap: 120000,
      prior_ytd_lux_hrs: 32000,
      plate_asset: "/art/plate-11.svg",
      palette_hex: ["#1D3E6E", "#D8A63A", "#2A211B"],
    },
    consignment: {
      artwork_id: "art-009",
      salon_id: "mfa-spring-2027",
      artist_user_id: "delft-oil-collection",
      artist_legal_name: "Low Countries Old Master Teaching Trust",
      lender_collection: "European Oil Study Collection",
      lender_address: "902 Kunsthalle Plaza, New York, NY",
      reserve_price_cents: 5400000,
      insurance_appraisal_cents: 8900000,
      coop_split_bp: 8000,
    },
    hueDeg: 46,
    warmth: 0.62,
    mounted: {
      wallId: "wall-north",
      x0: 6080,
      y0: 910,
      dates: "[2027-03-10,2027-04-25)",
    },
  },
  {
    art: {
      id: "art-010",
      salon_id: "mfa-spring-2027",
      artist_user_id: "turner-oil-loan",
      title: "Venetian Lagoon Squall at Dusk",
      public_attribution: "J.M.W. Turner Atmospheric Study (1842)",
      medium_class: "Impasto Oil & Amber Varnish on Belgian Linen",
      iso_sensitivity_tier: 3,
      width_mm: 760,
      height_mm: 540,
      weight_kg: 11.2,
      max_lux: 200,
      annual_lux_hr_cap: 120000,
      prior_ytd_lux_hrs: 28400,
      plate_asset: "/art/plate-12.svg",
      palette_hex: ["#E09F3E", "#543828", "#335C67"],
    },
    consignment: {
      artwork_id: "art-010",
      salon_id: "mfa-spring-2027",
      artist_user_id: "turner-oil-loan",
      artist_legal_name: "Thames Romantic Landscape Endowment",
      lender_collection: "British Oil & Turner Bequest Loan",
      lender_address: "120 Millbank Way, Suite 8, Chicago, IL",
      reserve_price_cents: 6200000,
      insurance_appraisal_cents: 9800000,
      coop_split_bp: 8000,
    },
    hueDeg: 35,
    warmth: 0.78,
    mounted: {
      wallId: "wall-north",
      x0: 6820,
      y0: 960,
      dates: "[2027-03-10,2027-04-25)",
    },
  },
  {
    art: {
      id: "art-011",
      salon_id: "mfa-spring-2027",
      artist_user_id: "destijl-canvas-loan",
      title: "Equilibrium in Cadmium, Ochre & Ivory",
      public_attribution: "De Stijl Neoplasticist Study (1921)",
      medium_class: "Oil on Heavy Stretched Canvas",
      iso_sensitivity_tier: 3,
      width_mm: 560,
      height_mm: 560,
      weight_kg: 7.5,
      max_lux: 200,
      annual_lux_hr_cap: 120000,
      prior_ytd_lux_hrs: 19000,
      plate_asset: "/art/plate-13.svg",
      palette_hex: ["#C83228", "#1C3F7A", "#F1ECE1"],
    },
    consignment: {
      artwork_id: "art-011",
      salon_id: "mfa-spring-2027",
      artist_user_id: "destijl-canvas-loan",
      artist_legal_name: "Leiden Architectural Abstraction Archive",
      lender_collection: "20th-Century Geometric Oil Trust",
      lender_address: "44 Rietveld Lane, New York, NY",
      reserve_price_cents: 4100000,
      insurance_appraisal_cents: 6700000,
      coop_split_bp: 7500,
    },
    hueDeg: 12,
    warmth: 0.55,
    mounted: {
      wallId: "wall-north",
      x0: 7780,
      y0: 950,
      dates: "[2027-03-10,2027-04-25)",
    },
  },
  {
    art: {
      id: "art-012",
      salon_id: "mfa-spring-2027",
      artist_user_id: "bronze-relief-archive",
      title: "Oba Court Ceremonial Cast Bronze Plaque",
      public_attribution: "West African Lost-Wax Foundry Heritage Cast",
      medium_class: "Lost-Wax Patinated Bronze & Copper Relief",
      iso_sensitivity_tier: 3,
      width_mm: 460,
      height_mm: 580,
      weight_kg: 18.6,
      max_lux: 300,
      annual_lux_hr_cap: 250000,
      prior_ytd_lux_hrs: 21000,
      plate_asset: "/art/plate-14.svg",
      palette_hex: ["#6E4726", "#A67542", "#261A12"],
    },
    consignment: {
      artwork_id: "art-012",
      salon_id: "mfa-spring-2027",
      artist_user_id: "bronze-relief-archive",
      artist_legal_name: "Ife & Benin Metallurgical Teaching Collection",
      lender_collection: "Sculptural Relief & Metalwork Vault",
      lender_address: "810 Foundry Row, Washington, DC",
      reserve_price_cents: 4900000,
      insurance_appraisal_cents: 8200000,
      coop_split_bp: 8000,
    },
    hueDeg: 30,
    warmth: 0.68,
    mounted: {
      wallId: "wall-north",
      x0: 5340,
      y0: 1650,
      dates: "[2027-03-10,2027-04-25)",
    },
  },
];

// Generate deterministic sample vault works (art-015 .. art-048) matching our SQL seed
const VAULT_STYLES = [
  {
    medium: "Prussian-Blue Cyanotype on Cotton Rag",
    iso: 1 as const,
    maxLux: 50,
    cap: 15000,
    palette: ["#0B3968", "#1D5E9A", "#E8F0F8"],
    hue: 211,
    warmth: -0.8,
  },
  {
    medium: "Nishiki-e Polychrome Woodblock on Mulberry Paper",
    iso: 1 as const,
    maxLux: 50,
    cap: 18000,
    palette: ["#B5442A", "#1E3F66", "#EFE5D1"],
    hue: 20,
    warmth: 0.35,
  },
  {
    medium: "Transparent Watercolor Wash on Cold-Press Paper",
    iso: 1 as const,
    maxLux: 50,
    cap: 16000,
    palette: ["#2F6680", "#D8A45B", "#F4EFE4"],
    hue: 185,
    warmth: -0.15,
  },
  {
    medium: "Natural Sukumo Indigo & Madder Dyed Bast Textile",
    iso: 1 as const,
    maxLux: 45,
    cap: 14000,
    palette: ["#13294B", "#3A608F", "#EAE4D7"],
    hue: 220,
    warmth: -0.68,
  },
  {
    medium: "Pine-Soot Sumi Ink Wash on Sized Kozo Scroll",
    iso: 1 as const,
    maxLux: 50,
    cap: 15000,
    palette: ["#1E2022", "#6F7378", "#EDE7DA"],
    hue: 40,
    warmth: -0.05,
  },
  {
    medium: "Casein Tempera & Geometric Pigment on Panel",
    iso: 2 as const,
    maxLux: 150,
    cap: 68000,
    palette: ["#1F3B73", "#D9A02B", "#B83A2D"],
    hue: 39,
    warmth: 0.5,
  },
  {
    medium: "Varnished Oil & Lapis Glaze on Stretched Linen",
    iso: 3 as const,
    maxLux: 200,
    cap: 120000,
    palette: ["#1D3E6E", "#D8A63A", "#2A211B"],
    hue: 38,
    warmth: 0.7,
  },
  {
    medium: "Lost-Wax Patinated Bronze & Copper Relief",
    iso: 3 as const,
    maxLux: 300,
    cap: 250000,
    palette: ["#6E4726", "#A67542", "#261A12"],
    hue: 30,
    warmth: 0.65,
  },
];

const MOTIF_PREFIXES = [
  "Estuary",
  "Solstice",
  "Nocturne",
  "Archipelago",
  "Meridian",
  "Littoral",
  "Equinox",
  "Monolith",
  "Botanical",
  "Tidal",
  "Harbor",
  "Cloister",
  "Terrace",
  "Pavilion",
  "Horizon",
  "Prism",
  "Cadence",
  "Cipher",
  "Vesper",
  "Loom",
  "Caldera",
  "Fjord",
  "Strata",
  "Alcove",
];

const MOTIF_NOUNS = [
  "Study",
  "Folio",
  "Elevation",
  "Plate",
  "Fragment",
  "Variation",
  "Monograph",
  "Triptych Panel",
  "Cartography",
  "Herbarium",
  "Relief",
  "Impression",
  "Etching",
  "Wash",
  "Chronicle",
  "Specimen",
];

const EXTRA_VAULT_SEEDS: CanonicalWorkSeed[] = Array.from(
  { length: 34 },
  (_, idx) => {
    const n = idx + 15; // art-015 .. art-048
    const id = `art-${String(n).padStart(3, "0")}`;
    const st = VAULT_STYLES[(n - 1) % VAULT_STYLES.length];
    const plateNum = ((n - 1) % 34) + 15;
    const plateAsset = `/art/plate-${String(plateNum).padStart(2, "0")}.svg`;
    const pfx = MOTIF_PREFIXES[n % MOTIF_PREFIXES.length];
    const noun = MOTIF_NOUNS[(n * 7) % MOTIF_NOUNS.length];
    const roman = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"][n % 8];
    const isMayaExtra = n === 16 || n === 24;
    const artistSlug = isMayaExtra
      ? "maya-chen"
      : `applicant-${String((n % 118) + 1).padStart(3, "0")}`;
    const widthMm = 360 + ((n * 37) % 420);
    const heightMm = 360 + ((n * 53) % 400);
    const reserveCents = (45 + ((n * 19) % 340)) * 10000;

    return {
      art: {
        id,
        salon_id: "mfa-spring-2027",
        artist_user_id: artistSlug,
        title: `${pfx} ${noun} ${roman} (#${n})`,
        public_attribution:
          n === 15
            ? "Loaned to East Shaded Paper Alcove (Mar 15 – May 1)"
            : `Open-Call Shortlist #S-${n}`,
        medium_class: st.medium,
        iso_sensitivity_tier: st.iso,
        width_mm: widthMm,
        height_mm: heightMm,
        weight_kg: Number(((widthMm * heightMm) / 85000 + 1.4).toFixed(1)),
        max_lux: st.maxLux,
        annual_lux_hr_cap: st.cap,
        prior_ytd_lux_hrs: Math.round(st.cap * 0.22),
        plate_asset: plateAsset,
        palette_hex: st.palette,
      },
      consignment: {
        artwork_id: id,
        salon_id: "mfa-spring-2027",
        artist_user_id: artistSlug,
        artist_legal_name: isMayaExtra
          ? "Maya Lin-Chen (MFA Printmaking Studio 4B)"
          : `Archival Studio Applicant #${(n % 118) + 1}`,
        lender_collection: isMayaExtra
          ? "Artist Direct Consignment (Maya Lin-Chen)"
          : "Regional Loan & MFA Open Call",
        lender_address: `${100 + n} Archival Way, Unit ${(n % 12) + 1}, Boston, MA`,
        reserve_price_cents: reserveCents,
        insurance_appraisal_cents: Math.round(reserveCents * 1.55),
        coop_split_bp: 7000,
      },
      hueDeg: st.hue,
      warmth: st.warmth,
      mounted:
        n === 15
          ? {
              wallId: "wall-east",
              x0: 600,
              y0: 1050,
              dates: "[2027-03-15,2027-05-01)",
            }
          : undefined,
    };
  }
);

export const ALL_CANONICAL_SEEDS: CanonicalWorkSeed[] = [
  ...HERO_SEED,
  ...EXTRA_VAULT_SEEDS,
];

export const CANONICAL_PLACEMENTS: WallPlacement[] = ALL_CANONICAL_SEEDS.filter(
  (s) => Boolean(s.mounted)
).map((s) => {
  const m = s.mounted!;
  return {
    id: m.wallId === "wall-east" ? `pl-${s.art.id}-east` : `pl-${s.art.id}`,
    sandbox_id: "canonical",
    salon_id: "mfa-spring-2027",
    wall_id: m.wallId,
    artwork_id: s.art.id,
    show_dates: m.dates,
    x_frame_mm: `[${m.x0},${m.x0 + s.art.width_mm})`,
    y_frame_mm: `[${m.y0},${m.y0 + s.art.height_mm})`,
    hang_state: "MOUNTED",
  };
});

export const CANONICAL_COI_EDGES: CoiEdge[] = [
  {
    salon_id: "mfa-spring-2027",
    user_a: "juror-dr-lin",
    user_b: "julian-vance",
    relation: "mfa_advisor",
    note: "Dr. Marcus Lin is direct MFA Thesis Advisor to Julian Vance (1-Hop Conflict)",
  },
  {
    salon_id: "mfa-spring-2027",
    user_a: "juror-dr-lin",
    user_b: "prof-kenji-sato",
    relation: "mfa_advisor",
    note: "Dr. Marcus Lin co-advised Prof. Kenji Sato postdoctoral print fellowship",
  },
  {
    salon_id: "mfa-spring-2027",
    user_a: "prof-kenji-sato",
    user_b: "maya-chen",
    relation: "shared_studio",
    note: "Prof. Sato co-founded Riverfront Foundry Press with Maya Lin-Chen (2-Hop Conflict)",
  },
];

export const CANONICAL_COI_CLOSURE: CoiClosureRow[] = [
  {
    salon_id: "mfa-spring-2027",
    juror_user_id: "juror-dr-lin",
    artist_user_id: "julian-vance",
    hop_count: 1,
    via_user_id: null,
  },
  {
    salon_id: "mfa-spring-2027",
    juror_user_id: "juror-dr-lin",
    artist_user_id: "maya-chen",
    hop_count: 2,
    via_user_id: "prof-kenji-sato",
  },
];

export function computeLocalHarmonyScore(
  anchorId: string,
  candidateId: string
): number {
  const a =
    ALL_CANONICAL_SEEDS.find((s) => s.art.id === anchorId) ?? HERO_SEED[0];
  const b = ALL_CANONICAL_SEEDS.find((s) => s.art.id === candidateId);
  if (!b) return 78.5;
  const dHueRad = ((a.hueDeg - b.hueDeg) * Math.PI) / 180;
  const hueSim = (Math.cos(dHueRad) + 1) / 2;
  const warmthSim = 1 - Math.min(1, Math.abs(a.warmth - b.warmth) / 2);
  const tierSim =
    1 - Math.abs(a.art.iso_sensitivity_tier - b.art.iso_sensitivity_tier) * 0.22;
  const raw = (hueSim * 0.52 + warmthSim * 0.28 + tierSim * 0.2) * 100;
  return Math.round(Math.min(99.6, Math.max(41.2, raw)) * 10) / 10;
}
