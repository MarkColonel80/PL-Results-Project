import assert from "node:assert/strict"
import fs from "node:fs"
const read=p=>JSON.parse(fs.readFileSync(p))
const panel=read("data/weekend-2027-01-02-comparison.json")
const refs=read("data/forward-trial.json").entries
const best=read("data/forward-best.json").entries
const base="app/betting/formbook/data/"
const archive=read(base+"archived.json")
const games=read(base+"history.json")
const offers=read(base+"next.json")
assert.equal(games.length,180)
const saved=games.filter(x=>archive[x.h+"|"+x.a])
assert.equal(saved.length,125)
const brier=saved.reduce((total,x)=>{
 const actual=1-Math.sign(x.score[0]-x.score[1])
 return total+archive[x.h+"|"+x.a].probs.reduce((s,p,i)=>s+(p-Number(i===actual))**2,0)
},0)/saved.length
assert.ok(Math.abs(brier-.6154698309932197)<1e-10)
assert.equal(panel.entries.length,9)
const picks=[[],[],[]]
for(const e of panel.entries){
 for(const data of [refs,best]){
 const original=data.find(r=>r.id===e.id)
 assert.deepEqual([original.home,original.away,original.kickoff,original.quote],[e.home,e.away,e.kickoff,null])
 }
 const game=offers.find(x=>x.h===e.home&&x.a===e.away)
 assert.equal(Date.parse(game.ko+'Z'),Date.parse(e.kickoff))
 assert.deepEqual(game.lines,e.offers.map(o=>[o.book,...o.odds]))
 assert.equal(new Set(e.offers.map(o=>o.book)).size,18)
 assert.ok(Date.parse(e.observedAt)<Date.parse(e.kickoff))
 assert.ok(Date.parse(e.newsAt)<Date.parse(e.kickoff))
 assert.deepEqual(e.probabilities[0],archive[e.home+'|'+e.away].probs)
 assert.equal(Math.max(...e.probabilities[0]),e.probabilities[0][0])
 const bestOdds=[0,1,2].map(k=>Math.max(...e.offers.map(o=>o.odds[k])))
 for(let i=0;i<3;i++){
 const returns=e.probabilities[i].map((v,j)=>v*bestOdds[j]-1)
 if(Math.max(...returns)>=.05)picks[i].push(returns.indexOf(Math.max(...returns)))
 }
}
assert.equal(picks[0].filter(v=>v===2).length,7)
assert.deepEqual(picks.map(a=>a.length),[9,2,9])
console.log('125 frozen Research forecasts, 162 bookmaker lines, fixture identities and trial gaps verified')
