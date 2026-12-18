const norm=value=>(value||'').normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ');
const lead=s=>norm(s?.primaryArtists?.split(',')[0]);
const title=s=>norm(s.name).replace(/\s*[([]official (video|audio)[)\]]/g,'');

export function taste({sessions, languages, favorites, current}) {
  const artists=new Map(), langs=new Map();
  function add(map,key,n){if(key) map.set(key,(map.get(key)||0)+n);}
  for (const s of favorites) {
    add(artists,lead(s),3);
    add(langs,norm(s.language),2);
  }
  sessions.slice(0,100).forEach((s,i)=>{
    const weight=(s.outcome==='skip'?-3:s.outcome==='complete'?4:Math.min(3,s.seconds/30))/(1+i/30);
    add(artists,lead(s),weight);
    add(langs,norm(s.language),weight);
  });
  const best=map=>[...map].filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]).map(([key])=>key);
  const choices=languages.length ? languages.map(norm) :
    [...new Set([norm(current?.language),...best(langs),'hindi','english','tamil'].filter(Boolean))].slice(0,3);
  return {artists,choices,top:best(artists).find(a=>a!==lead(current))};
}

export function rankTracks(groups,profile,limit=24) {
  const {sessions,hidden,current,queue=[]}=profile;
  const {artists,choices}=taste(profile);
  const seen=new Set([...hidden,...queue.map(s=>s.id),current?.id]);
  const recordings=[...queue];
  const recent=new Map(sessions.slice(0,20).reverse().map(s=>[s.id,s.outcome]));
  const pool=[];
  groups.forEach((songs,source)=>songs.forEach((song,index)=>{
    if(seen.has(song.id)) return;
    seen.add(song.id);
    const artist=lead(song);
    const familiar=artist===lead(current) || (artists.get(artist)||0)>0;
    const category=familiar?0:source===groups.length-1?2:1;
    const score=(artist===lead(current)?3:0)+Math.min(5,artists.get(artist)||0)
      +(choices.includes(norm(song.language))?3:0)
      -(recent.has(song.id)?recent.get(song.id)==='skip'?12:5:0)-index/10;
    const reason=artist===lead(current)?'Same artist as your current track':familiar?'From your listening and favorites':
      category===2?'A new sound to explore':song.language ? 'More in '+song.language : 'Related to your mix';
    pool.push({song:{...song,reason},artist,score,category});
  }));
  pool.sort((a,b)=>b.score-a.score);
  const result=[];
  const plan=[0,1,0,0,1,0,2,0,1,0];
  while(pool.length && result.length<limit){
    const last=lead(result.at(-1) || current);
    const slot=plan[result.length%10];
    let i=pool.findIndex(x=>x.artist!==last && x.category===slot && x.score>=0);
    if(i<0) i=pool.findIndex(x=>x.artist!==last);
    const [{song,artist}]=pool.splice(Math.max(i,0),1);
    if(recordings.some(s=>lead(s)===artist && title(s)===title(song) &&
      (!s.duration || !song.duration || Math.abs(s.duration-song.duration)<=3))) continue;
    recordings.push(song);
    result.push(song);
  }
  return result;
}
