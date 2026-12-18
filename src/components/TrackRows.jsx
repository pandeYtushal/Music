import {useListening} from '../store/listening';
import {MinusCircle} from 'lucide-react';
import {useState} from 'react';
import {Ellipsis} from 'lucide-react';
import Sheet from './Sheet';
import {FiHeart,FiPlus,FiPlay,FiPause,FiList,FiTrash2,FiSkipForward} from 'react-icons/fi';
import {usePlayerStore} from '../store/usePlayerStore';
import {pickImageUrl} from '../utils/media';
import {formatDuration} from '../utils/format';

export default function TrackRows({songs,onRemove}) {
  const {currentVideo,isPlaying,setIsPlaying,setCurrentVideo,addToQueue,playNextInQueue,openAddToPlaylistModal,favorites,toggleFavorite} = usePlayerStore();
  const {hidden,toggleHidden}=useListening();
  const [selected,select] = useState(null);
  const action = fn => () => {select(null);fn(selected)};
  const saved = selected && favorites.some(f=>f.id===selected.id);
  return <><div className="track-rows">{songs.map(song=>{
    const active = song.id===currentVideo?.id;
    return <div key={song.id} className={active?'playing':''}>
      <button onClick={()=>active?setIsPlaying(!isPlaying):setCurrentVideo(song,songs)}>
        <img src={pickImageUrl(song.image)} alt="" loading="lazy"/>
        {active && isPlaying?<FiPause/>:<FiPlay/>}
        <span><b>{song.name}</b><small>{song.primaryArtists}</small></span>
      </button>
      <button className="track-options" aria-label={'Options for '+song.name} onClick={()=>select(song)}><Ellipsis size={20}/></button>
      <time>{song.duration ? formatDuration(song.duration) : '—'}</time>
    </div>;
  })}</div>
    {selected && <Sheet title={selected.name} close={()=>select(null)}>
      <div className="song-actions">
        {selected.reason && <p className="text-sm text-secondary px-3 py-2">{selected.reason}</p>}
        <button onClick={action(toggleFavorite)}><FiHeart fill={saved?'currentColor':'none'}/>{saved?'Remove from favorites':'Add to favorites'}</button>
        <button onClick={action(playNextInQueue)}><FiSkipForward/>Play next</button>
        <button onClick={action(addToQueue)}><FiPlus/>Add to queue</button>
        <button onClick={action(openAddToPlaylistModal)}><FiList/>Add to playlist</button>
        <button onClick={action(song=>toggleHidden(song.id))}><MinusCircle/>{hidden.includes(selected.id)?'Allow in recommendations':'Don’t recommend this track'}</button>
        {onRemove && <button onClick={action(song=>onRemove(song.id))}><FiTrash2/>Remove from playlist</button>}
      </div>
    </Sheet>}
  </>;
}
