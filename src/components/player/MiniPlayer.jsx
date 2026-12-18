import { Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import { motion } from 'motion/react';
import { useRef } from 'react';
import { SeekBar } from './SeekBar';
import './deck.css';

export default function MiniPlayer({title, artist, imageUrl, trackId, isPlaying, played,
  isExpanded, onTogglePlay, onExpand, onNext, onPrev, onSeek}) {
  const swiped = useRef(false);
  if (isExpanded) return null;
  return <section className="mini-deck" aria-label="Now playing">
    <motion.button className="mini-song" aria-label={'Expand player: '+title}
      onPointerDown={()=>{swiped.current=false}}
      onClick={event=>{if(!event.detail || !swiped.current) onExpand()}}
      onPanStart={()=>{swiped.current=true}}
      onPanEnd={(_, {offset:{x,y}})=>{
        if(Math.abs(x)>Math.abs(y) && Math.abs(x)>48) (x<0 ? onNext : onPrev)();
        else if(y < -42 && -y>Math.abs(x)) onExpand();
      }}>
      <motion.img layoutId={'mini-'+trackId} src={imageUrl} alt=""/>
      <span><b>{title}</b><small>{artist}</small></span>
    </motion.button>
    <button aria-label="Previous track" onClick={onPrev}><SkipBack size={20}/></button>
    <button aria-label={isPlaying?'Pause':'Play'} onClick={onTogglePlay}>
      {isPlaying?<Pause fill="currentColor"/>:<Play fill="currentColor"/>}
    </button>
    <button aria-label="Next track" onClick={onNext}><SkipForward size={20}/></button>
    <SeekBar played={played} onSeek={onSeek}/>
  </section>;
}
