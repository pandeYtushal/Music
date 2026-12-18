import { useEffect, useMemo, useRef, useState } from 'react';
import { formatDuration } from '../../utils/format';

const count = 512;
const cache = new Map();

// Embedded players don't expose PCM. Give them a stable decorative envelope.
function pattern(id) {
  let seed = Array.from(String(id)).reduce((n,c)=>n*31+c.charCodeAt(0) | 0, 1);
  return Array.from({length:count},(_,i)=>{
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
    const envelope = .62 + .23*Math.sin(i*.049) + .15*Math.cos(i*.11);
    return 4 + Math.round(envelope*(10+23*seed/2**32));
  });
}

async function peaks(url, signal) {
  if (cache.has(url)) return cache.get(url);
  const response = await fetch(url,{signal,priority:'low',cache:'force-cache'});
  const bytes = Number(response.headers.get('content-length'));
  if (!response.ok || !bytes || bytes>6000000) {
    await response.body?.cancel();
    return;
  }
  const context = new OfflineAudioContext(1,1,8000);
  const audio = await context.decodeAudioData(await response.arrayBuffer());
  const samples = audio.getChannelData(0);
  const step = Math.floor(samples.length/count);
  const levels = Array.from({length:count},(_,i)=>{
    let sum = 0;
    for(let j=i*step;j<(i+1)*step;j+=8) sum+=samples[j]**2;
    return Math.sqrt(sum);
  });
  const max = Math.max(...levels,0.001);
  const values = levels.map(level=>4+Math.round(32*level/max));
  if (cache.size >= 40) cache.delete(cache.keys().next().value);
  cache.set(url, values);
  return values;
}

export default function WaveSeek({trackId,url,played,duration,onSeek}) {
  const [decoded,setDecoded] = useState(null);
  const [preview,setPreview] = useState(null);
  const track = useRef(null);
  const [bars,setBars] = useState(120);
  useEffect(()=>{
    const observer = new ResizeObserver(([entry])=>{
      setBars(Math.max(1,Math.min(count,Math.round(entry.contentRect.width/4))));
    });
    observer.observe(track.current);
    return ()=>observer.disconnect();
  },[]);
  const progress = Math.max(0,Math.min(1,played || 0));
  const seconds = duration || 0;
  useEffect(()=>{
    if (!url || !window.OfflineAudioContext || navigator.connection?.saveData || /2g|3g/.test(navigator.connection?.effectiveType) ||
        !window.matchMedia('(min-width:768px)').matches) return;
    const controller = new AbortController();
    const timer = setTimeout(()=>{
      peaks(url,controller.signal).then(values=>{
        if (!controller.signal.aborted && values) setDecoded({url,values});
      }).catch(()=>{}); // CORS or unsupported format: retain the decorative bars.
    },2200);
    return ()=>{clearTimeout(timer);controller.abort()};
  },[url]);

  const shape = useMemo(()=>{
    const heights = decoded && decoded.url===url ? decoded.values : pattern(trackId);
    return Array.from({length:bars},(_,i)=>{
      const h = heights[Math.floor(i*count/bars)];
      return 'M'+(i*4+2)+' '+(20-h/2)+'v'+h;
    }).join('');
  },[decoded,url,trackId,bars]);

  function point(e) {
    const box = e.currentTarget.getBoundingClientRect();
    setPreview(Math.max(0,Math.min(1,(e.clientX-box.left)/box.width)));
  }

  return <div className="wave-seek">
    <time>{formatDuration(seconds*progress)}</time>
    <div className="wave-track" ref={track}>
      <svg viewBox={'0 0 '+bars*4+' 40'} preserveAspectRatio="none" aria-hidden="true" strokeWidth="2.15" strokeLinecap="round">
        <path d={shape} stroke="#555"/>
        <path d={shape} stroke="white" style={{clipPath:'inset(0 '+(100-progress*100)+'% 0 0)'}}/>
      </svg>
      <i className="wave-cursor" style={{left:progress*100+'%'}} aria-hidden="true"/>
      {preview!==null && <span className="wave-marker" style={{left:preview*100+'%'}}>{formatDuration(seconds*preview)}</span>}
      <input type="range" min="0" max="10000" step="1" value={Math.round(progress*10000)}
        aria-label="Seek position" aria-valuetext={formatDuration(seconds*progress)+' of '+formatDuration(seconds)}
        onPointerMove={point} onPointerLeave={()=>setPreview(null)} onPointerCancel={()=>setPreview(null)}
        onPointerUp={e=>{if(e.pointerType!=='mouse')setPreview(null)}}
        onChange={e=>onSeek(Number(e.target.value)/10000)}
        onKeyDown={e=>{
          if(seconds && ['ArrowRight','ArrowLeft'].includes(e.key)){
            e.preventDefault();
            onSeek(Math.max(0,Math.min(1,progress+(e.key==='ArrowRight'?5:-5)/seconds)));
          }
        }}/>
    </div>
    <time>{formatDuration(seconds)}</time>
  </div>;
}
