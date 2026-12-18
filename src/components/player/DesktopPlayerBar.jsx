import { motion } from 'motion/react';
import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, Shuffle, Repeat, Repeat1, Maximize2, Heart, ListMusic } from 'lucide-react';
import WaveSeek from './WaveSeek';
import './wavebar.css';

export default function DesktopPlayerBar({
  title, artist, imageUrl, trackId, audioUrl, isPlaying, isExpanded, played, duration,
  onTogglePlay, onExpand, onNext, onPrev, volume, isMuted, onToggleMute, onSeek, onVolume,
  shuffle, repeatMode, onToggleShuffle, onCycleRepeat, isFav, onToggleFav, onQueue, queueCount
}) {
  const level = isMuted ? 0 : Math.round(volume*100);
  return <section className="wavebar" aria-label="Playback" inert={isExpanded}>
    <img className="wave-wash" src={imageUrl} alt=""/>
    <div className="wave-console">
      <div className="wave-meta">
        <button className="wave-song" onClick={onExpand} title={title+' — '+artist}>
          <motion.img layoutId={'player-artwork-'+trackId} src={imageUrl} alt=""
            onError={e=>{if(!e.currentTarget.src.endsWith('/icon-192.png')) e.currentTarget.src='/icon-192.png'}}/>
          <span><b>{title}</b><small>{artist}</small></span>
        </button>
      <button title={isFav?"Remove from favorites":"Add to favorites"} aria-label="Favorite" aria-pressed={isFav} onClick={onToggleFav}><Heart size={18} fill={isFav?'currentColor':'none'}/></button>
      </div>
      <div className="wave-transport">
        <button title="Shuffle (S)" aria-label="Shuffle" aria-pressed={shuffle} onClick={onToggleShuffle}><Shuffle size={17}/></button>
        <button aria-label="Previous track" onClick={onPrev}><SkipBack size={19} fill="currentColor"/></button>
        <button className="wave-play" aria-label={isPlaying?'Pause':'Play'} onClick={onTogglePlay}>
          {isPlaying?<Pause size={20} fill="currentColor"/>:<Play size={20} fill="currentColor"/>}
        </button>
        <button aria-label="Next track" onClick={onNext}><SkipForward size={19} fill="currentColor"/></button>
        <button title="Repeat (R)" aria-label={'Repeat: '+repeatMode} aria-pressed={repeatMode!=='off'} onClick={onCycleRepeat}>
          {repeatMode==='one'?<Repeat1 size={17}/>:<Repeat size={17}/>}
        </button>
      </div>
      <WaveSeek trackId={trackId} url={audioUrl} played={played} duration={duration} onSeek={onSeek}/>
      <div className="wave-actions">
        <button aria-label="Open queue" className="wave-queue" title={'Queue · '+queueCount+' tracks'} onClick={onQueue}><ListMusic size={19}/><small>{queueCount}</small></button>
        <button aria-label={isMuted?'Unmute':'Mute'} onClick={onToggleMute}>{level?<Volume2 size={19}/>:<VolumeX size={19}/>}</button>
        <div className="wave-volume" style={{'--level':level+'%'}}>
          <input type="range" aria-label="Volume" aria-valuetext={level+'%'} min="0" max="100"
            value={level} onChange={e=>onVolume(Number(e.target.value)/100)}/>
          <span aria-hidden="true">{level}%</span>
        </div>
        <button title="Expand player (F)" aria-label="Expand player" onClick={onExpand}><Maximize2 size={17}/></button>
      </div>
    </div>
  </section>;
}
