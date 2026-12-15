import assert from "node:assert/strict";
import fs from "node:fs";
import {refreshTrial} from "./weekly/strategies.mjs";
import {decide,normalized,summary,keys} from "../lib/strategy-trial.ts";
const read=p=>JSON.parse(fs.readFileSync("data/"+p+".json","utf8"));
const t=read("forward-trial"),state=read("forward-form");
assert.equal(t.season,"2026/27");
const first=t.entries.filter(e=>e.round===16);
assert.equal(first.length,10);
assert.equal(first.filter(e=>e.forecasts.research.take).length,4);
for(const e of t.entries){
 assert.ok(Date.parse(e.recorded)<Date.parse(e.kickoff));
 if(!e.quote){assert.equal(Object.keys(e.forecasts).length,0);continue}
 assert.ok(Date.parse(e.quote.observedAt)<=Date.parse(e.recorded));
 assert.ok(Date.parse(e.calculated)<=Date.parse(e.recorded));
 assert.deepEqual(normalized(e.quote.odds.map(x=>1/x)),e.market);
 for(const f of Object.values(e.forecasts))assert.deepEqual(f,decide(f.p,e.quote.odds));
}
for(const r of t.results)assert.ok(Date.parse(t.entries.find(x=>x.id===r.id).kickoff)<Date.parse(r.recorded));
assert.equal(decide([.5,.25,.25],[2.1,3,3]).take,true);
assert.equal(decide([.5,.25,.25],[2.0999,3,3]).take,false);
assert.throws(()=>decide([.5,.25,.25],[null,3,3]));
assert.throws(()=>decide([.5,.25,.35],[2,3,3]));
// A synthetic two-round replay, independent of the date and the live form cursor.
const season=t.season, empty={entries:[],results:[],version:1,season};
const [home,away]=["Chelsea","Aston Villa"];
const seed={...state,through:"2026-12-14"};
const at="2026-12-15T13:00:00Z",kickoff="2026-12-21T20:00:00Z";
const f={fixture_id:1,home_team:home,away_team:away,kickoff_time:kickoff,snapshot:{
 home_n8:4,away_n8:8,candidate_calculated_at:at,candidate_home_prob:.35,candidate_draw_prob:.25,candidate_away_prob:.4,candidate_model_version:"v3_24_venue8_50_noppg"}};
const archive={season,gameweek:16,fixtures:[f]};
const q={home,away,book:"William Hill",kickoff_time:kickoff,observedAt:at,odds:[1.91,3.75,3.5],source:first.find(e=>e.home===home).quote.source};
const p={completed:[],imports:{historical_market_odds:[],player_match_stats:[]},forward_prices:[q],next_gameweek:16};
const play=(prices,fixture=f,when=at)=>refreshTrial(empty,seed,{...p,forward_prices:prices},{...archive,fixtures:[fixture]},when).trial;
const trial=play([q]),e=trial.entries[0];
assert.equal(e.forecasts.research.side,2);assert.equal(e.forecasts.research.take,true);
assert.equal(e.forecasts.draw.take,false);
assert.deepEqual(e.forecasts.draw.p,normalized([e.market[0],1.1*e.market[1],e.market[2]]));
assert.equal(summary(trial,"research").roi,null);
for(const prices of [[],[q,q],[{...q,book:"Avg"}],[{...q,kickoff_time:at}],[{...q,observedAt:kickoff}],[{...q,odds:[1,2,3]}]])
 assert.equal(play(prices).entries[0].quote,null);
assert.equal(play([q],f,kickoff).entries.length,0);
assert.equal(play([q],{...f,snapshot:{...f.snapshot,home_n8:3}}).entries[0].quote,null);
assert.equal(play([q],{...f,snapshot:{...f.snapshot,candidate_calculated_at:kickoff}}).entries[0].quote,null);
const m={...f,match_id:"match",finished:true,home_score:0,away_score:1};
const done={...p,completed:[m],imports:{player_match_stats:[home,away].map(team_name=>({team_name,match_id:"match",xg:1.2})),
 historical_market_odds:[{match_id:"match",close_home_avg:2,close_draw_avg:3.5,close_away_avg:3.25}]}};
const later="2026-12-22T09:00:00Z";
const settled=refreshTrial(trial,seed,done,archive,later);
assert.deepEqual(settled.trial.entries,trial.entries);assert.equal(trial.results.length,0);
assert.equal(settled.state.through,"2026-12-21");assert.equal(settled.trial.results[0].close[2],3.25);
assert.equal(settled.metrics.research.profit,2.5);assert.equal(settled.metrics.research.roi,2.5);
assert.equal(settled.metrics.draw.bets,0);assert.equal(settled.metrics.draw.scored,1);
assert.equal(refreshTrial(trial,seed,{...done,completed:[{...m,kickoff_time:at}]},archive,later).trial.results.length,0);
assert.deepEqual(refreshTrial(settled.trial,settled.state,done,archive,later).trial,settled.trial);
assert.equal(refreshTrial(trial,seed,{...done,imports:p.imports},archive,later).state.paused,true);
for(const k of keys)assert.ok(settled.metrics[k].market>=0);
console.log("Strategy captures, price checks, history minimum, settlements, timing and replay passed.");
