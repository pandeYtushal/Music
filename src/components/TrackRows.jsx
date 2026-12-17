import {FiHeart,FiPlus,FiPlay,FiPause,FiList,FiTrash2,FiSkipForward} from 'react-icons/fi';
import {usePlayerStore} from '../store/usePlayerStore';
import {pickImageUrl} from '../utils/media';
import {formatDuration} from '../utils/format';

export default function TrackRows({songs,onRemove}) {
  const {currentVideo,isPlaying,setIsPlaying,setCurrentVideo,addToQueue,playNextInQueue,openAddToPlaylistModal,favorites,toggleFavorite} = usePlayerStore();
  return <div className="track-rows">{songs.map(song=>{
    const active = song.id===currentVideo?.id;
    const liked = favorites.some(f=>f.id===song.id);
    return <div key={song.id} className={active?'playing':''}>
      <button onClick={()=>active?setIsPlaying(!isPlaying):setCurrentVideo(song,songs)}>
        <img src={pickImageUrl(song.image)} alt="" loading="lazy"/>
        {active && isPlaying?<FiPause/>:<FiPlay/>}
        <span><b>{song.name}</b><small>{song.primaryArtists}</small></span>
      </button>
      {onRemove && <button title="Play next" onClick={()=>playNextInQueue(song)}><FiSkipForward/></button>}
      <button title="Add to playlist" onClick={()=>openAddToPlaylistModal(song)}><FiList/></button>
      <button title="Add to queue" onClick={()=>addToQueue(song)}><FiPlus/></button>
      <button title="Favorite" aria-pressed={liked} onClick={()=>toggleFavorite(song)}><FiHeart fill={liked?'currentColor':'none'}/></button>
      {onRemove && <button title="Remove from playlist" onClick={()=>onRemove(song.id)}><FiTrash2/></button>}
      <time>{formatDuration(song.duration)}</time>
    </div>;
  })}</div>;
}
