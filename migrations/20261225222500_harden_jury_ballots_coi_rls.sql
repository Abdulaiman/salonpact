-- migrations/20261225222500_harden_jury_ballots_coi_rls.sql
-- Fix nested RLS visibility on jury_ballots: require target artwork to be visible under caller's artworks RLS policy
-- (which redacts 1-hop and 2-hop COI-conflicted works for jurors), blocking forged COI votes on INSERT and UPSERT.

delete from public.jury_ballots jb
using public.artworks a, public.salon_memberships m, public.coi_recusal_closure c
where jb.artwork_id = a.id
  and m.salon_id = jb.salon_id
  and m.user_id = jb.voter_id
  and m.role = 'juror'
  and c.salon_id = jb.salon_id
  and c.juror_user_id = m.persona_key
  and c.artist_user_id = a.artist_user_id;

drop policy if exists "ballots_insert_own" on public.jury_ballots;
create policy "ballots_insert_own" on public.jury_ballots
  for insert to authenticated
  with check (
    voter_id = (select auth.uid())
    and exists (
      select 1
      from public.artworks a
      where a.id = jury_ballots.artwork_id
        and a.salon_id = jury_ballots.salon_id
    )
  );

drop policy if exists "ballots_update_own" on public.jury_ballots;
create policy "ballots_update_own" on public.jury_ballots
  for update to authenticated
  using (voter_id = (select auth.uid()))
  with check (
    voter_id = (select auth.uid())
    and exists (
      select 1
      from public.artworks a
      where a.id = jury_ballots.artwork_id
        and a.salon_id = jury_ballots.salon_id
    )
  );
