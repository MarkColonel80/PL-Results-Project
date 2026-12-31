import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=name=>JSON.parse(readFileSync(new URL("../data/"+name+".json",import.meta.url)));
const archive=read("weekend-2027-01-01-2026-12-31-snapshots");
const trial=read("forward-trial"), best=read("forward-best");
const prices=read("weekend-2026-12-31-comparison");
assert.equal(prices.round,19);
assert.equal(prices.season,archive.season);
assert.equal(prices.entries.length,10);
assert.equal(new Set(prices.entries.map(e=>e.id)).size,10);
const aliases={"AFC Bournemouth":"bournemouth","Brighton & Hove Albion":"brighton","Sunderland":"sunderland-afc"};
const slug=t=>aliases[t]??t.toLowerCase().replaceAll(" ","-");
for(const e of prices.entries){
 const f=archive.fixtures.find(x=>x.fixture_id===e.id);
 assert.deepEqual([f.home_team,f.away_team,f.kickoff_time],[e.home,e.away,e.kickoff]);
 assert.ok(Date.parse(archive.checked_at)<Date.parse(e.observedAt)&&Date.parse(e.observedAt)<Date.parse(e.kickoff));
 assert.equal(e.source,"https://www.oddsderby.co.uk/odds/match/"+slug(e.home)+"-vs-"+slug(e.away)+"-"+e.kickoff.slice(0,10));
 assert.match(e.sourceSHA256,/^[0-9a-f]{64}$/);
 assert.equal(e.offers.length,9);
 assert.equal(new Set(e.offers.map(o=>o.book)).size,9);
 for(const o of e.offers){
  assert.equal(o.odds.length,3);
  assert.ok(o.odds.every(v=>Number.isFinite(v)&&v>1&&v<=500));
  const sum=o.odds.reduce((n,v)=>n+1/v,0);
  assert.ok(sum>=1&&sum<=1.25);
 }
 for(const ledger of [trial,best]){
  const original=ledger.entries.find(x=>x.id===e.id);
  assert.equal(original.round,19);
  assert.equal(original.quote,null);
  assert.deepEqual(original.forecasts,{});
 }
}
console.log("GW19: 90 named lines, dated fixture identities, unpriced original trials verified.");
