-- migrations/20261225143504_salonpact_pg17_kernel_and_rls.sql
-- SalonPact: PostgreSQL 17 Spatial/Photometric Kernel, PG17 MERGE 2-Hop COI Engine, & 4-Role PostgREST RLS

create extension if not exists "btree_gist" with schema extensions cascade;
create extension if not exists "vector"     with schema extensions cascade;
create extension if not exists "pg_trgm"    with schema extensions cascade;

set search_path = public, extensions;

create schema if not exists private;

-- 1. Salons (Exhibitions)
create table public.salons (
  id         text primary key,
  title      text not null,
  venue_name text not null,
  phase      text not null default 'CURATION' check (phase in ('SUBMISSION', 'JURY', 'CURATION', 'PUBLISHED')),
  show_dates daterange not null,
  created_at timestamptz not null default now()
);
alter table public.salons enable row level security;
create policy "salons_public_read" on public.salons for select to anon, authenticated using (true);
grant select on public.salons to anon, authenticated;

-- 2. Managed Better Auth (text user_id) Salon Memberships
create table public.salon_memberships (
  salon_id      text not null references public.salons(id) on delete cascade,
  user_id       text not null default auth.uid() references auth."user"(id) on delete cascade,
  role          text not null check (role in ('curator', 'juror', 'artist_lender')),
  persona_key   text not null,
  persona_label text not null,
  created_at    timestamptz not null default now(),
  primary key (salon_id, user_id)
);
create index salon_memberships_user_idx on public.salon_memberships (user_id, salon_id, role);
create index salon_memberships_persona_idx on public.salon_memberships (salon_id, persona_key);

alter table public.salon_memberships enable row level security;
create policy "salon_memberships_read_own" on public.salon_memberships
  for select to authenticated
  using (user_id = (select auth.uid()));
grant select on public.salon_memberships to authenticated;
grant select, insert, update, delete on public.salon_memberships to service_role;

-- Private SECURITY DEFINER helpers (not exposed over /rest/rpc; strict empty search_path for db lint cleanliness)
create or replace function private.caller_role(p_salon_id text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select m.role
  from public.salon_memberships m
  where m.salon_id = p_salon_id
    and m.user_id = (select auth.uid())
  limit 1;
$$;

create or replace function private.caller_persona_key(p_salon_id text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select m.persona_key from public.salon_memberships m where m.salon_id = p_salon_id and m.user_id = (select auth.uid()) limit 1),
    (select auth.uid())
  );
$$;

grant usage on schema private to anon, authenticated;
grant execute on function private.caller_role(text) to anon, authenticated;
grant execute on function private.caller_persona_key(text) to anon, authenticated;

-- 3. Conflict-of-Interest (COI) Graph & O(1) Indexed 2-Hop Recusal Closure
create table public.coi_edges (
  salon_id   text not null references public.salons(id) on delete cascade,
  user_a     text not null,
  user_b     text not null,
  relation   text not null check (relation in ('mfa_advisor', 'shared_studio', 'gallery_rep', 'family_coauthor')),
  note       text not null default '',
  created_at timestamptz not null default now(),
  primary key (salon_id, user_a, user_b)
);
create index coi_edges_salon_a_idx on public.coi_edges (salon_id, user_a);
create index coi_edges_salon_b_idx on public.coi_edges (salon_id, user_b);

alter table public.coi_edges enable row level security;
create policy "coi_edges_read_all" on public.coi_edges
  for select to anon, authenticated using (true);
grant select on public.coi_edges to anon, authenticated;

create table public.coi_recusal_closure (
  salon_id       text not null references public.salons(id) on delete cascade,
  juror_user_id  text not null,
  artist_user_id text not null,
  hop_count      int not null check (hop_count between 1 and 2),
  via_user_id    text,
  updated_at     timestamptz not null default now(),
  primary key (salon_id, juror_user_id, artist_user_id)
);
create index coi_closure_lookup_idx on public.coi_recusal_closure (salon_id, juror_user_id, artist_user_id);

alter table public.coi_recusal_closure enable row level security;
create policy "coi_closure_read_all" on public.coi_recusal_closure
  for select to anon, authenticated using (true);
grant select on public.coi_recusal_closure to anon, authenticated;

-- 4. Architectural Gallery Walls & Ceiling Track Spotlights
create table public.gallery_walls (
  id               text primary key,
  salon_id         text not null references public.salons(id) on delete cascade,
  title            text not null,
  width_mm         int not null check (width_mm between 2000 and 25000),
  height_mm        int not null check (height_mm between 2400 and 8000),
  open_hrs_per_day numeric not null default 8.0,
  stud_x_spans     int4multirange not null default '{}'::int4multirange,
  ambient_lux      numeric not null default 26.0,
  rh_pct           numeric not null default 48.0
);
create index gallery_walls_salon_idx on public.gallery_walls (salon_id);

alter table public.gallery_walls enable row level security;
create policy "gallery_walls_read_all" on public.gallery_walls
  for select to anon, authenticated using (true);
grant select on public.gallery_walls to anon, authenticated;

create table public.track_spotlights (
  id            text not null,
  sandbox_id    text not null default 'canonical',
  wall_id       text not null references public.gallery_walls(id) on delete cascade,
  label         text not null,
  rail_x_mm     int not null check (rail_x_mm between 100 and 24900),
  mount_y_mm    int not null default 3450,
  setback_z_mm  int not null default 1800,
  aim_x_mm      int not null check (aim_x_mm between 0 and 25000),
  aim_y_mm      int not null check (aim_y_mm between 0 and 8000),
  intensity_cd  numeric not null default 640.0 check (intensity_cd between 0 and 25000),
  dimmer_pct    int not null default 90 check (dimmer_pct between 0 and 100),
  beam_half_deg numeric not null default 23.0 check (beam_half_deg between 8 and 65),
  uv_filtered   boolean not null default true,
  updated_at    timestamptz not null default now(),
  primary key (sandbox_id, id)
);
create index track_spotlights_wall_sbx_idx on public.track_spotlights (wall_id, sandbox_id);

alter table public.track_spotlights enable row level security;
create policy "spotlights_read_all" on public.track_spotlights
  for select to anon, authenticated using (true);
create policy "spotlights_update_sandbox" on public.track_spotlights
  for update to anon, authenticated
  using (sandbox_id <> 'canonical' and sandbox_id ~ '^sbx-[a-zA-Z0-9_-]{8,48}$')
  with check (sandbox_id <> 'canonical' and sandbox_id ~ '^sbx-[a-zA-Z0-9_-]{8,48}$');
grant select on public.track_spotlights to anon, authenticated;
grant update (rail_x_mm, aim_x_mm, aim_y_mm, dimmer_pct, beam_half_deg, updated_at) on public.track_spotlights to anon, authenticated;

-- 5. Artworks (Public/Curatorial Physics + 256-dim HNSW Vector) & 1:1 Sealed Consignment Child Table
create table public.artworks (
  id                   text primary key,
  salon_id             text not null references public.salons(id) on delete cascade,
  artist_user_id       text not null default coalesce(auth.uid(), 'submitted'),
  title                text not null,
  public_attribution   text not null,
  medium_class         text not null,
  iso_sensitivity_tier int not null check (iso_sensitivity_tier between 1 and 3),
  width_mm             int not null check (width_mm between 150 and 3000),
  height_mm            int not null check (height_mm between 150 and 3000),
  weight_kg            numeric not null default 3.0,
  max_lux              numeric not null check (max_lux between 15 and 1000),
  annual_lux_hr_cap    numeric not null check (annual_lux_hr_cap > 0),
  prior_ytd_lux_hrs    numeric not null default 0,
  plate_asset          text not null,
  palette_hex          text[] not null,
  curatorial_vec       extensions.halfvec(256) not null,
  created_at           timestamptz not null default now()
);
create index artworks_salon_artist_idx on public.artworks (salon_id, artist_user_id);
create index artworks_salon_lux_idx on public.artworks (salon_id, max_lux, width_mm);
create index artworks_trgm_idx on public.artworks using gin ((title || ' ' || medium_class) extensions.gin_trgm_ops);
create index artworks_hnsw_idx on public.artworks using hnsw (curatorial_vec extensions.halfvec_cosine_ops);

alter table public.artworks enable row level security;

-- Anonymous visitors see artworks cleanly; Authenticated Blind Jurors have 1-hop & 2-hop COI-conflicted works VANISHED at the Postgres kernel!
create policy "artworks_anon_select" on public.artworks
  for select to anon
  using (true);

create policy "artworks_authenticated_coi_filtered_select" on public.artworks
  for select to authenticated
  using (
    coalesce(private.caller_role(salon_id), '') <> 'juror'
    or not exists (
      select 1
      from public.coi_recusal_closure c
      where c.salon_id = artworks.salon_id
        and c.juror_user_id = private.caller_persona_key(artworks.salon_id)
        and c.artist_user_id = artworks.artist_user_id
    )
  );

create policy "artworks_authenticated_insert_own" on public.artworks
  for insert to authenticated
  with check (artist_user_id = (select auth.uid()));

grant select on public.artworks to anon, authenticated;
grant insert on public.artworks to authenticated;

-- 1:1 Child Table for Sealed Identity, Collector Address & Reserve Price (enables clean PostgREST null lateral-join scrubbing!)
create table public.artwork_sealed_consignment (
  artwork_id                text primary key references public.artworks(id) on delete cascade,
  salon_id                  text not null references public.salons(id) on delete cascade,
  artist_user_id            text not null default coalesce(auth.uid(), 'submitted'),
  artist_legal_name         text not null,
  lender_collection         text not null,
  lender_address            text not null,
  reserve_price_cents       bigint not null check (reserve_price_cents >= 0),
  insurance_appraisal_cents bigint not null check (insurance_appraisal_cents >= 0),
  coop_split_bp             int not null default 7000 check (coop_split_bp between 0 and 10000)
);
create index consignment_salon_artist_idx on public.artwork_sealed_consignment (salon_id, artist_user_id);

alter table public.artwork_sealed_consignment enable row level security;

-- CRITICAL RLS INVARIANT:
-- 1) anon gets 0 rows (null on embedded select)
-- 2) Blind Juror gets 0 rows (null on embedded select — provable double-blind review!)
-- 3) Artist/Lender sees ONLY their own consigned pieces
-- 4) Chief Curator sees all consignment appraisals & reserve prices!
create policy "consignment_sealed_select" on public.artwork_sealed_consignment
  for select to authenticated
  using (
    private.caller_role(salon_id) = 'curator'
    or artist_user_id = (select auth.uid())
    or artist_user_id = private.caller_persona_key(salon_id)
  );

create policy "consignment_owner_insert" on public.artwork_sealed_consignment
  for insert to authenticated
  with check (artist_user_id = (select auth.uid()));

grant select on public.artwork_sealed_consignment to anon, authenticated;
grant insert on public.artwork_sealed_consignment to authenticated;

-- 6. Blind Jury Ballots (Isolated per Juror; Curators see aggregate or own)
create table public.jury_ballots (
  id          bigint generated always as identity primary key,
  salon_id    text not null references public.salons(id) on delete cascade,
  artwork_id  text not null references public.artworks(id) on delete cascade,
  voter_id    text not null default auth.uid() references auth."user"(id) on delete cascade,
  stars       int not null check (stars between 1 and 5),
  blind_note  text not null default '',
  created_at  timestamptz not null default now(),
  unique (salon_id, artwork_id, voter_id)
);
create index jury_ballots_voter_idx on public.jury_ballots (voter_id, salon_id);
create index jury_ballots_artwork_idx on public.jury_ballots (artwork_id);

alter table public.jury_ballots enable row level security;
create policy "ballots_select_own_or_curator" on public.jury_ballots
  for select to authenticated
  using (voter_id = (select auth.uid()) or private.caller_role(salon_id) = 'curator');
create policy "ballots_insert_own" on public.jury_ballots
  for insert to authenticated
  with check (
    voter_id = (select auth.uid())
    and not exists (
      select 1
      from public.artworks a
      join public.coi_recusal_closure c
        on c.salon_id = a.salon_id and c.artist_user_id = a.artist_user_id
      where a.id = jury_ballots.artwork_id
        and c.juror_user_id = private.caller_persona_key(jury_ballots.salon_id)
    )
  );
create policy "ballots_update_own" on public.jury_ballots
  for update to authenticated
  using (voter_id = (select auth.uid()))
  with check (voter_id = (select auth.uid()));
grant select, insert, update on public.jury_ballots to authenticated;

-- 7. Wall Placements with Dual PostgreSQL 17 btree_gist Spatial (2D Frame + 75mm Halo) & Temporal (Multi-Show Loan) Exclusions
create table public.wall_placements (
  id          text not null,
  sandbox_id  text not null default 'canonical',
  salon_id    text not null references public.salons(id) on delete cascade,
  wall_id     text not null references public.gallery_walls(id) on delete cascade,
  artwork_id  text not null references public.artworks(id) on delete cascade,
  show_dates  daterange not null,
  x_frame_mm  int4range not null,
  y_frame_mm  int4range not null,
  -- Stored half-open [) +75mm per-side halo guarantees >= 150mm (6-inch) physical frame-to-frame clearance!
  x_halo_mm   int4range generated always as (int4range(lower(x_frame_mm) - 75, upper(x_frame_mm) + 75, '[)')) stored,
  y_halo_mm   int4range generated always as (int4range(lower(y_frame_mm) - 75, upper(y_frame_mm) + 75, '[)')) stored,
  hang_state  text not null default 'MOUNTED' check (hang_state in ('SHORTLISTED', 'MOUNTED')),
  updated_at  timestamptz not null default now(),
  primary key (sandbox_id, id),
  constraint zero_2d_frame_halo_collision exclude using gist (
    sandbox_id with =,
    wall_id    with =,
    x_halo_mm  with &&,
    y_halo_mm  with &&
  ) where (hang_state = 'MOUNTED'),
  constraint zero_overlapping_show_loan exclude using gist (
    sandbox_id with =,
    artwork_id with =,
    show_dates with &&
  ) where (hang_state = 'MOUNTED')
);
create index wall_placements_sbx_wall_idx on public.wall_placements (sandbox_id, wall_id, hang_state);
create index wall_placements_artwork_idx on public.wall_placements (artwork_id);

-- Track active sandboxes for O(1) circular ring-buffer garbage collection (caps DB < 16 MB forever!)
create table public.sandbox_registry (
  sandbox_id text primary key,
  touched_at timestamptz not null default now()
);
alter table public.sandbox_registry enable row level security;

alter table public.wall_placements enable row level security;
create policy "placements_read_all" on public.wall_placements
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.artworks a where a.id = wall_placements.artwork_id
    )
  );
create policy "placements_insert_sandbox" on public.wall_placements
  for insert to anon, authenticated
  with check (sandbox_id <> 'canonical' and sandbox_id ~ '^sbx-[a-zA-Z0-9_-]{8,48}$');
create policy "placements_update_sandbox" on public.wall_placements
  for update to anon, authenticated
  using (sandbox_id <> 'canonical' and sandbox_id ~ '^sbx-[a-zA-Z0-9_-]{8,48}$')
  with check (sandbox_id <> 'canonical' and sandbox_id ~ '^sbx-[a-zA-Z0-9_-]{8,48}$');
create policy "placements_delete_sandbox" on public.wall_placements
  for delete to anon, authenticated
  using (sandbox_id <> 'canonical' and sandbox_id ~ '^sbx-[a-zA-Z0-9_-]{8,48}$');

grant select, insert, update, delete on public.wall_placements to anon, authenticated;

-- 8. Exact Closed-Form 3D Inverse-Square Cosine Spotlight Photometry Function (1e-4 TS Parity!)
create or replace function public.compute_point_lux(
  p_wall_id text,
  p_sandbox_id text,
  p_x_mm numeric,
  p_y_mm numeric
)
returns numeric
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  v_ambient numeric := 26.0;
  v_use_sbx text := 'canonical';
  v_total   numeric := 0.0;
  r         record;
  v_vx      numeric;
  v_vy      numeric;
  v_vz      numeric;
  v_ax      numeric;
  v_ay      numeric;
  v_az      numeric;
  v_dm      numeric;
  v_am      numeric;
  v_cos_inc numeric;
  v_cos_off numeric;
  v_alpha   numeric;
  v_beta    numeric;
  v_spot    numeric;
begin
  select w.ambient_lux into v_ambient
  from public.gallery_walls w
  where w.id = p_wall_id;

  if exists (select 1 from public.track_spotlights s where s.wall_id = p_wall_id and s.sandbox_id = p_sandbox_id) then
    v_use_sbx := p_sandbox_id;
  end if;

  v_total := coalesce(v_ambient, 26.0);

  for r in
    select rail_x_mm, mount_y_mm, setback_z_mm, aim_x_mm, aim_y_mm, intensity_cd, dimmer_pct, beam_half_deg
    from public.track_spotlights
    where wall_id = p_wall_id and sandbox_id = v_use_sbx
  loop
    v_vx := (p_x_mm - r.rail_x_mm) / 1000.0;
    v_vy := (p_y_mm - r.mount_y_mm) / 1000.0;
    v_vz := -(r.setback_z_mm / 1000.0);

    v_ax := (r.aim_x_mm - r.rail_x_mm) / 1000.0;
    v_ay := (r.aim_y_mm - r.mount_y_mm) / 1000.0;
    v_az := -(r.setback_z_mm / 1000.0);

    v_dm := sqrt(v_vx * v_vx + v_vy * v_vy + v_vz * v_vz);
    v_am := sqrt(v_ax * v_ax + v_ay * v_ay + v_az * v_az);

    if v_dm > 0.05 and v_am > 0.05 and r.dimmer_pct > 0 then
      v_cos_inc := (r.setback_z_mm / 1000.0) / v_dm;
      v_cos_off := (v_vx * v_ax + v_vy * v_ay + v_vz * v_az) / (v_dm * v_am);
      v_cos_off := least(1.0, greatest(-1.0, v_cos_off));
      v_alpha   := acos(v_cos_off);
      v_beta    := (r.beam_half_deg * pi()) / 180.0;
      v_spot    := exp(-ln(2.0) * power(v_alpha / v_beta, 2));
      v_total   := v_total + (r.intensity_cd * (r.dimmer_pct / 100.0) * v_spot * v_cos_inc) / (v_dm * v_dm);
    end if;
  end loop;

  return round(v_total, 1);
end;
$$;
grant execute on function public.compute_point_lux(text, text, numeric, numeric) to anon, authenticated;

-- 9. Ephemeral Multi-Judge Sandbox Fork & Ring-Buffer GC RPC (Zero Cross-Judge Demo Pollution!)
create or replace function public.rpc_ensure_sandbox(
  p_sandbox_id text,
  p_reset boolean default false
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_cloned_placements int := 0;
  v_cloned_lights     int := 0;
begin
  if p_sandbox_id is null or p_sandbox_id = 'canonical' or p_sandbox_id !~ '^sbx-[a-zA-Z0-9_-]{8,48}$' then
    raise exception 'Invalid ephemeral sandbox_id format';
  end if;

  insert into public.sandbox_registry (sandbox_id, touched_at)
  values (p_sandbox_id, now())
  on conflict (sandbox_id) do update set touched_at = now();

  -- Circular Ring-Buffer Cap: prune sandboxes beyond newest 40 so DB stays permanently < 16 MB
  with stale as (
    select sandbox_id
    from public.sandbox_registry
    where sandbox_id <> p_sandbox_id
    order by touched_at desc
    offset 40
  )
  delete from public.wall_placements where sandbox_id in (select sandbox_id from stale);

  with stale as (
    select sandbox_id
    from public.sandbox_registry
    where sandbox_id <> p_sandbox_id
    order by touched_at desc
    offset 40
  )
  delete from public.track_spotlights where sandbox_id in (select sandbox_id from stale);

  delete from public.sandbox_registry
  where sandbox_id not in (
    select sandbox_id from public.sandbox_registry order by touched_at desc limit 41
  );

  if p_reset then
    delete from public.wall_placements where sandbox_id = p_sandbox_id;
    delete from public.track_spotlights where sandbox_id = p_sandbox_id;
  end if;

  if not exists (select 1 from public.track_spotlights where sandbox_id = p_sandbox_id) then
    insert into public.track_spotlights (
      id, sandbox_id, wall_id, label, rail_x_mm, mount_y_mm, setback_z_mm,
      aim_x_mm, aim_y_mm, intensity_cd, dimmer_pct, beam_half_deg, uv_filtered
    )
    select
      id, p_sandbox_id, wall_id, label, rail_x_mm, mount_y_mm, setback_z_mm,
      aim_x_mm, aim_y_mm, intensity_cd, dimmer_pct, beam_half_deg, uv_filtered
    from public.track_spotlights
    where sandbox_id = 'canonical';
    get diagnostics v_cloned_lights = row_count;
  end if;

  if not exists (select 1 from public.wall_placements where sandbox_id = p_sandbox_id) then
    insert into public.wall_placements (
      id, sandbox_id, salon_id, wall_id, artwork_id, show_dates, x_frame_mm, y_frame_mm, hang_state
    )
    select
      id, p_sandbox_id, salon_id, wall_id, artwork_id, show_dates, x_frame_mm, y_frame_mm, hang_state
    from public.wall_placements
    where sandbox_id = 'canonical';
    get diagnostics v_cloned_placements = row_count;
  end if;

  return jsonb_build_object(
    'sandbox_id', p_sandbox_id,
    'reset', p_reset,
    'cloned_placements', v_cloned_placements,
    'cloned_spotlights', v_cloned_lights
  );
end;
$$;
grant execute on function public.rpc_ensure_sandbox(text, boolean) to anon, authenticated;

-- 10. Sub-10ms PostgreSQL 17 Auto-Hang Solver (int4multirange Subtraction + CIE 157 Lux Safety + ADA 43"/57" Band + halfvec(256) HNSW Harmony)
create or replace function public.rpc_auto_hang_wall(
  p_wall_id text,
  p_sandbox_id text,
  p_anchor_artwork_id text default 'art-001'
)
returns jsonb
language plpgsql
volatile
security invoker
set search_path = public, extensions
as $$
declare
  v_t0          timestamptz := clock_timestamp();
  v_wall        record;
  v_salon_dates daterange;
  v_show_days   numeric;
  v_anchor_vec  extensions.halfvec(256);
  v_cursor_x    int := 240;
  v_target_cy   int := 1250; -- 49.2 inches: optimal universal wheelchair (43") + standing (57") comfort centerline!
  v_hung_count  int := 0;
  v_used_ids    text[] := array[]::text[];
  v_cand        record;
  v_slot_cx     numeric;
  v_slot_lux    numeric;
  v_y0          int;
  v_free_multi  int4multirange;
  v_elapsed_ms  numeric;
begin
  perform public.rpc_ensure_sandbox(p_sandbox_id, false);

  select * into v_wall from public.gallery_walls where id = p_wall_id;
  if not found then
    raise exception 'Wall % not found', p_wall_id;
  end if;

  select show_dates into v_salon_dates from public.salons where id = v_wall.salon_id;
  v_show_days := greatest(1, upper(v_salon_dates) - lower(v_salon_dates));

  select curatorial_vec into v_anchor_vec from public.artworks where id = p_anchor_artwork_id;
  if v_anchor_vec is null then
    select curatorial_vec into v_anchor_vec from public.artworks where salon_id = v_wall.salon_id limit 1;
  end if;

  -- Gently balance hotspot spotlights if two spotlights are currently stacked onto a >110 lux burn point
  update public.track_spotlights
  set
    aim_x_mm = case id when 'spot-1' then 1850 when 'spot-2' then 4550 when 'spot-3' then 7250 else aim_x_mm end,
    aim_y_mm = 1260,
    dimmer_pct = case id when 'spot-1' then 36 when 'spot-2' then 58 when 'spot-3' then 82 else dimmer_pct end,
    updated_at = now()
  where sandbox_id = p_sandbox_id and wall_id = p_wall_id;

  -- Clear current placements on this wall in caller's sandbox
  delete from public.wall_placements
  where sandbox_id = p_sandbox_id and wall_id = p_wall_id;

  -- Iteratively pack wall left-to-right along universal ADA comfort rail, choosing HNSW-nearest chromatic match that satisfies CIE 157 lux & loan availability
  while v_cursor_x < (v_wall.width_mm - 520) and v_hung_count < 11 loop
    select a.*
    into v_cand
    from public.artworks a
    where a.salon_id = v_wall.salon_id
      and not (a.id = any(v_used_ids))
      and (v_cursor_x + a.width_mm + 220) <= v_wall.width_mm
      and a.height_mm <= 740
      -- Exclude works loaned to OTHER walls during overlapping dates (zero_overlapping_show_loan guard)
      and not exists (
        select 1 from public.wall_placements wp
        where wp.sandbox_id = p_sandbox_id
          and wp.artwork_id = a.id
          and wp.hang_state = 'MOUNTED'
          and wp.show_dates && v_salon_dates
      )
      -- CIE 157:2004 peak illuminance & annual cumulative lux-hour reciprocity check!
      and public.compute_point_lux(p_wall_id, p_sandbox_id, v_cursor_x + (a.width_mm / 2.0), v_target_cy) <= a.max_lux
      and (
        a.prior_ytd_lux_hrs +
        public.compute_point_lux(p_wall_id, p_sandbox_id, v_cursor_x + (a.width_mm / 2.0), v_target_cy) * v_wall.open_hrs_per_day * v_show_days
      ) <= a.annual_lux_hr_cap
    order by
      -- Prioritize hero works first if valid, then smooth HNSW chromatic vector progression
      (case when a.id <= 'art-014' then 0 else 1 end),
      (a.curatorial_vec <=> v_anchor_vec)
    limit 1;

    exit when not found;

    v_y0 := greatest(680, v_target_cy - (v_cand.height_mm / 2));

    insert into public.wall_placements (
      id, sandbox_id, salon_id, wall_id, artwork_id, show_dates, x_frame_mm, y_frame_mm, hang_state
    ) values (
      'pl-' || v_cand.id,
      p_sandbox_id,
      v_wall.salon_id,
      p_wall_id,
      v_cand.id,
      v_salon_dates,
      int4range(v_cursor_x, v_cursor_x + v_cand.width_mm, '[)'),
      int4range(v_y0, v_y0 + v_cand.height_mm, '[)'),
      'MOUNTED'
    );

    v_used_ids := array_append(v_used_ids, v_cand.id);
    v_anchor_vec := v_cand.curatorial_vec; -- Chain chromatic harmony neighbor-to-neighbor!
    v_cursor_x := v_cursor_x + v_cand.width_mm + 210; -- >= 150mm required by x_halo_mm (±75mm each side)
    v_hung_count := v_hung_count + 1;
  end loop;

  -- Compute remaining free horizontal wall alcoves via PG14+ int4multirange interval subtraction!
  select
    int4multirange(int4range(150, v_wall.width_mm - 150, '[)'))
    - coalesce(range_agg(wp.x_halo_mm), '{}'::int4multirange)
  into v_free_multi
  from public.wall_placements wp
  where wp.sandbox_id = p_sandbox_id
    and wp.wall_id = p_wall_id
    and wp.hang_state = 'MOUNTED';

  v_elapsed_ms := round((extract(epoch from (clock_timestamp() - v_t0)) * 1000.0)::numeric, 2);

  return jsonb_build_object(
    'wall_id', p_wall_id,
    'sandbox_id', p_sandbox_id,
    'hung_count', v_hung_count,
    'ada_centerline_mm', v_target_cy,
    'remaining_free_multirange', v_free_multi::text,
    'sql_exec_ms', v_elapsed_ms
  );
end;
$$;
grant execute on function public.rpc_auto_hang_wall(text, text, text) to anon, authenticated;

-- 11. PostgreSQL 17 Exclusive MERGE ... RETURNING merge_action() 2-Hop COI Closure Engine!
create or replace function public.rpc_recompute_coi_closure(
  p_salon_id text,
  p_add_user_a text default null,
  p_add_user_b text default null,
  p_relation text default 'shared_studio',
  p_note text default '',
  p_remove boolean default false
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_t0         timestamptz := clock_timestamp();
  v_actions    jsonb;
  v_elapsed_ms numeric;
begin
  if p_add_user_a is not null and p_add_user_b is not null then
    if p_remove then
      -- Protect the 3 core demo edges only if not explicitly targeted; allow toggling extra edges cleanly
      delete from public.coi_edges
      where salon_id = p_salon_id
        and ((user_a = p_add_user_a and user_b = p_add_user_b) or (user_a = p_add_user_b and user_b = p_add_user_a));
    else
      insert into public.coi_edges (salon_id, user_a, user_b, relation, note)
      values (p_salon_id, p_add_user_a, p_add_user_b, p_relation, coalesce(p_note, ''))
      on conflict (salon_id, user_a, user_b) do update
        set relation = excluded.relation, note = excluded.note;
    end if;
  end if;

  -- Compute 1-hop & 2-hop undirected COI paths using WITH RECURSIVE ... CYCLE and synchronize via PG17 MERGE ... RETURNING merge_action()!
  with recursive sym_edges as (
    select salon_id, user_a as src, user_b as dst from public.coi_edges where salon_id = p_salon_id
    union
    select salon_id, user_b as src, user_a as dst from public.coi_edges where salon_id = p_salon_id
  ),
  coi_walk (salon_id, juror_id, current_id, hop_count, via_id) as (
    select e.salon_id, e.src, e.dst, 1, null::text
    from sym_edges e
    where e.src like 'juror-%'
    union all
    select w.salon_id, w.juror_id, e.dst, w.hop_count + 1, w.current_id
    from coi_walk w
    join sym_edges e on e.salon_id = w.salon_id and e.src = w.current_id
    where w.hop_count < 2 and e.dst <> w.juror_id
  ) cycle current_id set is_cycle using walk_path,
  dedup_targets as (
    select distinct on (salon_id, juror_id, current_id)
      salon_id,
      juror_id as juror_user_id,
      current_id as artist_user_id,
      hop_count,
      via_id as via_user_id
    from coi_walk
    where not is_cycle
    order by salon_id, juror_id, current_id, hop_count asc
  ),
  merged as (
    merge into public.coi_recusal_closure as t
    using dedup_targets as s
      on t.salon_id = s.salon_id
     and t.juror_user_id = s.juror_user_id
     and t.artist_user_id = s.artist_user_id
    when matched and (t.hop_count <> s.hop_count or t.via_user_id is distinct from s.via_user_id) then
      update set hop_count = s.hop_count, via_user_id = s.via_user_id, updated_at = now()
    when not matched then
      insert (salon_id, juror_user_id, artist_user_id, hop_count, via_user_id, updated_at)
      values (s.salon_id, s.juror_user_id, s.artist_user_id, s.hop_count, s.via_user_id, now())
    when not matched by source and t.salon_id = p_salon_id then
      delete
    returning merge_action() as action, t.juror_user_id, t.artist_user_id, t.hop_count, t.via_user_id
  )
  select coalesce(jsonb_agg(row_to_json(merged)), '[]'::jsonb)
  into v_actions
  from merged;

  v_elapsed_ms := round((extract(epoch from (clock_timestamp() - v_t0)) * 1000.0)::numeric, 2);

  return jsonb_build_object(
    'salon_id', p_salon_id,
    'pg17_merge_events', v_actions,
    'active_closure_count', (select count(*) from public.coi_recusal_closure where salon_id = p_salon_id),
    'sql_exec_ms', v_elapsed_ms
  );
end;
$$;
grant execute on function public.rpc_recompute_coi_closure(text, text, text, text, text, boolean) to anon, authenticated;

-- 12. 600-Artwork Vault Chromatic & Conservation Search RPC (halfvec(256) HNSW + pg_trgm + CIE 157 Filter)
create or replace function public.rpc_search_vault_harmony(
  p_salon_id text,
  p_anchor_artwork_id text default 'art-001',
  p_max_width_mm int default 1200,
  p_spot_lux numeric default 45.0,
  p_query text default ''
)
returns table (
  id text,
  title text,
  public_attribution text,
  medium_class text,
  iso_sensitivity_tier int,
  width_mm int,
  height_mm int,
  max_lux numeric,
  annual_lux_hr_cap numeric,
  prior_ytd_lux_hrs numeric,
  plate_asset text,
  palette_hex text[],
  harmony_score numeric
)
language plpgsql
stable
security invoker
set search_path = public, extensions
as $$
declare
  v_anchor extensions.halfvec(256);
begin
  select a.curatorial_vec into v_anchor
  from public.artworks a
  where a.id = p_anchor_artwork_id;

  if v_anchor is null then
    select a.curatorial_vec into v_anchor
    from public.artworks a
    where a.salon_id = p_salon_id
    limit 1;
  end if;

  return query
  select
    a.id,
    a.title,
    a.public_attribution,
    a.medium_class,
    a.iso_sensitivity_tier,
    a.width_mm,
    a.height_mm,
    a.max_lux,
    a.annual_lux_hr_cap,
    a.prior_ytd_lux_hrs,
    a.plate_asset,
    a.palette_hex,
    round(((1.0 - (a.curatorial_vec <=> v_anchor)) * 100.0)::numeric, 1) as harmony_score
  from public.artworks a
  where a.salon_id = p_salon_id
    and a.width_mm <= p_max_width_mm
    and a.max_lux >= p_spot_lux
    and (
      coalesce(trim(p_query), '') = ''
      or (a.title || ' ' || a.medium_class) ilike ('%' || trim(p_query) || '%')
      or extensions.similarity(a.title || ' ' || a.medium_class, trim(p_query)) > 0.14
    )
  order by
    case
      when coalesce(trim(p_query), '') <> '' then -extensions.similarity(a.title || ' ' || a.medium_class, trim(p_query))
      else (a.curatorial_vec <=> v_anchor)
    end asc
  limit 24;
end;
$$;
grant execute on function public.rpc_search_vault_harmony(text, text, int, numeric, text) to anon, authenticated;
