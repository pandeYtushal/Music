import {motion,useReducedMotion} from 'motion/react';
import {Button} from './ui/button';
import TrackRows from './TrackRows';
import {useState} from 'react';
import {useQuery} from '@tanstack/react-query';
import {FiPlay,FiX,FiArrowUpRight} from 'react-icons/fi';
import {searchSongs} from '../api/saavn';
import {usePlayerStore} from '../store/usePlayerStore';
import {isYouTubeId,pickAudioUrl} from '../utils/media';

const mixes = [
  ['Sukoon','Soft acoustic & indie',['Husn','Baarishein','Kasoor','Alag Aasmaan','Kho Gaye Hum Kahan','Iktara','Shaam','Phir Le Aya Dil']],
  ['Gym Mode','Workout anthems',['Zinda','Sultan','Malhari','Sher Aaya Sher','Kar Har Maidaan Fateh','Bhaag Milkha Bhaag','Dangal','Chak De India']],
  ['Night Drive','Midnight pop & R&B',['Excuses','With You','Insane','Softly','Lover','Hass Hass','Brown Munde','Ilahi']],
  ['Bollywood Gold','90s essentials',['Pehla Nasha','Tujhe Dekha To','Chaiyya Chaiyya','Ek Ladki Ko Dekha','Dil Se Re','Tu Hi Re','Kuch Kuch Hota Hai','Chand Chhupa Badal Mein']],
];

function MixCard({mix,index,open,onClick}) {
  const [name,desc] = mix;
  const reduced = useReducedMotion();
  return <motion.button aria-expanded={open} onClick={onClick}
    whileHover={reduced?undefined:{y:-2}} whileTap={reduced?undefined:{scale:.985}}
    transition={{duration:.16}}>
    <svg viewBox="-50 -50 100 100" fill="currentColor" aria-hidden="true">
      {Array.from({length:16},(_,j)=>{
        if(index===0) return <ellipse key={j} rx="45" ry="17" transform={'rotate('+j*11.25+')'} fill="none" stroke="currentColor" strokeWidth="1.7"/>;
        if(index===1) return <rect key={j} x="-5" y="-47" width="10" height="34" transform={'rotate('+j*22.5+')'}/>;
        if(index===2) return <circle key={j} cx={j*1.55} r={45-j*2.7} fill="none" stroke="currentColor" strokeWidth="1.7"/>;
        return <rect key={j} x="-33" y="-33" width="66" height="66" transform={'rotate('+j*5.625+') scale('+(1-j*.05)+')'} fill="none" stroke="currentColor" strokeWidth="2.5"/>;
      })}
    </svg>
    <span><b>{name}</b><small>{desc}</small></span><FiArrowUpRight size={16}/>
  </motion.button>;
}

async function resolveMix(titles,signal) {
  const tracks = new Array(titles.length);
  let cursor = 0;
  async function worker() {
    while (cursor < titles.length && !signal.aborted) {
      const index = cursor++;
      const title = titles[index].toLowerCase();
      const results = await searchSongs(title,{limit:8,signal}).catch(()=>[]);
      tracks[index] = results.find(s=>s.name.toLowerCase().startsWith(title) &&
        !/remix|karaoke|slowed|cover|reverb/i.test(s.name) && (pickAudioUrl(s.downloadUrl) || isYouTubeId(s.id)));
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  return tracks.filter(Boolean);
}

export default function Mixes() {
  const [selected,select] = useState(null);
  const play = usePlayerStore(s=>s.setCurrentVideo);
  const mix = mixes[selected];
  const {data=[],isFetching,refetch} = useQuery({
    queryKey:['mix',selected], enabled:!!mix, queryFn:({signal})=>resolveMix(mix[2],signal), staleTime:600000
  });
  return <section>
    <h2>Mixes</h2>
    <div className="mixes">{mixes.map((item,i)=>
      <MixCard key={item[0]} index={i} mix={item} open={selected===i} onClick={()=>select(selected===i?null:i)}/>)}</div>
    {mix && <div className="mix-detail">
      <h2>{mix[0]}
        {data.length>0 && <Button size="sm" onClick={()=>play(data[0],data)}><FiPlay/>Play all · {data.length}</Button>}
        <button aria-label="Close playlist" className="ml-auto" onClick={()=>select(null)}><FiX/></button>
      </h2>
      {data.length ? <TrackRows songs={data}/> : isFetching ? 'Loading tracks…' : <button onClick={()=>refetch()}>Tracks unavailable. Retry</button>}
    </div>}
  </section>;
}
