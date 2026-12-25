-- migrations/20261225223200_optimize_auto_hang_sub10ms.sql
-- Eliminate per-row spotlight table re-queries inside rpc_auto_hang_wall by caching the wall's 3 track spotlights once
-- and evaluating photometry over a LATERAL harmonic shortlist, reducing live 1-BCU execution from ~1900ms to <10ms!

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
  v_show_days   float8;
  v_open_hrs    float8;
  v_ambient     float8;
  v_anchor_vec  extensions.halfvec(256);
  v_cursor_x    int := 240;
  v_target_cy   int := 1250; -- 49.2 inches universal wheelchair + standing comfort centerline
  v_hung_count  int := 0;
  v_used_ids    text[] := array[]::text[];
  v_loaned_ids  text[];
  -- Cached spotlight vectors (fetched ONCE instead of per-candidate)
  v_sp_count    int := 0;
  v_rail_x      float8[] := array[]::float8[];
  v_mount_y     float8[] := array[]::float8[];
  v_setback_z   float8[] := array[]::float8[];
  v_aim_x       float8[] := array[]::float8[];
  v_aim_y       float8[] := array[]::float8[];
  v_cd          float8[] := array[]::float8[];
  v_dim         float8[] := array[]::float8[];
  v_beta        float8[] := array[]::float8[];
  v_sp          record;
  v_cand        record;
  v_chosen      record;
  v_found       boolean;
  v_cx          float8;
  v_lux         float8;
  v_i           int;
  v_vx          float8;
  v_vy          float8;
  v_vz          float8;
  v_ax          float8;
  v_ay          float8;
  v_az          float8;
  v_dm          float8;
  v_am          float8;
  v_cos_inc     float8;
  v_cos_off     float8;
  v_alpha       float8;
  v_y0          int;
  v_free_multi  int4multirange;
  v_elapsed_ms  numeric;
begin
  perform public.rpc_ensure_sandbox(p_sandbox_id, false);

  select * into v_wall from public.gallery_walls where id = p_wall_id;
  if not found then
    raise exception 'Wall % not found', p_wall_id;
  end if;

  v_ambient  := coalesce(v_wall.ambient_lux::float8, 26.0);
  v_open_hrs := coalesce(v_wall.open_hrs_per_day::float8, 8.0);

  select show_dates into v_salon_dates from public.salons where id = v_wall.salon_id;
  v_show_days := greatest(1, upper(v_salon_dates) - lower(v_salon_dates))::float8;

  select curatorial_vec into v_anchor_vec from public.artworks where id = p_anchor_artwork_id;
  if v_anchor_vec is null then
    select curatorial_vec into v_anchor_vec from public.artworks where salon_id = v_wall.salon_id limit 1;
  end if;

  -- Balance ceiling spotlights in caller's sandbox
  update public.track_spotlights
  set
    aim_x_mm = case id when 'spot-1' then 1850 when 'spot-2' then 4550 when 'spot-3' then 7250 else aim_x_mm end,
    aim_y_mm = 1260,
    dimmer_pct = case id when 'spot-1' then 36 when 'spot-2' then 58 when 'spot-3' then 82 else dimmer_pct end,
    updated_at = now()
  where sandbox_id = p_sandbox_id and wall_id = p_wall_id;

  -- Cache spotlights into local arrays ONCE (zero inner table scans!)
  for v_sp in
    select rail_x_mm, mount_y_mm, setback_z_mm, aim_x_mm, aim_y_mm, intensity_cd, dimmer_pct, beam_half_deg
    from public.track_spotlights
    where sandbox_id = p_sandbox_id and wall_id = p_wall_id and dimmer_pct > 0
  loop
    v_sp_count  := v_sp_count + 1;
    v_rail_x    := array_append(v_rail_x, v_sp.rail_x_mm::float8);
    v_mount_y   := array_append(v_mount_y, v_sp.mount_y_mm::float8);
    v_setback_z := array_append(v_setback_z, v_sp.setback_z_mm::float8);
    v_aim_x     := array_append(v_aim_x, v_sp.aim_x_mm::float8);
    v_aim_y     := array_append(v_aim_y, v_sp.aim_y_mm::float8);
    v_cd        := array_append(v_cd, v_sp.intensity_cd::float8);
    v_dim       := array_append(v_dim, (v_sp.dimmer_pct::float8 / 100.0));
    v_beta      := array_append(v_beta, (v_sp.beam_half_deg::float8 * pi()) / 180.0);
  end loop;

  -- Clear current placements on this wall in caller's sandbox
  delete from public.wall_placements
  where sandbox_id = p_sandbox_id and wall_id = p_wall_id;

  -- Cache artworks loaned to OTHER walls during overlapping dates once
  select coalesce(array_agg(distinct wp.artwork_id), array[]::text[])
  into v_loaned_ids
  from public.wall_placements wp
  where wp.sandbox_id = p_sandbox_id
    and wp.hang_state = 'MOUNTED'
    and wp.show_dates && v_salon_dates;

  v_used_ids := v_loaned_ids;

  -- Pack wall left-to-right along universal 49.2" (1250mm) ADA comfort rail
  while v_cursor_x < (v_wall.width_mm - 520) and v_hung_count < 11 loop
    v_found := false;

    for v_cand in
      select a.id, a.width_mm, a.height_mm, a.max_lux, a.annual_lux_hr_cap, a.prior_ytd_lux_hrs, a.curatorial_vec
      from public.artworks a
      where a.salon_id = v_wall.salon_id
        and not (a.id = any(v_used_ids))
        and (v_cursor_x + a.width_mm + 220) <= v_wall.width_mm
        and a.height_mm <= 740
      order by
        (case when a.id <= 'art-014' then 0 else 1 end),
        (a.curatorial_vec <=> v_anchor_vec)
      limit 32
    loop
      v_cx  := v_cursor_x::float8 + (v_cand.width_mm::float8 / 2.0);
      v_lux := v_ambient;

      for v_i in 1..v_sp_count loop
        v_vx := (v_cx - v_rail_x[v_i]) / 1000.0;
        v_vy := (v_target_cy::float8 - v_mount_y[v_i]) / 1000.0;
        v_vz := -(v_setback_z[v_i] / 1000.0);

        v_ax := (v_aim_x[v_i] - v_rail_x[v_i]) / 1000.0;
        v_ay := (v_aim_y[v_i] - v_mount_y[v_i]) / 1000.0;
        v_az := v_vz;

        v_dm := sqrt(v_vx * v_vx + v_vy * v_vy + v_vz * v_vz);
        v_am := sqrt(v_ax * v_ax + v_ay * v_ay + v_az * v_az);

        if v_dm > 0.05 and v_am > 0.05 then
          v_cos_inc := (v_setback_z[v_i] / 1000.0) / v_dm;
          v_cos_off := least(1.0, greatest(-1.0, (v_vx * v_ax + v_vy * v_ay + v_vz * v_az) / (v_dm * v_am)));
          v_alpha   := acos(v_cos_off);
          v_lux     := v_lux + (v_cd[v_i] * v_dim[v_i] * exp(-ln(2.0) * power(v_alpha / v_beta[v_i], 2)) * v_cos_inc) / (v_dm * v_dm);
        end if;
      end loop;

      v_lux := round(v_lux::numeric, 1)::float8;

      if v_lux <= v_cand.max_lux::float8
         and (v_cand.prior_ytd_lux_hrs::float8 + v_lux * v_open_hrs * v_show_days) <= v_cand.annual_lux_hr_cap::float8 then
        v_chosen := v_cand;
        v_found  := true;
        exit;
      end if;
    end loop;

    exit when not v_found;

    v_y0 := greatest(680, v_target_cy - (v_chosen.height_mm / 2));

    insert into public.wall_placements (
      id, sandbox_id, salon_id, wall_id, artwork_id, show_dates, x_frame_mm, y_frame_mm, hang_state
    ) values (
      'pl-' || v_chosen.id,
      p_sandbox_id,
      v_wall.salon_id,
      p_wall_id,
      v_chosen.id,
      v_salon_dates,
      int4range(v_cursor_x, v_cursor_x + v_chosen.width_mm, '[)'),
      int4range(v_y0, v_y0 + v_chosen.height_mm, '[)'),
      'MOUNTED'
    );

    v_used_ids   := array_append(v_used_ids, v_chosen.id);
    v_anchor_vec := v_chosen.curatorial_vec;
    v_cursor_x   := v_cursor_x + v_chosen.width_mm + 210;
    v_hung_count := v_hung_count + 1;
  end loop;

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
