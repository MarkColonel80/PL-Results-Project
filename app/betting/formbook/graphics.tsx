import {useId,useState} from 'react'
import {teams,stats,type Row} from './lib/engine'
import {ChevronDown} from 'lucide-react'
export const names=['Research','80/20 form','Draw adjusted','Bookmakers'],colours=['#00aa7c','#467af4','#9254e9','#76849b']
export const short=(team:string)=>['Bournemouth','Arsenal','Aston Villa','Brentford','Brighton','Chelsea','Coventry','Crystal Palace','Everton','Fulham','Hull','Ipswich','Leeds','Liverpool','Man City','Man Utd','Newcastle',"Nott’m Forest",'Sunderland','Spurs'][teams.indexOf(team)]||team
const kits=['df2834 161722 s','ee2437 ffffff a','92184a 8dd9f8 a','ed2339 ffffff s','1a75d1 ffffff s','174bc3 ffffff','81cff8 14224e','194ccb e51e35 s','2048c1 ffffff','ffffff 15191f','ffae12 21222c s','1a66ce ffffff','ffffff fbc92a','dc122b ffffff','7ec8ef ffffff','e62930 251f2a','151826 ffffff s','e72a39 ffffff','ed2437 ffffff s','ffffff 171e41']
export function Kit({team,size=25}:{team:string,size?:number}){
 const id=useId().replaceAll(':',''),[a,b,k]=(kits[teams.indexOf(team)]||kits[12]).split(' '),c='#'+a,d='#'+b
 const path="M12 3 6 5 1 14 7.5 17.5 10 14 9 31 Q18 33 27 31 L26 14 28.5 17.5 35 14 30 5 24 3 22 2 Q18 6 14 2Z"
 return <svg width={size} height={size} aria-hidden viewBox="0 0 36 35" className="kit"><defs><clipPath id={id}><path d={path}/></clipPath><linearGradient id={id+'g'}><stop stopColor="#001234" stopOpacity=".25"/><stop offset=".45" stopColor="#fff" stopOpacity=".06"/><stop offset="1" stopColor="#001234" stopOpacity=".22"/></linearGradient></defs>
 <path d={path} fill={c}/><g clipPath={'url(#'+id+')'}>{k==='s'&&<path stroke={d} strokeWidth="3.6" d="M11 0v35M18 0v35M25 0v35"/>}{k==='a'&&<path fill={d} d="M6 4L10 11V20H0V4M30 4L26 11V20H36V4"/>}
 <path d="M1 12L9 16M35 12L27 16" stroke={d} strokeWidth="2"/><path d="M13 2Q18 11 23 2" fill="#171c30" stroke={d} strokeWidth="1.6"/>
 <path d="M10 13L13 29L9 34M26 13L23 29L28 34" opacity=".09"/><path d={path} fill={'url(#'+id+'g)'}/><path fill={a==='ffffff'?'#24345b':'#fff'} d="M20 10h3v2l-1.5 1L20 12Z"/></g><path d={path} fill="none" stroke="#142237" strokeOpacity=".26" strokeWidth=".8"/></svg>
}
export function Select({value,set,options,label}:{value:any,set:(v:any)=>void,options:(string|number)[][],label:string}){
 return <label className="select"><select aria-label={label} value={value} onChange={e=>set(e.target.value)}>{options.map(([v,n])=><option key={v} value={v}>{n}</option>)}</select><ChevronDown size={15}/></label>
}
export function Dot({i}:{i:number}){return <i className="dot" style={{background:colours[i]}}/>}
function line(points:number[][]){return points.map(([x,y],i)=>{if(!i)return 'M'+x+' '+y
 const [a,b]=points[i-1],m=(x-a)*.33
 return 'C'+[a+m,b+(y-(points[i-2]?.[1]??b))*.14,x-m,y-((points[i+1]?.[1]??y)-b)*.14,x,y].join(' ')}).join(' ')}
export function Spark({data,i}:{data:number[],i:number}){
 const id=useId().replaceAll(':',''),a=data.filter(Number.isFinite),low=Math.min(...a),range=Math.max(...a)-low||1
 if(a.length<2)return null
 const d=line(a.map((n,k)=>[2+k*94/(a.length-1),34-(n-low)/range*29]))
 return <svg className="spark" viewBox="0 0 100 44" aria-hidden><defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop stopColor={colours[i]} stopOpacity=".21"/><stop offset="1" stopColor={colours[i]} stopOpacity="0"/></linearGradient></defs><path d={d+' V44 H2Z'} fill={'url(#'+id+')'}/><path stroke={colours[i]} strokeWidth="2.2" strokeLinecap="round" d={d} fill="none"/></svg>
}
export function Chart({rows}:{rows:Row[]}){
 const [metric,set]=useState<'profit'|'brier'|'accuracy'>('profit'),[hover,over]=useState(-1),[off,toggle]=useState<number[]>([])
 const weeks=Array.from(new Set(rows.filter(r=>r.score&&r.probs[0].length).map(r=>r.gw))).sort((a,b)=>a-b)
 const curves=(metric==='profit'?[0,1,2]:[0,1,2,3]).map(i=>weeks.map(w=>stats(rows.filter(r=>r.gw<=w),i)[metric]))
 const values=curves.flat().filter(Number.isFinite),mn=Math.min(...values),mx=Math.max(...values)
 const step=metric==='profit'?Math.max(1,Math.ceil((Math.max(mx,0)-Math.min(mn,0))/5)):Math.max(.01,Math.ceil((mx-mn)*20)/100)
 const min=Math.floor((metric==='profit'?Math.min(0,mn):mn)/step)*step,max=Math.max(min+step*2,Math.ceil((metric==='profit'?Math.max(mx,0):mx)/step)*step)
 const ticks=values.length?Array.from({length:Math.round((max-min)/step)+1},(_,i)=>max-i*step):[]
 const x=(j:number)=>weeks.length===1?320:j/(weeks.length-1)*640,y=(n:number)=>180*(max-n)/(max-min),fmt=(v:number,d=false)=>metric==='profit'?(v>0?'+':'')+v.toFixed(d?2:0)+(d?'u':''):metric==='brier'?v.toFixed(d?3:2):Math.round(v*100)+'%'
 return <section className="card chart"><div className="between"><h2>Model performance</h2><Select label="Chart metric" value={metric} set={set} options={[['profit','Profit (units)'],['accuracy','Accuracy'],['brier','Brier score']]}/></div>
 <div className="legend">{curves.map((_,i)=><button className={off.includes(i)?'muted':''} onClick={()=>toggle(off.includes(i)?off.filter(n=>n!==i):[...off,i])} key={i}><Dot i={i}/>{names[i]}</button>)}</div>
 {values.length?<div className="plot" onPointerMove={e=>{let r=e.currentTarget.getBoundingClientRect();over(Math.max(0,Math.min(weeks.length-1,Math.round((e.clientX-r.left)/r.width*(weeks.length-1)))))}} onPointerLeave={()=>over(-1)}>
 {ticks.map(t=><div className={'gridline '+(Math.abs(t)<.0001?'zero':'')} style={{top:y(t)/1.8+'%'}} key={t}><span>{fmt(t)}</span></div>)}
 {weeks.map((w,i)=>i===weeks.length-1||i%Math.ceil(weeks.length/8)===0&&i<weeks.length-2?<span className="x" key={w} style={{left:x(i)/6.4+'%'}}>GW{w}</span>:null)}
 <svg viewBox="0 0 640 180" preserveAspectRatio="none" aria-label={'Cumulative '+metric+' by gameweek'}>{curves.map((v,i)=>!off.includes(i)&&<path key={i} vectorEffect="non-scaling-stroke" d={line(v.map((n,j)=>[x(j),y(n)]))} stroke={colours[i]} fill="none" strokeWidth="2.7" strokeLinecap="round" strokeDasharray={i===3?'5 4':''}/>)}</svg>
 {curves.map((v,i)=>!off.includes(i)&&<i key={i} className="point" style={{left:x(hover<0?v.length-1:hover)/6.4+'%',top:y(v[hover<0?v.length-1:hover])/1.8+'%',background:colours[i]}}/>)}
 {weeks[hover]&&<div className="hover" style={{left:x(hover)/6.4+'%'}}><div style={hover>=weeks.length/2?{right:10}:{left:10}}>GW{weeks[hover]}{curves.map((v,i)=><div className="between" key={i}>{names[i]} <b>{fmt(v[hover],true)}</b></div>)}</div></div>}</div>:<p>No scored forecasts yet.</p>}
 </section>
}
