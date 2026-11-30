begin;
select pg_advisory_xact_lock(1346031407);
do $$ begin
 if exists(select 1 from pl_weekly_private.runs where status='running' and lease_until>now()) then raise exception 'Active worker; identity correction aborted'; end if;
 if not exists(select 1 from pl_weekly_private.runs where run_key='2026-11-30' and status='failed' and owner_run='46405692591' and not receipts ? 'published') then raise exception 'Expected Monday failure receipt changed'; end if;
 if exists(select 1 from public.players where player_code='629583' or regexp_replace(coalesce(opta_code,''),'^p','')='629583') then raise exception 'Canonical permanent-code collision'; end if;
 if exists(select 1 from public.player_seasons where season='2026/27' and (player_id='675' or player_code='629583')) then raise exception '2026/27 season identity collision'; end if;
 if exists(select 1 from public.player_source_ids where player_code='629583' or (source='fotmob' and source_player_id='1720859')) then raise exception 'FotMob source identity collision'; end if;
 if (select count(*) from public.player_seasons where season='2026/27' and team_code='56' and team_name='Sunderland' and position='Midfielder')<10 then raise exception 'Sunderland identity context unexpected'; end if;
end $$;
insert into public.players(player_code,first_name,second_name,web_name,birth_date,opta_code,identity_origin_source,identity_origin_source_player_id,identity_created_method)
values('629583','Tom','Proctor','Proctor',null,'p629583','fpl_official','675','official_permanent_code_20261130');
insert into public.player_seasons(season,player_code,player_id,team_code,team_name,position)
values('2026/27','629583','675','56','Sunderland','Midfielder');
insert into public.player_source_ids(source,source_player_id,player_code,mapping_method,verified,source_note)
values('fotmob','1720859','629583','native_opta_id_equals_official_fpl_opta_code',true,
'Verified 2026-11-30T11:03:41Z from source-fingerprinted public APIs: FPL bootstrap ID 675, permanent player code 629583, official opta_code p629583 equals FotMob native playerStats optaId 629583 for FotMob player ID 1720859 in match 5795534. FPL bootstrap SHA256 68a867124323571384dc2fa6d506d38244babb970536a018e6b0249d854ef036; FotMob matchDetails SHA256 44a5cde61b0a27ad99a12b7058eecee52f9d350cbe2b3adb7ca774bda1d2e921. Birth date absent from FPL source and kept null. Display name is metadata, not matching evidence. https://fantasy.premierleague.com/api/bootstrap-static/ https://www.fotmob.com/api/data/matchDetails?matchId=5795534');
commit;
