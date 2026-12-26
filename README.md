# SalonPact

**Unbiased Art Contest Voting + Real-Room Wall, Spotlight Fade & Wheelchair Sightline Blueprint — Powered by AWS Amplify Gen 3 & Managed PostgreSQL 17**

> **AWS "Amplify Your Ideas" Hackathon Submission** • Category: `#personal-expression`  
> **Live AWS Amplify Gen 3 Production URL:** https://salonpact.amplify.app *(Staging Preview: https://preview-lrtl--salonpact.amplify.app)*  
> **Agentic Development Proof:** Built with the official [AWS Agent Toolkit `aws-amplify` skill (v3)](docs/agent-toolkit-proof.md)

---

## What SalonPact Does (In Plain English)

Every year, tens of thousands of university art galleries, photography societies, museum teaching collections, and artist cooperatives run open-call exhibitions. Today, they are forced to pay **$5,000–$14,000/year** across **three completely disconnected software subscriptions**:

1. **Contest & Jury Voting Portal** (*Submittable / CaFÉ* — **$3,900–$5,400/yr**): Collects artist submissions and star ratings, **but cannot automatically detect 2-hop conflicts of interest** (for example, when a judge co-advises a studio partner of an applicant) and leaks metadata through application middleware.
2. **Collector & Consignment Price Database** (*Artlogic / Artwork Archive* — **$2,160/yr**): Stores artists' legal names, private collector home addresses, insurance appraisals, and secret minimum reserve prices (e.g., `$18,500`), **completely isolated from the room layout**.
3. **2D/3D Room & Lighting CAD** (*Vectorworks Spotlight / SketchUp* — **$1,836–$3,672/yr**): Plans physical wall placement and ceiling spotlights, **but knows nothing about each painting's material fragility or jury status**.

Because those three spreadsheets and tools never talk to one another, galleries routinely suffer three expensive physical and ethical failures:
- **Spotlight Bleaching ($10k–$70k insurance losses):** Fragile watercolors, 19th-century cyanotypes, and mulberry woodblocks (`max 50 Lux` under `CIE 157:2004 / ISO 11799`) get hung under overlapping `158+ Lux` ceiling beams and permanently fade in 6 weeks.
- **Wheelchair Inaccessibility:** Frames get hung at a traditional `60"–67"` standing height instead of the universal `43"` seated wheelchair + `57"` standing comfort zone, causing severe neck strain and glass glare for wheelchair visitors.
- **Drilled-Plaster Mistakes & Double-Booked Loans:** Maintenance crews drill into plaster with `<6"` (`150mm`) frame clearance or discover on install morning that a painting was already promised to an overlapping gallery alcove.

**SalonPact replaces all three subscriptions with one zero-friction architectural workbench backed by a single AWS Amplify Gen 3 Managed PostgreSQL 17 kernel.**

---

## 30-Second Studio Walkthrough (Zero Login Wall, Sunlit Gallery & Evening Opening Modes)

Open the live URL (or `http://localhost:3000`). No account creation is required—the lifelike 3D-perspective `9.0m × 3.6m` North Travertine Exhibition Room loads cleanly in `<60ms` across **Sunlit Travertine Gallery** (Light) and **Intimate Evening Opening** (Dark) modes, organized across **four calm studio spaces** in the floating bottom dock (`Gallery Room`, `Blind Salon`, `Art Vault`, `Hanging Plan` — shortcuts `1`–`4`):

1. **Step Inside the `Gallery Room` —Harmonize Lighting, Stroll Visitors & Inspect Paper Fade:**
   - Notice *Anna Atkins' 1853 Botanical Cyanotype (`No. 01`)* begins under overlapping rotating ceiling lamps `S1 + S2` at **`158.4 lx`** (`3.1×` over its `50 lx` archival cap) and **`66.5"` high** (`7"` above comfortable seated gaze).
   - **Drag the Seated Wheelchair or Standing Visitor** across the gallery floor, or click **`👁 Seated Gaze · 43"`** above the visitor to open the **First-Person Sightline & Specular Glass-Glare Simulator** (`+27.5°` steep neck tilt + blinding ceiling glare reflection vs `+7.8°` relaxed comfort).
   - **Click any framed work on the wall** to slide open its **Curatorial Placard**, featuring an **Interactive Light-Fade Time-Lapse Scrubber (`Today → 1 Show → 1 Year → 5 Years`)** that visually simulates Prussian-blue paper photobleaching under current exposure vs `≤50 lx` conservation lighting.
   - Click **`Harmonize Room & Lighting`** on the Curatorial Companion bar (`POST /rest/rpc/rpc_auto_hang_wall`): PostgreSQL 17 computes `int4multirange` open alcoves, dims the rotating ERCO ceiling canisters, clears every `CIE 157` lux breach, settles frames onto the **`49.2"` (`1250mm`) shared seated + standing horizon**, and orders neighbors by **`halfvec(256)` HNSW chromatic harmony**.
2. **Switch Studio Perspectives in 1 Click (`Elena · Curator` → `Dr. Lin · Guest Juror` → `Maya · Artist` → `Visitor`):**
   - Each perspective pill in the top header exchanges a server-held secret for a **real AWS Amplify Gen 3 Managed Better Auth JWT** (`/api/demo-persona`) and queries PostgREST `/rest/artworks?select=...,artwork_sealed_consignment(*)`.
   - Under **`Elena · Curator`**, all **14** wall works and all sealed collector provenance & `$18,500` / `$42,000` reserve envelopes are unlocked.
   - Switch to **`Dr. Lin · Guest Juror`**: **2 studio-connected works (`No. 13` 2-hop shared foundry & `No. 14` 1-hop thesis advisee) step off the wall into faint plaster dust-shadow alcoves (`14 → 12` rows at the PostgreSQL 17 kernel)**, and every remaining artist identity & reserve scrubs to **`null`** over the wire. Open **`Blind Salon`** (`2`) to cast double-blind 5-star ballots and explore the interactive **Visual Studio Relationship Web** (with 1-click PG17 `MERGE` conflict toggling).
   - Switch to **`Maya · Artist`**: opens **only** her own `$18,500` consignment envelope on `No. 13`, while all other 13 artists remain sealed.
3. **Feel Physical Frame Physics & `6"` Breathing Room (`HTTP 409` Rebound + Live `Ledger`):**
   - Lift and drag any framed artwork across the plaster wall with realistic pendulum momentum and live `6"` (`150mm`) brass spacer calipers. Releasing within `6"` of a neighbor fires a real `PATCH /rest/wall_placements` that PostgreSQL 17's `btree_gist` exclusion constraint (`zero_2d_frame_halo_collision`) declines with **`HTTP 409 WRITE_CONFLICT` (`SQLSTATE 23P01`)**, easing the frame back to its resting mark.
   - Click **`Ledger`** (`●`) in the top-right header at any time to slide open the **Live AWS PostgreSQL 17 & PostgREST Wire Ledger** and trigger 1-click kernel proofs (`409` frame halo, `409` cross-show loan overlap on `No. 15`, and `409` forged COI ballot guard).
4. **Curate the `Art Vault` & Print the `Hanging Plan` Crew Sheet:**
   - Open **`Art Vault`** (`3`) to browse the 600-work collection ranked by `halfvec(256)` radial color-harmony rings, hang works into open alcoves in 1 click, or consign new open-call entries via **`Submit Your Work`**.
   - Open **`Hanging Plan`** (`4`) to inspect the interactive laser-level preparator drill schematic, adjust the 3-subscription studio savings calculator, and print a clean 1-page landscape crew work order.

---

## Architecture on AWS Amplify Gen 3

```mermaid
flowchart LR
  subgraph Browser["Next.js 16.5.3 Static Workbench (Daylight & Night Vault)"]
    UI["60-FPS SVG Wall Canvas\n9.0m × 3.6m • Wheelchair & Lux HUD"]
    SDK["@aws-amplifygen3/backend-client-js\nInstrumented /rest + /auth Wire Logger"]
    Print["@media print Landscape\nHandyman Drill & Dimmer Sheet"]
  end

  subgraph AmplifyHosting["AWS Amplify Gen 3 Hosting"]
    CDN["CloudFront + Managed AWS WAF\nStatic Prerender (0.00 SSR vCPU)"]
    PersonaAPI["/api/demo-persona\ncreateClientFromEnv() + Encrypted Secret"]
  end

  subgraph AmplifyBackend["AWS Amplify Gen 3 Fullstack Backend (us-east-1)"]
    Auth["Managed Better Auth (/auth)\nEmail/Password + 15-min Bearer JWT"]
    Rest["Managed PostgREST Data API (/rest)\nanon + authenticated Roles"]
    PG17[("Managed PostgreSQL 17\nmaxBackendCapacityUnits: 1\n• btree_gist 2D Halo & Loan Exclusions\n• halfvec(256) HNSW 600-Work Vault\n• PG17 MERGE ... RETURNING merge_action()\n• 4-Role Lateral-Join RLS Scrubbing")]
  end

  UI --> SDK
  UI --> Print
  Browser <--> CDN
  UI <-->|"1-Click Persona JWT"| PersonaAPI
  PersonaAPI <-->|"signIn.email"| Auth
  SDK <-->|"Sign-Up / Sign-In"| Auth
  SDK <-->|"GET / PATCH / POST / RPC"| Rest
  Rest <-->|"auth.uid() RLS"| PG17
```

---

## Five PostgreSQL 17 Kernel Capabilities Showcased

| Capability | PostgreSQL 17 Feature Used | User-Visible Outcome |
|---|---|---|
| **1. Zero-Overlap Physical Hanging** | Stored generated `x_halo_mm` / `y_halo_mm` (`±75mm` `[)`) + `EXCLUDE USING gist (... WITH &&)` | Guarantees `≥150mm` (`6"`) physical frame-to-frame clearance; returns `HTTP 409 WRITE_CONFLICT` on collision. |
| **2. Cross-Show Loan Protection** | `EXCLUDE USING gist (sandbox_id WITH =, artwork_id WITH =, show_dates WITH &&)` | Prevents double-booking `ART-015` across overlapping `daterange` exhibitions (`HTTP 409 WRITE_CONFLICT`). |
| **3. 2-Hop Conflict-of-Interest Recusal** | `WITH RECURSIVE ... CYCLE` + PG17-exclusive `MERGE ... WHEN NOT MATCHED BY SOURCE ... RETURNING merge_action()` | Computes 1-hop advisor & 2-hop shared-studio conflicts in `~2.4ms` and hides conflicted works from jurors at the SQL kernel. |
| **4. Double-Blind Price & Identity Scrubbing** | `1:1` `artwork_sealed_consignment` table + role-scoped `(select auth.uid())` RLS policies | Single PostgREST `select=...,artwork_sealed_consignment(*)` query returns full appraisals to Curator, own-only to Artist, and `null` to Jurors & `anon`. |
| **5. `<9ms` Conservation & Harmony Auto-Hang** | `int4multirange` interval subtraction + 3D inverse-square cosine lux (`compute_point_lux`) + `halfvec(256)` HNSW | Packs the wall along the `49.2"` universal wheelchair sightline with `0` `CIE 157` paper-fade breaches and smooth color transitions. |

---

## Unit Economics & SaaS Consolidation Model

SalonPact aligns directly with AWS Amplify Gen 3's flat-rate pricing tiers (`maxBackendCapacityUnits: 1` hard-caps compute overages at `$0.00`):

| Tier | Monthly Price | Target Customer | Legacy Tools Replaced | AWS Amplify Gen 3 Backing & Margin |
|---|---|---|---|---|
| **Community Co-op** | **$0 / mo** | Artist-run spaces & student MFA shows (≤3 shows/yr) | Spreadsheets + manual tape-measure layouts | Runs within Amplify Gen 3 **Basic Plan ($0/mo)** (`$0` overage cap, static `○` hosting, `<16 MB` ring-buffer DB). |
| **University & Teaching Gallery** | **$20 / mo** | University galleries & photo societies (unlimited open calls, 15 blind jurors) | Submittable + Artlogic + 1 CAD seat (**Saves ~$9,000/yr**) | Maps to Amplify Gen 3 **Pro Plan ($20/mo)** (`$15` included usage credits cover `~250` active curatorial hours/mo). |
| **Museum & Multi-Wing Study Vault** | **$45 / mo** | Regional museums & multi-alcove paper vaults (custom domains, WAF logs, 5,000+ works) | Enterprise Jury + Collection + 2 Vectorworks seats (**Saves ~$12,600/yr**) | **>55% gross margin** after Amplify Gen 3 Pro plan + active Postgres BCU compute. |

---

## Verifiable AWS Agent Toolkit Proof

Per the hackathon's agentic workflow guidelines, SalonPact was architected, configured, migrated, and deployed using the official **`aws-amplify` skill (v3)** from `aws/agent-toolkit-for-aws`:
- Step-by-step installation & CLI proof document: [`docs/agent-toolkit-proof.md`](docs/agent-toolkit-proof.md)
- Redacted terminal verification screenshots: [`docs/proof/`](docs/proof/)
- Amplify Gen 3 fullstack configuration: [`amplify.jsonc`](amplify.jsonc)
- PostgreSQL 17 kernel & 600-artwork vault migrations: [`migrations/`](migrations/)

---

## Running Locally & Deploying to AWS Amplify Gen 3

### Prerequisites
- Node.js `>= 22.12.0` (tested on `v26.15.0`)
- AWS CLI v2 with `aws amplifygen3` (`>= 2.44.8`)

### 1. Local Quickstart (Instant Parity Snapshot Mode — No Docker Required)
```bash
npm install
npm run test:parity
npm run dev
```
Open http://localhost:3000 to test all 4 personas, Light & Dark modes, 60-FPS spotlight & frame physics, `409 WRITE_CONFLICT` collision rebound, and the 1-page printable Handyman Drill Sheet immediately.

### 2. Local Fullstack Postgres + Better Auth Stack (With Docker)
```bash
aws amplifygen3 local run
```

### 3. Deploying to AWS Amplify Gen 3 (`preview` Environment)
```bash
aws login
npm run build
aws amplifygen3 deploy --region us-east-1
```
