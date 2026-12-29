-- Atomic migration acceptance test. All synthetic data changes are rolled
-- back within the nested exception block. No credentials or real player data.
do $test$
declare
 q jsonb; a jsonb; tc text; team text; opponent text;
 c constant text:='999990012301'; f constant text:='999990012302'; s constant text:='999990012303';
begin
 if has_function_privilege('anon','pl_weekly_private.reconcile_verified_players(jsonb,text)','EXECUTE')
  or has_function_privilege('authenticated','pl_weekly_private.reconcile_verified_players(jsonb,text)','EXECUTE')
  or has_function_privilege('service_role','pl_weekly_private.reconcile_verified_players(jsonb,text)','EXECUTE') then raise exception 'Private helper leaked execute grants'; end if;
 if (select proacl::text from pg_proc where oid='public.pl_weekly_worker(text,text,text,text,jsonb)'::regprocedure)<>'{postgres=X/postgres,anon=X/postgres,service_role=X/postgres}' then raise exception 'Worker ACL changed'; end if;
 select x.team_code,x.team_name into tc,team from public.player_seasons x where x.season='2026/27' and x.team_code is not null and x.team_name is not null order by x.team_name limit 1;
 select x.team_name into opponent from public.player_seasons x where x.season='2026/27' and x.team_name<>team order by x.team_name limit 1;
 if tc is null or opponent is null then raise exception 'No test team metadata'; end if;
 if exists(select 1 from public.players where player_code=c or regexp_replace(coalesce(opta_code,''),'^p','')=c)
  or exists(select 1 from public.player_seasons where season='2026/27' and player_id=f)
  or exists(select 1 from public.player_source_ids where source='fotmob' and source_player_id=s) then raise exception 'Synthetic test ID collides'; end if;
 q:=jsonb_build_array(jsonb_build_object('season','2026/27','fpl_id',f,'permanent_code',c,'fpl_opta_code',c,'fotmob_opta_id',c,'fotmob_player_id',s,'fotmob_match_id','999990012304','fpl_fixture_id','999990012305','team_code',tc,'team_name',team,'position','Midfielder','first_name','Synthetic','second_name','Test','web_name','Test','match_kickoff',(now()-interval '1 day')::text,'home_team',team,'away_team',opponent,'fpl_sha256',repeat('a',64),'fixtures_sha256',repeat('b',64),'fotmob_sha256',repeat('c',64)));
 begin
  a:=pl_weekly_private.reconcile_verified_players(q,'0');
  if a<>jsonb_build_object('candidates',1,'new_canonical',1,'new_season_mappings',1,'new_source_mappings',1) then raise exception 'Synthetic acceptance did not append exactly three records'; end if;
  if not exists(select 1 from public.players where player_code=c and birth_date is null) then raise exception 'Unexpected personal metadata'; end if;
  a:=pl_weekly_private.reconcile_verified_players(q,'0');
  if a<>jsonb_build_object('candidates',1,'new_canonical',0,'new_season_mappings',0,'new_source_mappings',0) then raise exception 'Synthetic retry not idempotent'; end if;
  begin
   perform pl_weekly_private.reconcile_verified_players(jsonb_set(q,'{0,fotmob_opta_id}',to_jsonb('999990012399'::text)),'0');
   raise exception 'Mismatch accepted';
  exception when others then
   if sqlerrm<>'Dual-provider permanent Opta mismatch' then raise; end if;
  end;
  begin
   perform pl_weekly_private.reconcile_verified_players(jsonb_set(q,'{0,fotmob_player_id}',to_jsonb('999990012398'::text)),'0');
   raise exception 'Source collision accepted';
  exception when others then
   if sqlerrm<>'Native source identity collision; explicit reconciliation required' then raise; end if;
  end;
  begin
   perform pl_weekly_private.reconcile_verified_players(jsonb_set(q,'{0,birth_date}',to_jsonb('not allowed'::text)),'0');
   raise exception 'Extra field accepted';
  exception when others then
   if sqlerrm<>'Unexpected or missing identity field' then raise; end if;
  end;
  raise exception using errcode='PZ001',message='Rollback successful synthetic identity test';
 exception when sqlstate 'PZ001' then null;
 end;
 if exists(select 1 from public.players where player_code=c)
  or exists(select 1 from public.player_seasons where player_code=c)
  or exists(select 1 from public.player_source_ids where player_code=c) then raise exception 'Synthetic acceptance data not rolled back'; end if;
end;
$test$;
