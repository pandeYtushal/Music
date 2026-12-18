import {uniqueRecordings} from '../utils/library';
import {Tabs,TabsList,TabsTrigger,TabsContent} from '../components/ui/tabs';
import {Button} from '../components/ui/button';
import {motion,useReducedMotion} from 'motion/react';
import {useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {useRadio} from '../hooks/useRadio';
import {FiChevronLeft,FiChevronRight,FiPlay} from 'react-icons/fi';
import {usePlayerStore} from '../store/usePlayerStore';

import {pickImageUrl} from '../utils/media';
import useDocumentTitle from '../hooks/useDocumentTitle';
import Mixes from '../components/Mixes';
import TrackRows from '../components/TrackRows';

const moods = {All:'',Chill:'indie acoustic',Gym:'workout',Party:'party hits',Romance:'romantic hits'};

function Shelf({title,songs,recent}) {
  const ref = useRef(null);
  const play = usePlayerStore(s=>s.setCurrentVideo);
  return <section className="rotation">
    <h1>{title}<span className="ml-auto"/>
      {recent && <Link className="lg:hidden" to="/recently-played">See all</Link>}
      {songs.length>2 && [-1,1].map(dir=><Button size="icon" variant="ghost" className="h-7 w-7 hover:bg-surface-raised hover:text-primary" key={dir} aria-label={dir===1?'Scroll right':'Scroll left'} onClick={()=>ref.current.scrollBy({left:dir*ref.current.clientWidth,behavior:'smooth'})}>{dir===1?<FiChevronRight/>:<FiChevronLeft/>}</Button>)}
    </h1>
    <div className="shelf scrollbar-hide" ref={ref}>{songs.map((song,index)=>
      <button key={song.id} title={song.name} onClick={()=>play(song,songs)}>
        <div><img src={pickImageUrl(song.image)} alt="" loading="lazy"/><FiPlay/></div>
        <div className="caption"><em>{String(index+1).padStart(2,'0')}</em><span><b>{song.name.replace(/\s+\(from\s+.+\)$/i,'')}</b><small>{song.primaryArtists}</small></span></div>
      </button>)}</div>
  </section>;
}

export default function Home(){
  useDocumentTitle('Home');
  const recent = uniqueRecordings(usePlayerStore(s=>s.recentlyPlayed));
  const [mood,choose] = useState('All');
  const {data=[],isFetching,refetch}=useRadio(moods[mood],24);
  const reduced = useReducedMotion();
  const showRecent = mood==='All' && recent.length>0;
  const shortHistory = showRecent && recent.length < 5;
  const catalogue = shortHistory
    ? [...recent,...data.filter(song=>!recent.some(item=>item.id===song.id))]
    : data;
  const shelf = showRecent && !shortHistory ? recent : catalogue.slice(0,12);
  const picks = showRecent && !shortHistory ? data : catalogue.slice(12);
  return <div className="music-page home-page">
    <Tabs value={mood} onValueChange={choose}>
      <div className="genres scrollbar-hide">
        <TabsList aria-label="Music categories">
          {Object.keys(moods).map(m=><TabsTrigger key={m} value={m}>{m}</TabsTrigger>)}
        </TabsList>
      </div>
      <TabsContent value={mood}>
      <motion.div key={mood} initial={reduced?false:{opacity:0,y:4}} animate={{opacity:1,y:0}} transition={{duration:.18}}>
    {shelf.length ?
      <Shelf recent={showRecent && !shortHistory} title={showRecent && !shortHistory ? 'Recently played' : mood==='All'?'On rotation':mood+' picks'} songs={shelf}/> :
      isFetching ? <section className="rotation"><h1>{mood==='All'?'On rotation':mood+' picks'}</h1><div className="shelf scrollbar-hide" aria-label="Loading music">{[1,2,3,4,5,6].map(i=><div className="aspect-square rounded-md bg-surface-raised animate-pulse" key={i}/>)}</div></section> :
      <button onClick={()=>refetch()}>Music unavailable. Retry</button>}
      </motion.div>
      </TabsContent>
    </Tabs>
    <Mixes/>
    {picks.length>0 && <section><h2>{mood==='All'?'Made for you':'Quick picks'}<Link className="ml-auto" to="/discover">Discover</Link></h2><TrackRows songs={picks.slice(0,8)}/></section>}
  </div>;
}
