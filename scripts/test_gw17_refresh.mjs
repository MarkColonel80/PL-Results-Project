import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {decide,normalized,keys} from "../lib/strategy-trial.ts";
import {parseWeekendNews,WEEKEND_NEWS_MARKER} from "../lib/weekend-review.ts";

const read=name=>JSON.parse(readFileSync(new URL("../data/"+name+".json",import.meta.url)));
const t=read("forward-trial"),best=read("forward-best"),w=read("weekend-2026-12-24-update");
assert.equal(w.season,t.season);
assert.equal(w.round,17);
assert.equal(w.entries.length,10);
assert.equal(new Set(w.entries.map(e=>e.id)).size,10);
const current=[];
import {predictForm} from "../lib/forward-form.ts";
const state=read("forward-form");
const snapshot=read("weekend-2026-12-26-2026-12-22-snapshots");
assert.equal(w.formThrough,"2026-12-21");
for(const e of w.entries){
 const a=t.entries.find(x=>x.id===e.id);
 const b=best.entries.find(x=>x.id===e.id);
 for(const field of ["id","round","home","away","kickoff","calculated"]){
  assert.equal(e[field],a[field]);assert.equal(e[field],b[field]);
 }
 const q=e.quote;
 assert.ok(Date.parse(b.recorded)<Date.parse(q.observedAt));
 assert.ok(Date.parse(q.observedAt)<=Date.parse(e.recorded)&&Date.parse(e.recorded)<Date.parse(e.kickoff));
 assert.ok(Date.parse(e.news.checkedAt)<Date.parse(e.kickoff));
 assert.deepEqual(parseWeekendNews("legacy"+WEEKEND_NEWS_MARKER+JSON.stringify(e.news)),e.news);
 assert.equal(new URL(q.source).hostname,"bettingscout.co.uk");
 assert.ok(q.source.endsWith(e.kickoff.slice(0,10)));
 assert.equal(q.offers.length,e.id===160?17:18);
 assert.equal(new Set(q.offers.map(o=>o.book)).size,q.offers.length);
 for(const o of q.offers){
  assert.ok(!/exchange|smarkets/i.test(o.book));
  assert.equal(o.odds.length,3);
  assert.ok(o.odds.every(v=>v>1&&v<=500));
  const sum=o.odds.reduce((s,x)=>s+1/x,0);assert.ok(sum>=1&&sum<=1.25);
 }
 for(const i of [0,1,2]){
  const top=Math.max(...q.offers.map(o=>o.odds[i]));
  assert.equal(q.odds[i],top);
  assert.equal(q.books[i],q.offers.find(o=>o.odds[i]===top).book);

 }
 const m=normalized(q.offers.find(o=>o.book==="William Hill").odds.map(x=>1/x));
 assert.deepEqual(m,e.market);
 assert.equal(a.quote,null);assert.equal(b.quote,null);
 assert.deepEqual(a.forecasts,{});assert.deepEqual(b.forecasts,{});
 assert.equal(t.results.some(r=>r.id===e.id)&&t.results.find(r=>r.id===e.id).recorded<=e.recorded,false);
 const fixture=snapshot.fixtures.find(f=>f.fixture_id===e.id),s=fixture.snapshot;
 assert.equal(fixture.home_team,e.home);assert.equal(fixture.away_team,e.away);
 assert.equal(fixture.kickoff_time,e.kickoff);assert.equal(s.candidate_calculated_at,e.calculated);
 assert.ok(s.home_n8>=4&&s.away_n8>=4);
 assert.equal(s.candidate_model_version,"v3_24_venue8_50_noppg");
 if(state.through===w.formThrough)assert.deepEqual(e.team,Object.values(predictForm(state,e.home,e.away,"2026-12-26")));
 const p={research:[s.candidate_home_prob,s.candidate_draw_prob,s.candidate_away_prob],draw:normalized([m[0],m[1]*1.1,m[2]]),blend:m.map((x,i)=>.8*x+.2*e.team[i])};
 for(const k of keys)assert.deepEqual(e.forecasts[k],decide(p[k],q.odds));

 const f=e.forecasts.blend;
 const min=Math.ceil(105/f.p[f.side]-1e-10)/100;
 assert.ok(min*f.p[f.side]>=1.05-1e-12&&(min-.01)*f.p[f.side]<1.05);
 if(f.take)current.push([e.id,f.side,min]);
}
assert.deepEqual(current,[[152,2,4.47],[156,0,5.55],[158,0,4.79],[160,1,4.78]]);
assert.deepEqual(keys.map(k=>w.entries.filter(e=>e.forecasts[k].take).length),[9,4,8]);
console.log("GW17 verified across all 179 bookmaker lines. Prices, team news, original gaps and all three models checked.");
