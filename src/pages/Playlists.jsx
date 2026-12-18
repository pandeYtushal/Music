import TrackRows from '../components/TrackRows';
import {Tabs,TabsList,TabsTrigger} from '../components/ui/tabs';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiPlus, FiBarChart2, FiArrowUpRight, FiPlay, FiDisc } from 'react-icons/fi';
import CatalogPage from '../components/CatalogPage';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { usePlayerStore } from '../store/usePlayerStore';
import { pickImageUrl } from '../utils/media';

const count = songs => songs.length + (songs.length === 1 ? ' track' : ' tracks');

export default function Playlists() {
  const navigate = useNavigate();
  const { playlists, favorites, recentlyPlayed, createPlaylist, setCurrentVideo } = usePlayerStore();
  const [filter,setFilter] = useState('Playlists');
  const tracks = filter==='Favorites' ? favorites : recentlyPlayed;
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');

  function create(event) {
    event.preventDefault();
    if (!name.trim()) return;
    const id = createPlaylist(name.trim());
    if (id) navigate('/playlists/' + id);
  }

  return <CatalogPage title="Library" action={
    <Button onClick={() => {setFilter("Playlists");setCreating(true)}} aria-expanded={creating}><FiPlus/>New playlist</Button>
  }>
    <Tabs value={filter} onValueChange={setFilter} className="genres library-tabs">
      <TabsList aria-label="Library views">{['Playlists','Favorites','History'].map(label=>
        <TabsTrigger key={label} value={label}>{label}</TabsTrigger>)}</TabsList>
    </Tabs>
    {filter!=='Playlists' ? <>
      <h2>{filter} <Link to={filter==='Favorites'?'/favorites':'/recently-played'}>View all ↗</Link></h2>
      {tracks.length ? <TrackRows songs={tracks}/> : <p>{filter==='Favorites'?'Favorite a track from its options menu.':'Play a song to start your history.'}</p>}
    </> : <>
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
    </>}
    <Link className="stats-link" to="/stats"><FiBarChart2/>Listening stats<FiArrowUpRight/></Link>
  </CatalogPage>;
}
