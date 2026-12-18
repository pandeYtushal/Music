import {useListening} from '../store/listening';
import CatalogPage from '../components/CatalogPage';


function Breakdown({title,entries,field}){
  const totals=new Map();
  for(const item of entries){
    const label=item[field]?.split(',')[0].trim();
    if(label) totals.set(label,(totals.get(label)||0)+item.seconds);
  }
  const rows=[...totals].sort((a,b)=>b[1]-a[1]).slice(0,6);
  if(!rows.length) return null;
  return <section><h2>{title}</h2>{rows.map(([label,seconds])=>
    <div key={label} className="py-3">
      <div className="flex justify-between gap-3 text-sm">
        <span className="truncate capitalize">{label}</span><span className="shrink-0 text-secondary">{time(seconds)}</span>
      </div>
      <div className="mt-3 bg-neutral-800"><div className="h-0.5 bg-white" style={{width:seconds/rows[0][1]*100+'%'}}/></div>
    </div>)}</section>;
}

function time(s){
  return s<60?s+'s':Math.floor(s/60)+'m '+s%60+'s';
}

export default function StatsDashboard(){

  const sessions=useListening(s=>s.sessions);
  const metrics=[
    ['Time listened',time(sessions.reduce((n,s)=>n+s.seconds,0))],
    ['Plays',sessions.length],
    ['Finished',sessions.filter(s=>s.outcome==='complete').length],
    ['Early skips',sessions.filter(s=>s.outcome==='skip').length],
  ];
  return <CatalogPage title="Listening stats">
    {!sessions.length ? <p>Play a track to start your listening history on this device.</p> : <>
      <p className="text-secondary text-sm">Your latest {sessions.length} plays on this device · up to 500</p>
      <section className="grid grid-cols-2 md:grid-cols-4 gap-6 py-6">
        {metrics.map(([label,value])=><div key={label}><small>{label}</small><p className="text-2xl font-semibold tabular-nums">{value}</p></div>)}
      </section>
      <div className="grid gap-8 md:grid-cols-2">
        <Breakdown entries={sessions} field="primaryArtists" title="Top artists"/>
        <Breakdown entries={sessions} field="language" title="Languages"/>
      </div>
    </>}
  </CatalogPage>;
}
