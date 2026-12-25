# Official Proof of AWS Agent Toolkit & `aws-amplify` Skill Integration

**Project:** **SalonPact** — Architectural Exhibition Wall-Blueprint, Spotlight Conservation (`CIE 157:2004`), Wheelchair Sightline (`ADA 43"`), & Double-Blind Jury Workbench  
**Hackathon:** AWS *"Amplify Your Ideas"* (`#personal-expression`)  
**Stack:** AWS Amplify Gen 3 (`amplify.jsonc`, `aws amplifygen3`, Managed PostgreSQL 17, PostgREST `/rest` Data API, Row-Level Security, Managed Better Auth, `@aws-amplifygen3/adapter-nextjs`)

---

## 1. AWS CLI v2 (`aws login`) + AWS Agent Toolkit Installation & MCP Setup

During project initialization on Windows 11 (`aws-cli/2.44.8`, `Node.js v26.15.0`), we authenticated to `us-east-1` via `aws login` and enabled the official **AWS Agent Toolkit** (`aws-amplify` skill `v3` + AWS MCP Server connection + automatic skill update hooks), alongside local workspace skill provisioning from `https://github.com/aws/agent-toolkit-for-aws`:

### Step A — Selecting & Installing `[3/26] aws-amplify` via AWS Agent Toolkit
![Installing AWS Amplify Skill via AWS Agent Toolkit](./proof/02-installing-aws-amplify-skill.png)

### Step B — Skills Installed to `.agents/skills/` & AWS MCP Server Configured (`us-east-1`)
![AWS Skills and MCP Server Configured](./proof/03-skills-and-mcp-configured.png)

### Step C — Automatic Skill Update Hooks Enabled
![Automatic Skill Update Hooks Installed](./proof/04-auto-update-hooks-complete.png)

---

## 2. Workspace Skill Provisioning Log (`aws/agent-toolkit-for-aws`)

In addition to global agent registration (`~/.agents/skills/aws-amplify`), we provisioned the `aws-amplify` skill directly into the repository workspace so every Amplify Gen 3 decision followed the official `version: "3"` reference specification:

```text
$ npx -y skills add https://github.com/aws/agent-toolkit-for-aws --skill aws-amplify -y

•   antigravity  Agent detected — installing non-interactively
|
o  Source: https://github.com/aws/agent-toolkit-for-aws.git
•  Discovering skills… Found 185 skills
•  Selected 1 skill: aws-amplify
*  Installed 1 skill
|    ✓ aws-amplify (copied)
|      → ~\Downloads\new\salonpact\.agents\skills\aws-amplify
```

---

## 3. Concrete Architectural Decisions Driven Directly by the `aws-amplify` Skill

Loading `SKILL.md` and its bundled Gen 3 references (`getting-started.md`, `backend-start.md`, `backend-deploy.md`, `backend-auth-grants-rls.md`, `backend-auth-policies.md`, `backend-auth-config.md`, `backend-sdk-client.md`, `backend-sdk-auth.md`, `backend-postgres-best-practices.md`) governed our entire implementation:

1. **Gen 3 Full-Stack Scaffolding (`aws amplifygen3 local init --type fullstack --app salonpact`):**
   - Configured declarative root `amplify.jsonc` (`deploy` via `npx @aws-amplifygen3/adapter-nextjs` outputting `.amplify/`, `backend.database` capped safely at `maxBackendCapacityUnits: 1` for `$0` Basic Plan compliance, and `backend.auth` with `emailAndPassword: { enabled: true }`).
2. **PostgreSQL 17 Allowlisted Extensions & `private` Definer Schema (`backend-postgres-best-practices.md` & `backend-auth-grants-rls.md`):**
   - Installed allowlisted extensions (`btree_gist`, `vector`, `pg_trgm`) via `CREATE EXTENSION IF NOT EXISTS "<name>" WITH SCHEMA extensions CASCADE;` (avoiding `postgis` for clean local/cloud parity).
   - Placed internal RLS role-lookup helpers in a dedicated `private` schema (`SET search_path = ''`, fully schema-qualified) so `/rest/rpc` never exposes internal helpers and `aws amplifygen3 db lint` passes cleanly.
3. **Managed Better Auth `text` User IDs & InitPlan-Cached RLS (`backend-migrations-create.md` Rule #10):**
   - Modeled all user foreign keys as `text` referencing `auth."user"(id) ON DELETE CASCADE` and wrapped every RLS identity check as `(SELECT auth.uid())` for single-evaluation PostgreSQL InitPlan caching.
   - Separated confidential collector appraisals, artist legal names, and reserve prices into a `1:1` child table (`public.artwork_sealed_consignment`) with strict row-level `SELECT` policies—allowing `GET /rest/artworks?select=*,artwork_sealed_consignment(*)` to scrub confidential fields cleanly to `null` for Blind Jurors and Public Visitors without `42501` column-grant errors.
4. **Browser SDK Inlining & Secret Isolation (`backend-page-with-login.md` & `core-var.md`):**
   - Inlined `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY` via `next.config.ts` `env` into `@aws-amplifygen3/backend-client-js` (`createClient`), while keeping server-only persona credentials strictly in Amplify Gen 3 encrypted secrets (`aws amplifygen3 var set --secret`).
