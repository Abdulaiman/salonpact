import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const ART_DIR = path.join(ROOT, 'public', 'art');
fs.mkdirSync(ART_DIR, { recursive: true });

// Deterministic PRNG (Mulberry32) so re-runs produce byte-identical plates & SQL
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 14 Hero Works mounted on North Limestone Main Wall (9000mm x 3600mm) + 34 Featured Vault Plates = 48 SVG Plates
// Note: Every mounted pair on wall-north has >= 170mm edge-to-edge clearance so x_halo_mm (±75mm) & y_halo_mm (±75mm) satisfy EXCLUDE USING gist!
const HERO_WORKS = [
  {
    id: 'art-001',
    title: 'Dictyota Dichotoma (Botanical Cyanotype Pl. XIV)',
    publicAttribution: 'Anna Atkins Heritage Loan (1853)',
    artistSlug: 'atkins-archive',
    legalName: 'Estate of Anna Atkins (Halstead Archival Trust)',
    lenderCollection: 'University Rare Print Study Vault',
    lenderAddress: '412 Conservatory Walk, Vault B-04, New Haven, CT',
    mediumClass: 'Cyanotype on Hand-Sized Whatman Rag Paper',
    styleFamily: 'cyanotype',
    isoTier: 1, // Category A Ultra-Sensitive
    maxLux: 50,
    annualLuxHrCap: 15000,
    priorYtdLuxHrs: 11200,
    widthMm: 460,
    heightMm: 600,
    weightKg: 3.4,
    reserveCents: 4200000,
    appraisalCents: 6800000,
    splitBp: 8000,
    palette: ['#0B3968', '#1C5D99', '#E6EEF6'],
    hueDeg: 212,
    warmth: -0.82,
    // INTENTIONAL INITIAL DEMO HAZARD: Placed at X=[2490..2950] (center 2720), Y=[1390..1990] (center 1690mm = 66.5", 9.5" above 57" & 23.5" above 43" wheelchair eye-line, under overlapping Spotlights S1+S2 ~148 lux!)
    mounted: { wallId: 'wall-north', x0: 2490, y0: 1390, dates: '[2027-03-10,2027-04-25)' },
  },
  {
    id: 'art-002',
    title: 'South Wind, Clear Sky (Red Fuji Woodblock)',
    publicAttribution: 'Katsushika Hokusai Print Study (1831)',
    artistSlug: 'edo-print-trust',
    legalName: 'Edo Ukiyo-e Teaching Collection (Ref #HK-31)',
    lenderCollection: 'East Asian Works-on-Paper Cabinet',
    lenderAddress: '88 Museum Row, Suite 300, Boston, MA',
    mediumClass: 'Polychrome Nishiki-e Woodblock on Mulberry Kozo',
    styleFamily: 'ukiyoe',
    isoTier: 1,
    maxLux: 50,
    annualLuxHrCap: 18000,
    priorYtdLuxHrs: 6400,
    widthMm: 540,
    heightMm: 380,
    weightKg: 2.6,
    reserveCents: 2950000,
    appraisalCents: 4500000,
    splitBp: 7500,
    palette: ['#B5442A', '#1E3F66', '#EFE5D1'],
    hueDeg: 16,
    warmth: 0.45,
    mounted: { wallId: 'wall-north', x0: 320, y0: 1020, dates: '[2027-03-10,2027-04-25)' },
  },
  {
    id: 'art-003',
    title: 'Gloucester Harbor Dory at Low Tide',
    publicAttribution: 'Winslow Homer Study Portfolio (1895)',
    artistSlug: 'homer-marine-loan',
    legalName: 'Prouts Neck Marine Watercolor Foundation',
    lenderCollection: 'Atlantic Paper Conservation Trust',
    lenderAddress: '19 Cliffside Road, Scarborough, ME',
    mediumClass: 'Transparent Watercolor & Graphite on Wove Paper',
    styleFamily: 'watercolor',
    isoTier: 1,
    maxLux: 50,
    annualLuxHrCap: 16000,
    priorYtdLuxHrs: 5200,
    widthMm: 580,
    heightMm: 420,
    weightKg: 3.1,
    reserveCents: 3100000,
    appraisalCents: 5200000,
    splitBp: 7500,
    palette: ['#2F6680', '#D8A45B', '#F4EFE4'],
    hueDeg: 198,
    warmth: -0.25,
    mounted: { wallId: 'wall-north', x0: 1040, y0: 990, dates: '[2027-03-10,2027-04-25)' },
  },
  {
    id: 'art-004',
    title: 'Aizome Seigaiha (Indigo Ceremonial Hemp Panel)',
    publicAttribution: 'Late Edo Katazome Guild (c. 1845)',
    artistSlug: 'indigo-textile-archive',
    legalName: 'Kyoto Natural Dye & Textile Study Archive',
    lenderCollection: 'Pacific Fiber Arts Collection',
    lenderAddress: '740 Loom Street, Apt 4B, Portland, OR',
    mediumClass: 'Fermented Sukumo Indigo Paste-Resist on Bast Fiber',
    styleFamily: 'textile',
    isoTier: 1,
    maxLux: 45,
    annualLuxHrCap: 14000,
    priorYtdLuxHrs: 4900,
    widthMm: 520,
    heightMm: 680,
    weightKg: 4.8,
    reserveCents: 1650000,
    appraisalCents: 2400000,
    splitBp: 7000,
    palette: ['#13294B', '#3A608F', '#EAE4D7'],
    hueDeg: 218,
    warmth: -0.74,
    mounted: { wallId: 'wall-north', x0: 1790, y0: 880, dates: '[2027-03-10,2027-04-25)' },
  },
  {
    id: 'art-005',
    title: 'Haboku Mist Ridge (Splashed-Ink Hanging Scroll)',
    publicAttribution: 'Muromachi Ink Tradition Study',
    artistSlug: 'sumie-scroll-loan',
    legalName: 'Kamakura Ink & Calligraphy Foundation',
    lenderCollection: 'University Asian Scroll Vault',
    lenderAddress: '210 Cedar Pavilion Way, Princeton, NJ',
    mediumClass: 'Pine-Soot Sumi Ink on Aged Mulberry Paper',
    styleFamily: 'sumie',
    isoTier: 1,
    maxLux: 50,
    annualLuxHrCap: 15000,
    priorYtdLuxHrs: 4100,
    widthMm: 380,
    heightMm: 720,
    weightKg: 2.2,
    reserveCents: 1900000,
    appraisalCents: 2800000,
    splitBp: 7000,
    palette: ['#1E2022', '#6F7378', '#EDE7DA'],
    hueDeg: 45,
    warmth: -0.1,
    mounted: { wallId: 'wall-north', x0: 320, y0: 1580, dates: '[2027-03-10,2027-04-25)' },
  },
  {
    id: 'art-006',
    title: 'Yosemite Cathedral Rocks (Mammoth Albumen Print)',
    publicAttribution: 'Carleton Watkins Survey Plate (1861)',
    artistSlug: 'watkins-photo-loan',
    legalName: 'Sierra Survey Silver & Albumen Archive',
    lenderCollection: 'Western Photographic History Trust',
    lenderAddress: '505 Sutter Creek Blvd, San Francisco, CA',
    mediumClass: 'Gold-Toned Albumen Silver Print from Wet Collodion',
    styleFamily: 'photo',
    isoTier: 1,
    maxLux: 50,
    annualLuxHrCap: 15000,
    priorYtdLuxHrs: 5800,
    widthMm: 540,
    heightMm: 420,
    weightKg: 3.3,
    reserveCents: 2400000,
    appraisalCents: 3800000,
    splitBp: 7500,
    palette: ['#4A3525', '#8C6D53', '#EFE6D8'],
    hueDeg: 28,
    warmth: 0.32,
    mounted: { wallId: 'wall-north', x0: 880, y0: 1590, dates: '[2027-03-10,2027-04-25)' },
  },
  {
    id: 'art-013', // COI WORK #1 (2-HOP COI WITH BLIND JUDGE #2 DR. MARCUS LIN — OWNED BY ARTIST PERSONA MAYA CHEN!)
    title: 'Tidal Salt & Iron Oxide Monoprint III',
    publicAttribution: 'Open-Call Submission #A-104 (MFA Candidate)',
    artistSlug: 'maya-chen', // Replaced by real Better Auth user ID once provisioned!
    legalName: 'Maya Lin-Chen (MFA Printmaking Studio 4B)',
    lenderCollection: 'Artist Direct Consignment (Maya Lin-Chen)',
    lenderAddress: '118 Riverfront Foundry Lofts, #4B, Providence, RI',
    mediumClass: 'Natural Iron-Gall & Sea-Salt Monoprint on Gampi Paper',
    styleFamily: 'watercolor',
    isoTier: 1,
    maxLux: 50,
    annualLuxHrCap: 16000,
    priorYtdLuxHrs: 2400,
    widthMm: 480,
    heightMm: 580,
    weightKg: 2.9,
    reserveCents: 1850000, // $18,500 secret reserve price highlighted in UI!
    appraisalCents: 2600000,
    splitBp: 7000,
    palette: ['#8C4A27', '#2B5B6C', '#F2EAE0'],
    hueDeg: 22,
    warmth: 0.41,
    coiHop: 2,
    coiVia: 'Prof. Kenji Sato (Shared Studio Partner)',
    mounted: { wallId: 'wall-north', x0: 3180, y0: 940, dates: '[2027-03-10,2027-04-25)' },
  },
  {
    id: 'art-014', // COI WORK #2 (1-HOP DIRECT ADVISOR COI WITH BLIND JUDGE #2 DR. MARCUS LIN!)
    title: 'Basalt Photogram & Prussian Blueprint IV',
    publicAttribution: 'Open-Call Submission #A-119 (Graduate Fellow)',
    artistSlug: 'julian-vance',
    legalName: 'Julian R. Vance (Direct Thesis Advisee of Dr. Lin)',
    lenderCollection: 'Artist Direct Consignment (Julian Vance)',
    lenderAddress: '62 College Hill Terrace, Apt 2, Providence, RI',
    mediumClass: 'Double-Coated Ferric Cyanotype on Cotton Rag',
    styleFamily: 'cyanotype',
    isoTier: 1,
    maxLux: 50,
    annualLuxHrCap: 15000,
    priorYtdLuxHrs: 3100,
    widthMm: 460,
    heightMm: 540,
    weightKg: 2.7,
    reserveCents: 920000,
    appraisalCents: 1450000,
    splitBp: 7000,
    palette: ['#0E4175', '#3B78A8', '#E9F0F7'],
    hueDeg: 210,
    warmth: -0.78,
    coiHop: 1,
    coiVia: 'Direct MFA Thesis Advisee of Dr. Marcus Lin',
    mounted: { wallId: 'wall-north', x0: 3860, y0: 960, dates: '[2027-03-10,2027-04-25)' },
  },
  {
    id: 'art-007',
    title: 'Altarpiece Chromatic Spiral No. 1',
    publicAttribution: 'Hilma af Klint Geometric Study (1915)',
    artistSlug: 'klint-study-archive',
    legalName: 'Nordic Abstract Color Study Collection',
    lenderCollection: 'Modernist Tempera & Gilt Loan',
    lenderAddress: '304 Birger Jarlsgatan Way, Minneapolis, MN',
    mediumClass: 'Casein Tempera & Burnished Gold Leaf on Linen',
    styleFamily: 'bauhaus',
    isoTier: 2, // Moderate sensitivity (150 lux)
    maxLux: 150,
    annualLuxHrCap: 65000,
    priorYtdLuxHrs: 18500,
    widthMm: 520,
    heightMm: 680,
    weightKg: 5.4,
    reserveCents: 3800000,
    appraisalCents: 6100000,
    splitBp: 7500,
    palette: ['#D99B26', '#2A5C8A', '#C8523B'],
    hueDeg: 42,
    warmth: 0.56,
    mounted: { wallId: 'wall-north', x0: 4540, y0: 890, dates: '[2027-03-10,2027-04-25)' },
  },
  {
    id: 'art-008',
    title: 'Concentric Tension Circles in Ochre & Cobalt',
    publicAttribution: 'Bauhaus Dessau Workshop Study (1926)',
    artistSlug: 'bauhaus-workshop',
    legalName: 'Weimar-Dessau Constructivist Study Fund',
    lenderCollection: 'University Modernist Cabinet',
    lenderAddress: '14 Gropius Courtyard, Cambridge, MA',
    mediumClass: 'Distemper & Oil Glaze on Primed Panel',
    styleFamily: 'bauhaus',
    isoTier: 2,
    maxLux: 150,
    annualLuxHrCap: 70000,
    priorYtdLuxHrs: 14200,
    widthMm: 620,
    heightMm: 480,
    weightKg: 6.1,
    reserveCents: 2750000,
    appraisalCents: 4400000,
    splitBp: 7000,
    palette: ['#1F3B73', '#D9A02B', '#B83A2D'],
    hueDeg: 38,
    warmth: 0.48,
    mounted: { wallId: 'wall-north', x0: 5260, y0: 990, dates: '[2027-03-10,2027-04-25)' },
  },
  {
    id: 'art-009',
    title: 'Interior Light with Lapis Pitcher (Delft Study)',
    publicAttribution: 'Johannes Vermeer School Study (c. 1665)',
    artistSlug: 'delft-oil-collection',
    legalName: 'Low Countries Old Master Teaching Trust',
    lenderCollection: 'European Oil Study Collection',
    lenderAddress: '902 Kunsthalle Plaza, New York, NY',
    mediumClass: 'Natural Ultramarine & Lead-Tin Yellow Oil on Oak',
    styleFamily: 'chiaroscuro',
    isoTier: 3, // Sturdy Oil/Canvas (200 lux)
    maxLux: 200,
    annualLuxHrCap: 120000,
    priorYtdLuxHrs: 32000,
    widthMm: 540,
    heightMm: 640,
    weightKg: 8.4,
    reserveCents: 5400000,
    appraisalCents: 8900000,
    splitBp: 8000,
    palette: ['#1D3E6E', '#D8A63A', '#2A211B'],
    hueDeg: 46,
    warmth: 0.62,
    mounted: { wallId: 'wall-north', x0: 6080, y0: 910, dates: '[2027-03-10,2027-04-25)' },
  },
  {
    id: 'art-010',
    title: 'Venetian Lagoon Squall at Dusk',
    publicAttribution: 'J.M.W. Turner Atmospheric Study (1842)',
    artistSlug: 'turner-oil-loan',
    legalName: 'Thames Romantic Landscape Endowment',
    lenderCollection: 'British Oil & Turner Bequest Loan',
    lenderAddress: '120 Millbank Way, Suite 8, Chicago, IL',
    mediumClass: 'Impasto Oil & Amber Varnish on Belgian Linen',
    styleFamily: 'chiaroscuro',
    isoTier: 3,
    maxLux: 200,
    annualLuxHrCap: 120000,
    priorYtdLuxHrs: 28400,
    widthMm: 760,
    heightMm: 540,
    weightKg: 11.2,
    reserveCents: 6200000,
    appraisalCents: 9800000,
    splitBp: 8000,
    palette: ['#E09F3E', '#543828', '#335C67'],
    hueDeg: 35,
    warmth: 0.78,
    mounted: { wallId: 'wall-north', x0: 6820, y0: 960, dates: '[2027-03-10,2027-04-25)' },
  },
  {
    id: 'art-011',
    title: 'Equilibrium in Cadmium, Ochre & Ivory',
    publicAttribution: 'De Stijl Neoplasticist Study (1921)',
    artistSlug: 'destijl-canvas-loan',
    legalName: 'Leiden Architectural Abstraction Archive',
    lenderCollection: '20th-Century Geometric Oil Trust',
    lenderAddress: '44 Rietveld Lane, New York, NY',
    mediumClass: 'Oil on Heavy Stretched Canvas',
    styleFamily: 'destijl',
    isoTier: 3,
    maxLux: 200,
    annualLuxHrCap: 120000,
    priorYtdLuxHrs: 19000,
    widthMm: 560,
    heightMm: 560,
    weightKg: 7.5,
    reserveCents: 4100000,
    appraisalCents: 6700000,
    splitBp: 7500,
    palette: ['#C83228', '#1C3F7A', '#F1ECE1'],
    hueDeg: 12,
    warmth: 0.55,
    mounted: { wallId: 'wall-north', x0: 7780, y0: 950, dates: '[2027-03-10,2027-04-25)' },
  },
  {
    id: 'art-012',
    title: 'Oba Court Ceremonial Cast Bronze Plaque',
    publicAttribution: 'West African Lost-Wax Foundry Heritage Cast',
    artistSlug: 'bronze-relief-archive',
    legalName: 'Ife & Benin Metallurgical Teaching Collection',
    lenderCollection: 'Sculptural Relief & Metalwork Vault',
    lenderAddress: '810 Foundry Row, Washington, DC',
    mediumClass: 'Lost-Wax Patinated Bronze & Copper Relief',
    styleFamily: 'bronze',
    isoTier: 3, // Inanimate metal/stone (300 lux safe)
    maxLux: 300,
    annualLuxHrCap: 250000,
    priorYtdLuxHrs: 21000,
    widthMm: 460,
    heightMm: 580,
    weightKg: 18.6,
    reserveCents: 4900000,
    appraisalCents: 8200000,
    splitBp: 8000,
    palette: ['#6E4726', '#A67542', '#261A12'],
    hueDeg: 30,
    warmth: 0.68,
    mounted: { wallId: 'wall-north', x0: 5340, y0: 1650, dates: '[2027-03-10,2027-04-25)' },
  },
];

// Generate rich museum-grade SVG plate per styleFamily
function renderPlateSvg(plateIdx, spec) {
  const rand = mulberry32(plateIdx * 9973 + 137);
  const [c1, c2, c3] = spec.palette;
  const id = `p${plateIdx}`;

  let inner = '';
  if (spec.styleFamily === 'cyanotype') {
    const stems = Array.from({ length: 7 }, (_, i) => {
      const xStart = 180 + (i - 3) * 18;
      const xMid = 200 + (i - 3) * 42 + (rand() - 0.5) * 24;
      const xTip = 200 + (i - 3) * 58 + (rand() - 0.5) * 35;
      const yTip = 75 + Math.abs(i - 3) * 28 + rand() * 35;
      const leaves = Array.from({ length: 9 }, (__, j) => {
        const t = (j + 1) / 10;
        const lx = xStart * (1 - t) + xTip * t;
        const ly = 445 * (1 - t) + yTip * t;
        const side = j % 2 === 0 ? 1 : -1;
        const len = (1 - t * 0.6) * (34 + rand() * 18);
        return `<path d="M ${lx.toFixed(1)} ${ly.toFixed(1)} Q ${(lx + side * len * 0.7).toFixed(1)} ${(ly - len * 0.45).toFixed(1)} ${(lx + side * len).toFixed(1)} ${(ly - len * 0.8).toFixed(1)}" stroke="${c3}" stroke-width="${(2.3 - t * 1.2).toFixed(2)}" stroke-linecap="round" fill="none" opacity="${(0.86 - t * 0.18).toFixed(2)}"/>`;
      }).join('');
      return `<path d="M ${xStart} 455 Q ${xMid.toFixed(1)} 260 ${xTip.toFixed(1)} ${yTip.toFixed(1)}" stroke="${c3}" stroke-width="2.6" stroke-linecap="round" fill="none" opacity="0.9"/>${leaves}`;
    }).join('');
    inner = `
      <rect width="400" height="500" fill="url(#bg-${id})"/>
      <rect x="18" y="18" width="364" height="464" fill="none" stroke="${c3}" stroke-opacity="0.28" stroke-width="1"/>
      <circle cx="200" cy="240" r="155" fill="${c3}" opacity="0.06"/>
      <g filter="url(#glow-${id})">${stems}</g>
      <text x="34" y="468" fill="${c3}" opacity="0.65" font-family="Georgia, serif" font-size="11" letter-spacing="2">PL. ${String(plateIdx).padStart(2, '0')} • CYANOTYPE</text>
    `;
  } else if (spec.styleFamily === 'ukiyoe') {
    inner = `
      <rect width="400" height="500" fill="${c3}"/>
      <rect x="16" y="16" width="368" height="468" fill="url(#sky-${id})"/>
      <circle cx="292" cy="128" r="46" fill="${c1}" opacity="0.88"/>
      <path d="M 16 372 Q 135 342 182 195 L 218 195 Q 268 340 384 372 L 384 484 L 16 484 Z" fill="${c1}"/>
      <path d="M 182 195 L 218 195 L 232 232 L 212 222 L 200 238 L 187 220 L 169 232 Z" fill="${c3}" opacity="0.92"/>
      <path d="M 16 408 Q 110 378 205 408 T 384 404 L 384 484 L 16 484 Z" fill="${c2}" opacity="0.92"/>
      <path d="M 16 442 Q 120 418 220 442 T 384 440 L 384 484 L 16 484 Z" fill="#0F233D" opacity="0.88"/>
      <rect x="336" y="392" width="24" height="58" rx="2" fill="#B63426" opacity="0.9"/>
    `;
  } else if (spec.styleFamily === 'watercolor') {
    inner = `
      <rect width="400" height="500" fill="${c3}"/>
      <ellipse cx="195" cy="160" rx="210" ry="120" fill="${c2}" opacity="0.28"/>
      <ellipse cx="215" cy="275" rx="220" ry="95" fill="${c1}" opacity="0.34"/>
      <path d="M 0 285 Q 115 268 210 285 T 400 280 L 400 500 L 0 500 Z" fill="${c1}" opacity="0.62"/>
      <path d="M 28 348 Q 140 332 250 350 T 392 346" stroke="${c3}" stroke-width="3" fill="none" opacity="0.65"/>
      <path d="M 155 274 L 245 274 L 228 296 L 170 296 Z" fill="#3A2B20" opacity="0.85"/>
      <path d="M 198 168 L 198 274 L 244 260 Z" fill="${c3}" opacity="0.92"/>
    `;
  } else if (spec.styleFamily === 'textile') {
    const arcs = [];
    for (let row = 0; row < 10; row++) {
      for (let col = 0; col < 7; col++) {
        const cx = col * 68 + (row % 2 === 0 ? 0 : 34);
        const cy = row * 54 + 28;
        arcs.push(`
          <g transform="translate(${cx},${cy})">
            <circle r="34" fill="${c1}" stroke="${c3}" stroke-width="2" stroke-opacity="0.72"/>
            <circle r="23" fill="none" stroke="${c3}" stroke-width="1.8" stroke-opacity="0.65"/>
            <circle r="12" fill="none" stroke="${c3}" stroke-width="1.6" stroke-opacity="0.58"/>
          </g>`);
      }
    }
    inner = `<rect width="400" height="500" fill="${c1}"/><g>${arcs.join('')}</g>`;
  } else if (spec.styleFamily === 'bauhaus' || spec.styleFamily === 'destijl') {
    inner = `
      <rect width="400" height="500" fill="#F3EEE3"/>
      <rect x="34" y="38" width="142" height="190" fill="${c1}" opacity="0.92"/>
      <circle cx="236" cy="252" r="112" fill="${c2}" opacity="0.86"/>
      <circle cx="236" cy="252" r="66" fill="${c3}" opacity="0.92"/>
      <circle cx="236" cy="252" r="32" fill="${c1}" opacity="0.95"/>
      <line x1="24" y1="252" x2="376" y2="252" stroke="#181715" stroke-width="6"/>
      <line x1="176" y1="24" x2="176" y2="476" stroke="#181715" stroke-width="6"/>
      <rect x="44" y="346" width="102" height="96" fill="${c2}" opacity="0.9"/>
    `;
  } else if (spec.styleFamily === 'chiaroscuro') {
    inner = `
      <rect width="400" height="500" fill="#1A1512"/>
      <ellipse cx="172" cy="215" rx="145" ry="175" fill="url(#glowrad-${id})"/>
      <path d="M 55 460 Q 175 295 355 375 L 385 500 L 15 500 Z" fill="${c2}" opacity="0.32"/>
      <circle cx="164" cy="196" r="54" fill="${c2}" opacity="0.85"/>
      <path d="M 118 265 Q 168 232 222 268 L 246 432 L 96 432 Z" fill="${c1}" opacity="0.88"/>
    `;
  } else if (spec.styleFamily === 'sumie') {
    inner = `
      <rect width="400" height="500" fill="${c3}"/>
      <path d="M 30 390 Q 115 215 178 242 Q 245 118 320 268 L 380 390 Z" fill="${c1}" opacity="0.76"/>
      <path d="M 0 430 Q 140 335 248 388 T 400 396 L 400 500 L 0 500 Z" fill="${c2}" opacity="0.46"/>
      <rect x="330" y="76" width="20" height="44" fill="#B23A2C" opacity="0.86"/>
    `;
  } else {
    inner = `
      <rect width="400" height="500" fill="${c1}"/>
      <rect x="36" y="36" width="328" height="428" rx="6" fill="${c2}" opacity="0.38" stroke="#E8C89B" stroke-opacity="0.45" stroke-width="2"/>
      <circle cx="200" cy="212" r="82" fill="${c2}" opacity="0.78"/>
      <rect x="132" y="310" width="136" height="108" rx="8" fill="${c3}" opacity="0.24"/>
    `;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" width="400" height="500">
  <defs>
    <linearGradient id="bg-${id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${c1}"/>
      <stop offset="100%" stop-color="${c2}"/>
    </linearGradient>
    <linearGradient id="sky-${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${c2}"/>
      <stop offset="62%" stop-color="${c3}"/>
      <stop offset="100%" stop-color="${c1}"/>
    </linearGradient>
    <radialGradient id="glowrad-${id}" cx="45%" cy="40%" r="58%">
      <stop offset="0%" stop-color="${c2}" stop-opacity="0.95"/>
      <stop offset="55%" stop-color="${c1}" stop-opacity="0.52"/>
      <stop offset="100%" stop-color="#14100E" stop-opacity="0"/>
    </radialGradient>
    <filter id="glow-${id}">
      <feDropShadow dx="0" dy="0" stdDeviation="1.2" flood-color="${c3}" flood-opacity="0.45"/>
    </filter>
  </defs>
  ${inner}
</svg>`;
}

// Emit compact deterministic SQL call for 256-dim halfvec embedding (keeps migration < 200 KB vs 1 MB Amplify limit)
function makeEmbeddingSqlCall(hueDeg, warmth, isoTier, widthMm, heightMm, styleIdx, seedNum) {
  return `private.synth_curatorial_halfvec(${Number(hueDeg).toFixed(2)}, ${Number(warmth).toFixed(2)}, ${isoTier}, ${widthMm}, ${heightMm}, ${styleIdx}, ${seedNum})`;
}

const STYLE_CATALOG = [
  { family: 'cyanotype', medium: 'Prussian-Blue Cyanotype on Cotton Rag', iso: 1, maxLux: 50, cap: 15000, palettes: [['#0B3968', '#1D5E9A', '#E8F0F8'], ['#092D54', '#2C6BA0', '#EBF2F7']], hue: 211, warmth: -0.8 },
  { family: 'ukiyoe', medium: 'Nishiki-e Polychrome Woodblock on Mulberry Paper', iso: 1, maxLux: 50, cap: 18000, palettes: [['#B5442A', '#1E3F66', '#EFE5D1'], ['#264653', '#E76F51', '#F3EBD8']], hue: 20, warmth: 0.35 },
  { family: 'watercolor', medium: 'Transparent Watercolor Wash on Cold-Press Paper', iso: 1, maxLux: 50, cap: 16000, palettes: [['#2F6680', '#D8A45B', '#F4EFE4'], ['#4B6B58', '#D69F58', '#F4EFE6']], hue: 185, warmth: -0.15 },
  { family: 'textile', medium: 'Natural Sukumo Indigo & Madder Dyed Bast Textile', iso: 1, maxLux: 45, cap: 14000, palettes: [['#13294B', '#3A608F', '#EAE4D7'], ['#23395B', '#6B2D28', '#EFE8DC']], hue: 220, warmth: -0.68 },
  { family: 'sumie', medium: 'Pine-Soot Sumi Ink Wash on Sized Kozo Scroll', iso: 1, maxLux: 50, cap: 15000, palettes: [['#1E2022', '#6F7378', '#EDE7DA'], ['#252320', '#7B746B', '#F0EAE0']], hue: 40, warmth: -0.05 },
  { family: 'bauhaus', medium: 'Casein Tempera & Geometric Pigment on Panel', iso: 2, maxLux: 150, cap: 68000, palettes: [['#1F3B73', '#D9A02B', '#B83A2D'], ['#D99B26', '#2A5C8A', '#C8523B']], hue: 39, warmth: 0.5 },
  { family: 'chiaroscuro', medium: 'Varnished Oil & Lapis Glaze on Stretched Linen', iso: 3, maxLux: 200, cap: 120000, palettes: [['#1D3E6E', '#D8A63A', '#2A211B'], ['#E09F3E', '#543828', '#335C67']], hue: 38, warmth: 0.7 },
  { family: 'bronze', medium: 'Lost-Wax Patinated Bronze & Copper Relief', iso: 3, maxLux: 300, cap: 250000, palettes: [['#6E4726', '#A67542', '#261A12'], ['#523A28', '#9A7148', '#1F1712']], hue: 30, warmth: 0.65 },
];

const MOTIF_PREFIXES = [
  'Estuary', 'Solstice', 'Nocturne', 'Archipelago', 'Meridian', 'littoral', 'Equinox', 'Monolith',
  'Botanical', 'Tidal', 'Harbor', 'Cloister', 'Terrace', 'Pavilion', 'Horizon', 'Prism',
  'Cadence', 'Cipher', 'Vesper', 'Loom', 'Caldera', 'Fjord', 'Strata', 'Alcove',
];
const MOTIF_NOUNS = [
  'Study', 'Folio', 'Elevation', 'Plate', 'Fragment', 'Variation', 'Monograph', 'Triptych Panel',
  'Cartography', ' Herbarium', 'Relief', 'Impression', 'Etching', ' Wash', 'Chronicle', 'Specimen',
];
const ARTIST_SURNAMES = [
  'Kondo', 'Lindqvist', 'Okafor', 'vasquez', 'Sato', 'Rostova', 'Al-Mansoor', 'Kowalski',
  'Delacroix', 'Takahashi', 'Benitez', 'Verhoeven', 'Ndiaye', 'Bergman', 'Chakraborty', 'Moreau',
];

// Write 48 SVG plates (1..14 from HERO_WORKS, 15..48 from curated style presets)
for (let p = 1; p <= 48; p++) {
  const plateName = `plate-${String(p).padStart(2, '0')}.svg`;
  let spec;
  if (p <= HERO_WORKS.length) {
    spec = HERO_WORKS[p - 1];
  } else {
    const st = STYLE_CATALOG[(p - 1) % STYLE_CATALOG.length];
    spec = { styleFamily: st.family, palette: st.palettes[(p >> 3) % st.palettes.length] };
  }
  fs.writeFileSync(path.join(ART_DIR, plateName), renderPlateSvg(p, spec), 'utf8');
}

function sqlEsc(str) {
  return "'" + String(str).replace(/'/g, "''") + "'";
}

const artworkRows = [];
const consignmentRows = [];
const placementRows = [];

// 1. Add 14 Hero Works
HERO_WORKS.forEach((h, idx) => {
  const plateAsset = `/art/plate-${String(idx + 1).padStart(2, '0')}.svg`;
  const vecSql = makeEmbeddingSqlCall(h.hueDeg, h.warmth, h.isoTier, h.widthMm, h.heightMm, idx % 8, idx + 1);
  artworkRows.push(
    `(${sqlEsc(h.id)}, 'mfa-spring-2027', ${sqlEsc(h.artistSlug)}, ${sqlEsc(h.title)}, ${sqlEsc(h.publicAttribution)}, ${sqlEsc(h.mediumClass)}, ${h.isoTier}, ${h.widthMm}, ${h.heightMm}, ${h.weightKg}, ${h.maxLux}, ${h.annualLuxHrCap}, ${h.priorYtdLuxHrs}, ${sqlEsc(plateAsset)}, ARRAY[${h.palette.map(sqlEsc).join(',')}], ${vecSql})`
  );
  consignmentRows.push(
    `(${sqlEsc(h.id)}, 'mfa-spring-2027', ${sqlEsc(h.artistSlug)}, ${sqlEsc(h.legalName)}, ${sqlEsc(h.lenderCollection)}, ${sqlEsc(h.lenderAddress)}, ${h.reserveCents}, ${h.appraisalCents}, ${h.splitBp})`
  );
  if (h.mounted) {
    const xRange = `[${h.mounted.x0},${h.mounted.x0 + h.widthMm})`;
    const yRange = `[${h.mounted.y0},${h.mounted.y0 + h.heightMm})`;
    placementRows.push(
      `(${sqlEsc('pl-' + h.id)}, 'canonical', 'mfa-spring-2027', ${sqlEsc(h.mounted.wallId)}, ${sqlEsc(h.id)}, ${sqlEsc(h.mounted.dates)}::daterange, ${sqlEsc(xRange)}::int4range, ${sqlEsc(yRange)}::int4range, 'MOUNTED')`
    );
  }
});

// 2. Add art-015 (Already Mounted on East Conservation Wall for overlapping dates so double-loan 23P01 test works live!)
// Plus art-016..art-600 (586 vault & open-call works!)
const rand = mulberry32(20261225);
for (let n = 15; n <= 600; n++) {
  const id = `art-${String(n).padStart(3, '0')}`;
  const stIdx = (n - 1) % STYLE_CATALOG.length;
  const st = STYLE_CATALOG[stIdx];
  const pal = st.palettes[(n >> 2) % st.palettes.length];
  const plateNum = ((n - 1) % 34) + 15; // plates 15..48
  const plateAsset = `/art/plate-${String(plateNum).padStart(2, '0')}.svg`;

  const pfx = MOTIF_PREFIXES[n % MOTIF_PREFIXES.length];
  const noun = MOTIF_NOUNS[(n * 7) % MOTIF_NOUNS.length];
  const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][n % 8];
  const title = `${pfx.charAt(0).toUpperCase() + pfx.slice(1)} ${noun.trim()} ${roman} (#${n})`;
  const surname = ARTIST_SURNAMES[(n * 3) % ARTIST_SURNAMES.length];
  const isMayaExtra = n === 16 || n === 24; // Give Artist Maya 3 total pieces in the salon!
  const artistSlug = isMayaExtra ? 'maya-chen' : `applicant-${String((n % 118) + 1).padStart(3, '0')}`;
  const legalName = isMayaExtra
    ? 'Maya Lin-Chen (MFA Printmaking Studio 4B)'
    : `${surname.charAt(0).toUpperCase() + surname.slice(1)} Studio Archive (Applicant #${(n % 118) + 1})`;
  const publicAttr = n <= 80 ? `Open-Call Shortlist #S-${n}` : `University Study Vault #V-${n}`;

  const widthMm = 360 + ((n * 37) % 420); // 360mm..780mm
  const heightMm = 360 + ((n * 53) % 400); // 360mm..760mm
  const weightKg = Number(((widthMm * heightMm) / 85000 + 1.4).toFixed(1));
  const priorYtd = Math.round(rand() * (st.cap * 0.45));
  const hueJitter = (st.hue + (rand() - 0.5) * 28 + 360) % 360;
  const vecSql = makeEmbeddingSqlCall(hueJitter, st.warmth, st.iso, widthMm, heightMm, stIdx, n);

  const reserveCents = (45 + ((n * 19) % 340)) * 10000; // $450 .. $3,850
  const appraisalCents = Math.round(reserveCents * 1.55);

  artworkRows.push(
    `(${sqlEsc(id)}, 'mfa-spring-2027', ${sqlEsc(artistSlug)}, ${sqlEsc(title)}, ${sqlEsc(publicAttr)}, ${sqlEsc(st.medium)}, ${st.iso}, ${widthMm}, ${heightMm}, ${weightKg}, ${st.maxLux}, ${st.cap}, ${priorYtd}, ${sqlEsc(plateAsset)}, ARRAY[${pal.map(sqlEsc).join(',')}], ${vecSql})`
  );
  consignmentRows.push(
    `(${sqlEsc(id)}, 'mfa-spring-2027', ${sqlEsc(artistSlug)}, ${sqlEsc(legalName)}, ${sqlEsc(isMayaExtra ? 'Artist Direct Consignment (Maya Lin-Chen)' : 'Regional Loan & MFA Open Call')}, ${sqlEsc(`${100 + n} Archival Way, Unit ${(n % 12) + 1}, Boston, MA`)}, ${reserveCents}, ${appraisalCents}, 7000)`
  );

  if (n === 15) {
    // Mounted on East Conservation Wall during [2027-03-15, 2027-05-01) so attempting to mount art-015 on North Wall for [2027-03-10, 2027-04-25) triggers real PG17 zero_overlapping_show_loan 23P01!
    placementRows.push(
      `('pl-art-015-east', 'canonical', 'mfa-spring-2027', 'wall-east', 'art-015', '[2027-03-15,2027-05-01)'::daterange, '[600,1120)'::int4range, '[1050,1580)'::int4range, 'MOUNTED')`
    );
  }
}

const seedSql = `-- Deterministic 600-Artwork SalonPact Vault & Canonical North Limestone Wall Seed (<200 KB compact PG17 vector synthesizer)
CREATE OR REPLACE FUNCTION private.synth_curatorial_halfvec(
  p_hue numeric,
  p_warmth numeric,
  p_iso int,
  p_w int,
  p_h int,
  p_style int,
  p_seed int
)
RETURNS extensions.halfvec(256)
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $$
DECLARE
  v_rad    float8 := (p_hue::float8 * pi()) / 180.0;
  v_aspect float8 := p_w::float8 / greatest(1.0, p_h::float8);
  v_vals   float8[] := ARRAY[]::float8[];
  v_norm   float8 := 0.0;
  v_i      int;
  v_band   int;
  v_freq   int;
  v_val    float8;
  v_txt    text;
BEGIN
  FOR v_i IN 0..255 LOOP
    v_freq := (v_i % 16) + 1;
    v_band := v_i / 32;
    v_val  := 0.0;
    IF v_band = 0 THEN
      v_val := cos(v_rad * v_freq) * 0.85 + (p_warmth::float8 * 0.30);
    ELSIF v_band = 1 THEN
      v_val := sin(v_rad * v_freq) * 0.85 - (p_warmth::float8 * 0.25);
    ELSIF v_band = 2 THEN
      v_val := (CASE WHEN p_iso = 1 THEN 0.75 WHEN p_iso = 2 THEN 0.10 ELSE -0.65 END) * cos(v_i * 0.4);
    ELSIF v_band = 3 THEN
      v_val := (v_aspect - 1.0) * 0.90 * sin(v_i * 0.5);
    ELSIF v_band = least(7, 4 + (p_style % 4)) THEN
      v_val := 0.72 * cos(v_i * 0.7);
    END IF;
    v_val := v_val + (sin((p_seed * 131 + v_i * 37)::float8) * 0.07);
    v_vals := array_append(v_vals, v_val);
    v_norm := v_norm + (v_val * v_val);
  END LOOP;

  v_norm := sqrt(v_norm);
  IF v_norm < 1e-9 THEN
    v_norm := 1.0;
  END IF;

  SELECT '[' || string_agg(round((u.x / v_norm)::numeric, 4)::text, ',' ORDER BY u.ord) || ']'
  INTO v_txt
  FROM unnest(v_vals) WITH ORDINALITY AS u(x, ord);

  RETURN v_txt::extensions.halfvec(256);
END;
$$;

INSERT INTO public.salons (id, title, venue_name, phase, show_dates)
VALUES (
  'mfa-spring-2027',
  'Spring 2027 Archival Paper & Open-Call Salon',
  'University MFA & Works-on-Paper Teaching Gallery',
  'CURATION',
  '[2027-03-10,2027-04-25)'::daterange
);

INSERT INTO public.gallery_walls (id, salon_id, title, width_mm, height_mm, open_hrs_per_day, stud_x_spans, ambient_lux, rh_pct)
VALUES
  ('wall-north', 'mfa-spring-2027', 'North Limestone Main Wall (9.0m × 3.6m)', 9000, 3600, 8.0, '{[400,450),[1600,1650),[2800,2850),[4000,4050),[5200,5250),[6400,6450),[7600,7650),[8600,8650)}' ::int4multirange, 26.0, 48.0),
  ('wall-east',  'mfa-spring-2027', 'East Shaded Paper Alcove (6.8m × 3.4m)', 6800, 3400, 8.0, '{[500,550),[2100,2150),[3700,3750),[5300,5350)}'::int4multirange, 22.0, 47.0);

INSERT INTO public.track_spotlights (id, sandbox_id, wall_id, label, rail_x_mm, mount_y_mm, setback_z_mm, aim_x_mm, aim_y_mm, intensity_cd, dimmer_pct, beam_half_deg, uv_filtered)
VALUES
  ('spot-1', 'canonical', 'wall-north', 'Track S1 (West Wash)',   2350, 3450, 1800, 2660, 1680, 640.0, 96, 23.0, true),
  ('spot-2', 'canonical', 'wall-north', 'Track S2 (Center Beam)', 3220, 3450, 1800, 2790, 1690, 640.0, 96, 23.0, true),
  ('spot-3', 'canonical', 'wall-north', 'Track S3 (East Oils)',   6850, 3450, 1800, 6920, 1280, 720.0, 88, 25.0, true);

INSERT INTO public.artworks (
  id, salon_id, artist_user_id, title, public_attribution, medium_class,
  iso_sensitivity_tier, width_mm, height_mm, weight_kg, max_lux, annual_lux_hr_cap,
  prior_ytd_lux_hrs, plate_asset, palette_hex, curatorial_vec
) VALUES
${artworkRows.join(',\n')};

INSERT INTO public.artwork_sealed_consignment (
  artwork_id, salon_id, artist_user_id, artist_legal_name, lender_collection,
  lender_address, reserve_price_cents, insurance_appraisal_cents, coop_split_bp
) VALUES
${consignmentRows.join(',\n')};

INSERT INTO public.wall_placements (
  id, sandbox_id, salon_id, wall_id, artwork_id, show_dates, x_frame_mm, y_frame_mm, hang_state
) VALUES
${placementRows.join(',\n')};

-- Seed baseline COI graph edges (using logical persona keys + rebound dynamically when real Better Auth demo users bind)
INSERT INTO public.coi_edges (salon_id, user_a, user_b, relation, note)
VALUES
  ('mfa-spring-2027', 'juror-dr-lin', 'julian-vance',    'mfa_advisor',   'Dr. Marcus Lin is direct MFA Thesis Advisor to Julian Vance (1-Hop Conflict)'),
  ('mfa-spring-2027', 'juror-dr-lin', 'prof-kenji-sato', 'mfa_advisor',   'Dr. Marcus Lin co-advised Prof. Kenji Sato postdoctoral print fellowship'),
  ('mfa-spring-2027', 'prof-kenji-sato', 'maya-chen',    'shared_studio', 'Prof. Sato co-founded Riverfront Foundry Press with Maya Lin-Chen (2-Hop Conflict)');

INSERT INTO public.coi_recusal_closure (salon_id, juror_user_id, artist_user_id, hop_count, via_user_id)
VALUES
  ('mfa-spring-2027', 'juror-dr-lin', 'julian-vance', 1, NULL),
  ('mfa-spring-2027', 'juror-dr-lin', 'maya-chen',    2, 'prof-kenji-sato');
`;

const outSqlPath = path.join(ROOT, 'migrations', '20261225143507_seed_salonpact_600_artwork_vault.sql');
fs.writeFileSync(outSqlPath, seedSql, 'utf8');
console.log(`Generated 48 SVG plates in public/art/ and compact 600-artwork SQL seed (${(seedSql.length / 1024).toFixed(1)} KB) at ${outSqlPath}`);
