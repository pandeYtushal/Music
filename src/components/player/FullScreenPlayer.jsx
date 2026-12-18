import { useState, useEffect, useRef } from 'react';
import QueueSheet from './QueueSheet';
import { pickImageUrl } from '../../utils/media';
import { Share2, AudioLines, GripVertical, ListPlus, ListMusic, ChevronUp } from 'lucide-react';

function useMedia(query) {
  const [matches,setMatches] = useState(()=>window.matchMedia(query).matches);
  useEffect(()=>{
    const media = window.matchMedia(query);
    const update = ()=>setMatches(media.matches);
    media.addEventListener('change',update);
    return ()=>media.removeEventListener('change',update);
  },[query]);
  return matches;
}
import {
  FiPlay, FiPause, FiSkipBack, FiSkipForward,
  FiVolume2, FiVolumeX, FiHeart, FiRepeat, FiShuffle,
  FiChevronDown, FiX,
} from 'react-icons/fi';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { motion } from 'motion/react';
import { SeekBar } from './SeekBar';
import { formatDuration as fmt, formatTotalDuration } from '../../utils/format';
import { cleanText } from '../../utils/text';

function QueueRow({song, current, onPlay, onRemove, playing}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({id:song.id});
  const name = cleanText(song.name);
  return <li ref={setNodeRef} aria-current={current?'true':undefined}
    style={{transform:CSS.Transform.toString(transform),transition,zIndex:isDragging?2:0}}>
    <button className="queue-grip" {...attributes} {...listeners} aria-label={'Move '+name}><GripVertical size={16}/></button>
    <button className="queue-track" onClick={onPlay} title={name}>
      <span className="queue-cover">
        <img src={pickImageUrl(song.image)} loading="lazy" alt=""/>
        {current && <span>{playing?<AudioLines size={18}/>:<FiPause/>}</span>}
      </span>
      <span className="queue-label"><strong>{name}</strong><small>{cleanText(song.primaryArtists)}</small></span>
    </button>
    <time>{song.duration ? fmt(song.duration) : '—'}</time>
    <button className="queue-remove" aria-label={'Remove '+name} onClick={onRemove}><FiX size={17}/></button>
  </li>;
}

function Queue({playlist, currentIndex, playing, onPlay, onRemove, onClear, onReorder}) {
  const sensors = useSensors(
    useSensor(PointerSensor, {activationConstraint:{distance:5}}),
    useSensor(KeyboardSensor, {coordinateGetter:sortableKeyboardCoordinates}),
  );
  const list = useRef(null);
  const ids = playlist.map(song=>song.id);
  const currentId = ids[currentIndex];
  useEffect(()=>{
    list.current?.querySelector('[aria-current]')?.scrollIntoView({block:'nearest'});
  },[currentId]);
  function reorder({active,over}) {
    if(over && active.id!==over.id) onReorder(ids.indexOf(active.id),ids.indexOf(over.id));
  }
  return <section className="play-queue" aria-label="Playback queue">
    <header>
      <div>
        <h2>Queue</h2>
        <p>{playlist.length} {playlist.length===1?'track':'tracks'} · {formatTotalDuration(playlist) || 'Duration unknown'}</p>
      </div>
      {playlist.length>1 && <button onClick={onClear} title="Keep only the current track">Clear queue</button>}
    </header>
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={reorder}>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <ol ref={list}>
          {playlist.map((song,i)=><QueueRow key={song.id} song={song} current={i===currentIndex} playing={playing}
            onPlay={()=>onPlay(song,i)} onRemove={()=>onRemove(song.id,i)}/>)}
        </ol>
      </SortableContext>
    </DndContext>
  </section>;
}

const FullScreenPlayer = ({
  title, artist, imageUrl, currentVideo,
  isFav, isPlaying, played, duration, volume, isMuted,
  shuffle, repeatMode, currentIndex,
  playlist, onTogglePlay, onToggleFav, onNext, onPrev,
  onToggleShuffle, onCycleRepeat, onToggleMute,
  onCollapse, onAddToPlaylist,
  onSetCurrentVideo, onRemoveFromQueue, onClearQueue, onReorderQueue,
  onSeek, onVolume, onShare, initialQueue,
}) => {
  const [queueOpen,setQueueOpen] = useState(initialQueue);
  const mobile = useMedia('(max-width:767px)');
  const wide = useMedia('(min-width:1024px) and (min-height:600px)');
  const level = isMuted ? 0 : Math.round(volume*100);
  const next = shuffle ? null : repeatMode==='one' ? currentVideo :
    playlist[currentIndex+1] ?? (repeatMode==='all' ? playlist[0] : null);
  const queue = <Queue playlist={playlist} currentIndex={currentIndex} playing={isPlaying}
    onClear={onClearQueue} onRemove={onRemoveFromQueue} onReorder={onReorderQueue}
    onPlay={(song,i)=>i===currentIndex ? onTogglePlay() : onSetCurrentVideo(song,playlist)}/>;
  return <motion.section className="deck" aria-label="Now playing" initial={{opacity:0}} animate={{opacity:1}}>
    <img className="deck-blur" src={imageUrl} alt=""/>
    <header>
      <button aria-label="Minimize player" onClick={onCollapse}><FiChevronDown size={25}/></button>
      <span>Now playing</span>
      <button aria-label="Share track" onClick={onShare}><Share2 size={19}/></button>
    </header>
    <div className="deck-content">
      <div className="deck-hub">
        <motion.img className="deck-art" layoutId={mobile ? 'mini-'+currentVideo.id : 'player-artwork-'+currentVideo.id}
          src={imageUrl} alt={title} draggable={false}
          onPanEnd={(_, {offset:{x,y}})=>{
            if(y>56 && y>Math.abs(x)) onCollapse();
            else if(Math.abs(x)>55 && Math.abs(x)>Math.abs(y)) (x<0 ? onNext : onPrev)();
          }}/>
        <div className="deck-controls">
          <div className="deck-info">
            <div className="min-w-0"><h2 title={title}>{title}</h2><p>{artist}</p></div>
            <button aria-label="Add to playlist" title="Add to playlist" onClick={()=>onAddToPlaylist(currentVideo)}><ListPlus size={22}/></button>
            <button aria-label="Favorite" aria-pressed={isFav} onClick={onToggleFav}><FiHeart size={21} fill={isFav?'currentColor':'none'}/></button>
          </div>
          <SeekBar played={played} onSeek={onSeek}/>
          <div className="deck-times"><span>{fmt(played*duration)}</span><span>{fmt(duration)}</span></div>
          <div className="transport">
            <button aria-label="Shuffle" aria-pressed={shuffle} onClick={onToggleShuffle}><FiShuffle size={19}/></button>
            <button aria-label="Previous track" onClick={onPrev}><FiSkipBack size={27} fill="currentColor"/></button>
            <button className="primary-play" aria-label={isPlaying?'Pause':'Play'} onClick={onTogglePlay}>
              {isPlaying?<FiPause size={28} fill="currentColor"/>:<FiPlay size={28} fill="currentColor"/>}
            </button>
            <button aria-label="Next track" onClick={onNext}><FiSkipForward size={27} fill="currentColor"/></button>
            <button aria-label={'Repeat: '+repeatMode} aria-pressed={repeatMode!=='off'} onClick={onCycleRepeat}><FiRepeat size={19}/>{repeatMode==='one' && '1'}</button>
          </div>
          <div className="deck-volume">
            <button aria-label={isMuted?'Unmute':'Mute'} onClick={onToggleMute}>
              {isMuted||!volume?<FiVolumeX size={18}/>:<FiVolume2 size={18}/>}
            </button>
            <input type="range" aria-label="Volume" min="0" max="100" value={level}
              style={{'--level':level+'%'}} onChange={e=>onVolume(Number(e.target.value)/100)}/>
            <span>{level}%</span>
          </div>
          {!wide && <button className="queue-preview" aria-label="Open queue" aria-haspopup="dialog" onClick={()=>setQueueOpen(true)}>
            {next ? <img src={pickImageUrl(next.image)} alt=""/> : <ListMusic size={22}/>}
            <span>
              <small>{next ? repeatMode==='one' ? 'On repeat' : 'Up next' : shuffle ? 'Shuffle on' : 'Play queue'}</small>
              <b>{next ? cleanText(next.name) : playlist.length+(playlist.length===1?' track':' tracks')}</b>
            </span>
            Queue <ChevronUp size={16}/>
          </button>}
        </div>
      </div>
      {wide && <aside>{queue}</aside>}
    </div>
    {!wide && queueOpen && <QueueSheet playlist={playlist} currentIndex={currentIndex} currentVideo={currentVideo}
      isPlaying={isPlaying} onTogglePlay={onTogglePlay} onPlay={onSetCurrentVideo} onRemove={onRemoveFromQueue}
      onClear={onClearQueue} onReorder={onReorderQueue} close={()=>setQueueOpen(false)}/>}
  </motion.section>;
};

export default FullScreenPlayer;
