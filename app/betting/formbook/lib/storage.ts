import {z} from 'zod'
import {initial,teams,uk,type State} from './engine'
const pair=(v:z.ZodNumber)=>z.array(v).length(2).optional()
const url=z.string().regex(/^https:\/\//).max(500).optional()
const time=z.string().max(45).refine(x=>Number.isFinite(Date.parse(x))).optional()
const name=z.string().refine(s=>teams.includes(s))
const odd=z.number().gt(1).max(1001)
const data=z.object({
 window:z.union([z.literal(24),z.literal(60)]),threshold:z.number().min(0).max(100),
 games:z.array(z.object({id:z.number().int().positive(),gw:z.number().int().min(19).max(38),h:name,a:name,
 ko:z.string().regex(/^2027-0[1-6]-\d\dT\d\d:\d\d$/).refine(x=>Number.isFinite(Date.parse(x))),
 score:pair(z.number().int().min(0).max(50)),xg:pair(z.number().min(0).max(50)),
 lines:z.array(z.tuple([z.string().trim().min(1).max(80),odd,odd,odd])).max(40),stamp:time,url,newsAt:time,newsUrl:url,report:url,news:z.string().max(6000).optional(),notes:z.string().max(2500).optional(),hold:z.boolean().optional(),xi:z.boolean().optional(),lock:z.array(z.array(z.number().min(0).max(1)).length(3)).length(4).optional(),lockedAt:time,window:z.number().optional(),threshold:z.number().optional()
 })).max(200)
})

export const key='pl-formbook:2026-27:v1'
export function validate(state:State,previous?:State):State{
 const parsed=data.safeParse(state)
 if(!parsed.success)throw Error('Check all fields. '+parsed.error.issues[0].path.join('.'))
 const rows=parsed.data.games,now=uk(new Date())
 const seen=new Set(),ids=new Set()
 for(const g of rows){
  const k=g.h+'|'+g.a
  if(seen.has(k)||ids.has(g.id)||g.id<=180||g.h===g.a||rows.filter(v=>v.gw===g.gw).length>10||g.score&&g.ko>now||g.xg&&!g.score||g.lines.some(l=>g.lines.filter(v=>v[0]===l[0]).length>1))throw Error('Check for duplicate fixtures, premature scores or repeated bookmakers.')
  if(g.lock&&(!g.lockedAt||uk(new Date(g.lockedAt))>=g.ko||g.lock.some(p=>Math.abs(p.reduce((a,b)=>a+b,0)-1)>1e-6)))throw Error('Invalid locked probabilities or timestamp.')
  seen.add(k);ids.add(g.id)
 }
 for(const prev of (previous??initial).games){
  const g=rows.find(x=>x.id===prev.id)
  if(!g||prev.h!==g.h||prev.a!==g.a||prev.gw!==g.gw)throw Error('Missing or mismatched saved fixture.')
  if(previous&&(prev.lock||prev.ko<=now)&&(prev.ko!==g.ko||JSON.stringify(prev.lines)!==JSON.stringify(g.lines)))throw Error('Prices are locked for this match.')
  if(previous&&prev.lock&&JSON.stringify(prev.lock)!==JSON.stringify(g.lock))throw Error('Locked forecasts cannot change.')
 }
 return parsed.data
}
