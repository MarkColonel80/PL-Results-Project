import {applyTable} from "./lib/bulk"
import {useState,type ReactNode,useEffect,useRef} from 'react'
import {X,RefreshCw,Plus,Lock,Trash2,Save,TriangleAlert} from 'lucide-react'
import {predict,teams,uk,sides,top,type Game,type Row,type State} from './lib/engine'
import {short,Kit,names,Dot,Select} from './graphics'
import {date,dec,pct,pick,stamp,signed} from './shared'
export function Modal({title,close,children}:{title:string,close:()=>void,children:ReactNode}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const d=ref.current!;d.showModal();return()=>d.close()},[])
 return <dialog ref={ref} onCancel={close} aria-label={title}><div className="modalheader between"><h2>{title}</h2><button onClick={close} aria-label="Close"><X size={22}/></button></div>{children}</dialog>
}
type SaveFn=(d:State,gw?:number)=>Promise<void>
export function Editor({state,row,gw,save,close,busy}:{state:State,row?:Row,gw:number,save:SaveFn,close:()=>void,busy:boolean}){
 const [s,set]=useState<State>(()=>structuredClone(state)),[id,choose]=useState(row?.id??0),[mode,change]=useState(row?'match':'round'),[msg,say]=useState(''),[loading,wait]=useState(false)
 const now=uk(new Date()),g=s.games.find(x=>x.id===id),group=s.games.filter(x=>x.gw===gw),w=row?.gw??gw
 const current=mode==='match'?row:undefined
 const fixed=!!g?.lock||!!g&&g.ko<=now
 function update(v:Partial<Game>){set({...s,games:s.games.map(x=>x.id===id?{...x,...v}:x)})}
 function edit(x:Game){choose(x.id);change('edit');say('')}
 function back(){change('round');choose(0)}
 function add(){
 const num=Math.max(...s.games.map(x=>x.id))+1
 const left=teams.filter(t=>!group.some(x=>x.h===t||x.a===t))
 const ng={id:num,gw,h:left[0]||teams[0],a:left[1]||teams[1],ko:group[0]?.ko??now.slice(0,10)+'T15:00',lines:[]}
 set({...s,games:[...s.games,ng]});edit(ng)
 }
 function freeze(game:Game,r:Row){
 return {...game,lock:r.probs,window:s.window,threshold:s.threshold,lockedAt:new Date().toISOString()}
 }
 async function commit(lock=false){
 try{
 const rs=lock?predict(s):[]
 const games=s.games.map(x=>{
 const r=rs.find(v=>v.id===x.id)!
 if(!x.lock&&lock&&x.id===id){if(x.ko<=uk(new Date())||!r.probs.every(p=>p.length===3))throw Error('This fixture cannot be locked. Check prices and kick-off.');return freeze(x,r)}
 return x
 })
 await save({...s,games},w)
 }catch(e){say((e as Error).message)}
 }
 async function refresh(){
 wait(true);say('')
 try{
 const d:any=await (await fetch('/api/formbook/refresh',{cache:'no-store'})).json()
 if(!d.games)throw Error()
 const games=structuredClone(s.games)
 let added=0,quotes=0,updates=0,results=0
 for(const fx of d.games.filter((x:Game)=>x.gw===gw)){
 if(!games.some(x=>x.h===fx.h&&x.a===fx.a)&&games.filter(x=>x.gw===gw).length<10){
 games.push({...fx,id:Math.max(...games.map(x=>x.id))+1,lines:[]});added++
 }}
 for(const x of games.filter(x=>x.gw===gw)){
 const same=(z:Game)=>z.h===x.h&&z.a===x.a&&z.ko===x.ko
 const fx=d.games.find(same)
 if(x.ko<=now){
 const final=d.scores.find((z:any)=>z.h===x.h&&z.a===x.a&&z.date===x.ko.slice(0,10))
 if(!x.score&&(fx?.score||final?.score)){x.score=fx?.score??final.score;results++}
 if(!x.xg&&final?.xg&&String(final.score)===String(x.score)){x.xg=final.xg;results++}
 }else if(!x.lock){
 const panel=d.originalPanels?.find(same)
 if(panel&&(!x.stamp||Date.parse(panel.stamp)>Date.parse(x.stamp))){x.lines=panel.lines;x.url=panel.url;x.stamp=panel.stamp;quotes++}
 const line=d.prices.find(same)
 if(line){x.lines=line.lines;x.url=d.coupon;x.stamp=d.stamp;quotes++}
 if(fx&&d.news[x.h]&&d.news[x.a]){
 const news=[x.h,x.a].map(t=>short(t)+' – '+(d.news[t].join(' · ')||'No FPL flags')).join('\n')
 if(news.length<=6000){x.news=news;x.newsAt=d.stamp;x.newsUrl='https://fantasy.premierleague.com/';updates++}
 }
 }}
 set({...s,games})
 say(added+quotes+updates+results?'Review before saving. Added '+added+' fixtures, '+quotes+' price panels, '+updates+' team reports and '+results+' result or xG updates. Unmatched data retained.':'No matching updates available. Current inputs retained. Edit a match below or try again later.')
 }catch{say('The feeds are unavailable. Your data is unchanged. You can edit any fixture below.')}finally{wait(false)}
 }
 const [form,setForm]=useState(false),[bulk,expand]=useState(false),[table,paste]=useState('')
 function loadTable(){
  try{const games=applyTable(s.games,gw,table,now,new Date().toISOString())
   set({...s,games});say('Table applied to the draft. Review the changes below and save.');expand(false);paste('')
  }catch(e){say((e as Error).message)}
 }
 const isNew=g&&!state.games.some(x=>x.id===id)
 const button=<button className="primary" disabled={busy||loading} onClick={()=>commit()}><Save size={17}/>{busy?'Saving…':'Save changes'}</button>
 return <Modal title={mode==='round'?'Update gameweek '+gw:mode==='edit'?'Edit fixture':'Fixture review'} close={close}>
 <div className="inner">
 {mode==='round'&&<>
 <div className="between"><h3>Latest inputs</h3><button className="outline" disabled={loading||busy} onClick={refresh}><RefreshCw size={16}/>{loading?'Checking…':'Fetch latest'}</button></div>
 <p>Check the weekly archive, FPL and Football-Data. Changes save in this browser only. A matched price panel replaces the previous one on save. Your notes stay in place.</p>
 <button className="link" onClick={()=>expand(!bulk)}>{bulk?'Hide table':'Paste weekly inputs'}</button>
 {bulk&&<div><p>Paste comma or tab-separated rows with the header below. Use one row per fixture. Leave unchanged cells blank. A new book and all three prices replace that fixture’s panel. Use HG and AG for the final score.</p>
 <code>Home,Away,Book,H,D,A,News,HG,AG,HxG,AxG</code>
 <textarea aria-label="Paste data" value={table} onChange={e=>paste(e.target.value)}/>
 <div className="between"><button className="link" onClick={()=>paste('Home,Away,Book,H,D,A,News,HG,AG,HxG,AxG\n'+group.map(g=>[short(g.h),short(g.a)].join(',')+',,,,,,,,,').join('\n'))}>Fill teams</button><button className="outline" onClick={loadTable}>Apply to draft</button></div></div>}
 {msg&&<div className="notice">{msg}</div>}
 <div className="stack">{group.map(x=><button key={x.id} className="editrow between" onClick={()=>edit(x)}><span><b>{short(x.h)} v {short(x.a)}</b><small>{date(x.ko)} · {x.ko.slice(11)} · {x.score?x.xg?'xG saved':'Needs xG':x.lines.length+' books · '+(x.news?'News added':'Needs news')}</small></span><span className="inline">{x.lock&&<Lock size={14}/>}{x.score?.join(' – ')||'Edit'}</span></button>)}</div>
 {group.length<10&&<button className="outline" onClick={add}><Plus size={17}/>Add fixture</button>}
 <div className="between section"><h3>Model settings</h3><button className="link" onClick={()=>setForm(!form)}>{form?'Hide':'Adjust'}</button></div>
 {form?<div className="fields"><label>Team form<Select label="Team form" value={s.window} set={v=>set({...s,window:+v})} options={[[60,'60 matches · Formbook'],[24,'24 matches · Weekend Review']]}/></label><label>Minimum EV (%)<input type="number" min="0" max="100" value={s.threshold} onChange={e=>set({...s,threshold:+e.target.value})}/></label></div>:<p>{s.window} matches per team · {s.threshold}% minimum EV · 60 league matches</p>}
 </>}
 {mode==='match'&&current&&<>
 <div className="versus"><Kit team={current.h} size={38}/>{short(current.h)} <span>{current.score?.join(' – ')||'v'}</span> {short(current.a)}<Kit team={current.a} size={38}/></div>
 <p className="centre">GW{current.gw} · {date(current.ko)} · {current.ko.slice(11)} UK · {current.lock?'Locked':'Replay / preview'}</p>
 {current.reason&&<div className="notice">{current.reason}</div>}
 <div className="scroll"><table><thead><tr>{['Model','Home','Draw','Away','Pick','EV'].map(n=><th key={n}>{n}</th>)}</tr></thead><tbody>{names.map((name,i)=>{
 const b=current.bets[i],p=current.probs[i]
 return <tr key={i}><td><Dot i={i}/>{name}</td>{sides.map(j=><td key={j} className={top(p)===j?'strong':''}>{pct(p[j])}</td>)}<td>{i===3?'—':b.take?pick(current,b.side):Number.isFinite(b.ev)?'Pass':'—'}</td><td>{i<3?signed(b.ev):'—'}</td></tr>
 })}</tbody></table></div>
 {current.original&&<div className="archive"><b>Original Research forecast</b><p>{current.original.probs.map((v,i)=>['Home','Draw','Away'][i]+' '+pct(v)).join(' · ')}</p><small>Saved {stamp(current.original.at)} UK · 24 team games · {current.gw===19?60:15} league games</small></div>}
 <p>{current.ref||'No reference'} · {current.window??s.window}-match form · {current.samples[0]} / {current.samples[1]} team games · {current.samples[2]} / {current.samples[3]} venue games</p>
 {current.bets.slice(0,3).map((b,i)=>b.take&&<p key={i}><b>{names[i]}</b> · {pick(current,b.side)} at {dec(current.odds[b.side])} with {current.books[b.side]} · fair {dec(1/current.probs[i][b.side])} · break-even {pct(1/current.odds[b.side])}</p>)}
 <h3 className="section">Team news {current.hold?'· On hold':current.xi?'· Line-ups checked':'· Provisional'}</h3><p className="news">{current.news||'No team report saved.'}</p>
 {current.newsAt&&<small>{stamp(current.newsAt)} UK {current.newsUrl&&<a href={current.newsUrl} target="_blank" rel="noreferrer">Team source</a>}</small>}
 {current.notes&&<p className="news">{current.notes}</p>}
 {current.score&&<p>Final score {current.score.join(' – ')} · xG {current.xg?.join(' – ')||'pending'}</p>}
 {current.report&&<a href={current.report} target="_blank" rel="noreferrer">Match report</a>}
 <h3 className="section">Bookmaker comparison</h3><p>{current.stamp?stamp(current.stamp)+' UK':current.gw<=18?'Opening prices':'No timestamp'} {current.url&&<a href={current.url} target="_blank" rel="noreferrer">Odds source</a>}</p>
 <table><thead><tr><th>Book</th><th>Home</th><th>Draw</th><th>Away</th></tr></thead><tbody>{current.lines.map(([book,...v])=><tr key={book}><td>{book}</td>{v.map((o,i)=><td key={i} className={current.odds[i]===o?'green strong':''}>{dec(+o)}</td>)}</tr>)}</tbody></table>
 {current.close&&<p>Closing average · {current.close.join(' / ')}</p>}
 </>}
 {mode==='edit'&&g&&<>
 {isNew?<div className="fields">{(['h','a'] as const).map(k=><label key={k}>{k==='h'?'Home':'Away'}<Select label={k} value={g[k]} set={v=>update({[k]:v})} options={teams.map(t=>[t,short(t)])}/></label>)}</div>:<h3>{short(g.h)} v {short(g.a)}</h3>}
 <label>UK kick-off<input disabled={fixed} type="datetime-local" value={g.ko} onChange={e=>update({ko:e.target.value})}/></label>
 {fixed?<p>Prices are frozen at lock or kick-off. Add the final score and both teams’ xG to advance form.</p>:<>
 <h3 className="section">Decimal prices</h3><p>Use one current snapshot. William Hill is the benchmark if present, otherwise the first line. Confirm the panel when editing prices.</p>
 <div className="line cap"><span>Book</span><span>Home</span><span>Draw</span><span>Away</span></div>
 {g.lines.map((l,j)=><div className="line" key={j}>{l.map((o,i)=><input key={i} aria-label={['Book','Home','Draw','Away'][i]+' '+(j+1)} value={o||''} type={i?'number':'text'} step="any" onChange={e=>update({stamp:new Date().toISOString(),url:undefined,lines:g.lines.map((row,k)=>k===j?row.map((v,m)=>m===i?(i?Number(e.target.value):e.target.value):v):row)})}/>)}<button aria-label="Remove book" onClick={()=>update({lines:g.lines.filter((_,k)=>k!==j)})}><Trash2 size={16}/></button></div>)}
 <button className="link" onClick={()=>update({lines:[...g.lines,['',0,0,0]]})}>Add bookmaker</button>
 <button className="link inline" style={{marginLeft:22}} onClick={()=>update({lines:[['William Hill',0,0,0]],url:undefined,stamp:undefined})}>Start fresh panel</button>
 <label>Team news<textarea value={g.news||''} onChange={e=>update({news:e.target.value,newsAt:new Date().toISOString(),newsUrl:undefined})}/></label>
 <label className="check"><input type="checkbox" checked={!!g.xi} onChange={e=>update({xi:e.target.checked})}/>Both line-ups checked</label>
 <label className="check"><input type="checkbox" checked={!!g.hold} onChange={e=>update({hold:e.target.checked})}/>Hold out of best bets pending team news</label>
 </>}
 {g.ko<=now&&(['score','xg'] as const).map(k=><div key={k} className="fields">{[0,1].map(i=><label key={i}>{i?'Away':'Home'} {k==='score'?'goals':'xG'}<input type="number" step="any" min={0} value={g[k]?.[i]??''} onChange={e=>{const pair:any=[...(g[k]??[undefined,undefined])];pair[i]=e.target.value===''?undefined:+e.target.value;update({[k]:pair.every((x:any)=>x===undefined)?undefined:pair})}}/></label>)}</div>)}
 <label>Review notes<textarea placeholder="Availability, rotation or reasons to pass" value={g.notes||''} onChange={e=>update({notes:e.target.value})}/></label>
 {isNew&&<button className="link negative" onClick={()=>{set({...s,games:s.games.filter(x=>x.id!==id)});back()}}>Discard fixture</button>}
 </>}
 {mode==='edit'&&!!g?.lines.length&&!fixed?<p>Manual price edits mark this panel as reviewed now. Check all remaining lines or start a fresh panel.</p>:null}
 {mode!=='round'&&msg&&<div className="notice">{msg}</div>}
 </div>
 <div className="modalfoot between">{mode==='round'?<button onClick={close}>Cancel</button>:mode==='match'?<button onClick={close}>Close</button>:<button className="link" onClick={back}>Review gameweek</button>}
 {mode==='match'?g&&<div className="inline">{!fixed&&current?.probs[1].length?<button disabled={busy} className="outline" onClick={()=>commit(true)}><Lock size={15}/>Lock forecast</button>:null}<button className="primary" onClick={()=>edit(g)}>Edit inputs</button></div>:button}</div></Modal>
}
