import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiPlus, FiHeart, FiClock, FiBarChart2, FiArrowUpRight, FiPlay, FiDisc } from 'react-icons/fi';
import CatalogPage from '../components/CatalogPage';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { usePlayerStore } from '../store/usePlayerStore';
import { pickImageUrl } from '../utils/media';

const count = songs => songs.length + (songs.length === 1 ? ' track' : ' tracks');

export default function Playlists() {
  const navigate = useNavigate();
  const { playlists, favorites, recentlyPlayed, createPlaylist, setCurrentVideo } = usePlayerStore();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');

  function create(event) {
    event.preventDefault();
    if (name.trim()) navigate('/playlists/' + createPlaylist(name.trim()));
  }

  return <CatalogPage title="Library" action={
    <Button onClick={() => setCreating(true)} aria-expanded={creating}><FiPlus/>New playlist</Button>
  }>
    <div className="collections">
      <Link to="/favorites"><FiHeart/><span>Favorites<small>{count(favorites)}</small></span><FiArrowUpRight/></Link>
      <Link to="/recently-played"><FiClock/><span>Recently played<small>{count(recentlyPlayed)}</small></span><FiArrowUpRight/></Link>
      <Link to="/stats"><FiBarChart2/><span>Listening stats<small>Artists & listening time</small></span><FiArrowUpRight/></Link>
    </div>
    <h2>Your playlists <i>{String(playlists.length).padStart(2, '0')}</i></h2>
    {creating && <form className="inline-edit" onSubmit={create}>
      <Input autoFocus aria-label="Playlist name" placeholder="Playlist name" maxLength={60} value={name}
        onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') setCreating(false); }}/>
      <Button disabled={!name.trim()}>Create</Button>
      <button type="button" onClick={() => setCreating(false)}>Cancel</button>
    </form>}
    {!creating && !playlists.length && <button className="empty-record" onClick={() => setCreating(true)}>
      <FiDisc size={44}/><span>Create your first playlist<small>Give it a name, then add songs from Search.</small></span><FiPlus/>
    </button>}
    {playlists.map(p => <div className="record" key={p.id}>
      <Link to={'/playlists/' + p.id}>
        {p.songs.length ? <img alt="" src={pickImageUrl(p.songs[0].image)}/> : <FiDisc size={48}/>}
        <span><b>{p.name}</b><small>{count(p.songs)}</small></span>
      </Link>
      {p.songs.length > 0 && <button aria-label={'Play ' + p.name} onClick={() => setCurrentVideo(p.songs[0], p.songs)}><FiPlay/></button>}
    </div>)}
  </CatalogPage>;
}
