import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { usePlayerStore } from '../store/usePlayerStore';
import { FiPlay, FiEdit2, FiTrash2, FiPlus, FiArrowLeft } from 'react-icons/fi';
import { formatTotalDuration } from '../utils/format';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import CatalogPage from '../components/CatalogPage';
import TrackRows from '../components/TrackRows';

export default function PlaylistDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const playlists = usePlayerStore((state) => state.playlists);
  const renamePlaylist = usePlayerStore((state) => state.renamePlaylist);
  const deletePlaylist = usePlayerStore((state) => state.deletePlaylist);
  const removeFromPlaylist = usePlayerStore((state) => state.removeFromPlaylist);
  const setCurrentVideo = usePlayerStore((state) => state.setCurrentVideo);

  const playlist = playlists.find((p) => p.id === id);
  const [isEditing, setIsEditing] = useState(false);
  const [newName, setNewName] = useState(playlist?.name || '');

  if (!playlist) return <CatalogPage title="Playlist not found"><Link to="/playlists">Back to library</Link></CatalogPage>;

  const { songs, name } = playlist;
  function remove() {
    if (window.confirm('Delete “' + name + '”?')) {
      deletePlaylist(id);
      navigate('/playlists');
    }
  }

  return <CatalogPage title={name} action={<Link to="/playlists" className="flex items-center gap-2"><FiArrowLeft/>Library</Link>}>
    {isEditing ? <form className="inline-edit" onSubmit={e => {
      e.preventDefault();
      if (newName.trim()) {
        renamePlaylist(id, newName.trim());
        setIsEditing(false);
      }
    }}>
      <Input aria-label="Playlist name" autoFocus value={newName} onChange={e=>setNewName(e.target.value)} maxLength={60}/>
      <Button disabled={!newName.trim()}>Save</Button>
      <button type="button" onClick={()=>setIsEditing(false)}>Cancel</button>
    </form> : <div className="inline-edit">
      {songs.length>0 && <Button onClick={()=>setCurrentVideo(songs[0], songs)}><FiPlay/>Play all</Button>}
      <Button asChild variant="outline" className="hover:text-black"><Link to="/search"><FiPlus/>Add tracks</Link></Button>
      <button title="Rename playlist" onClick={()=>{setNewName(name);setIsEditing(true);}}><FiEdit2/></button>
      <button title="Delete playlist" onClick={remove}><FiTrash2/></button>
    </div>}
    {songs.length ? <>
      <h2>Tracks <i>{songs.length} · {formatTotalDuration(songs)}</i></h2>
      <TrackRows songs={songs} onRemove={songId=>removeFromPlaylist(id,songId)}/>
    </> : <p>Search for a song and choose “Add to playlist” beside it.</p>}
  </CatalogPage>;
}
