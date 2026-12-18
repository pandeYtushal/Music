import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, Keyboard, Play, Shuffle, Repeat, ListX } from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';
import { searchSongs } from '../api/saavn';
import { pickImageUrl } from '../utils/media';
import Sheet from './Sheet';

const pages = [
  ['Home','home'],['Discover','discover'],['Search','search'],['Library','playlists'],
  ['Favorites','favorites'],['Recently played','recently-played'],['Listening stats','stats'],['Settings','settings'],
];

export default function CommandPalette({onClose,onShortcuts}) {
  const navigate = useNavigate();
  const field = useRef(null);
  const [text,setText] = useState('');
  const [term,setTerm] = useState('');
  const query = text.trim().toLowerCase();
  const player = usePlayerStore();
  useEffect(()=>{field.current.focus()},[]);
  useEffect(()=>{
    const timer = setTimeout(()=>setTerm(query),300);
    return ()=>clearTimeout(timer);
  },[query]);
  const {data=[],isFetching} = useQuery({
    queryKey:['palette',term],queryFn:({signal})=>searchSongs(term,{limit:5,signal}),enabled:!!term && term===query
  });
  const options = [
    ['Keyboard shortcuts',onShortcuts,Keyboard,'?'],
    ...pages.map(([name,path])=>[name,()=>navigate('/'+path),ArrowUpRight]),
  ];
  if (player.currentVideo) options.push(
    [player.isPlaying?'Pause':'Play',()=>player.setIsPlaying(!player.isPlaying),Play,'Space'],
    ['Shuffle',player.toggleShuffle,Shuffle,'S'],['Cycle repeat',player.cycleRepeatMode,Repeat,'R'],
    ['Clear queue',player.clearQueue,ListX]
  );
  const matches = options.filter(([name])=>name.toLowerCase().includes(query));
  function move(event) {
    const controls = [...event.currentTarget.querySelectorAll('input,button')];
    const index = controls.indexOf(event.target);
    if (event.key==='Enter' && index===0) {
      event.preventDefault();
      controls[1]?.click();
    } else if (event.key==='ArrowDown' || event.key==='ArrowUp') {
      event.preventDefault();
      controls[(index+(event.key==='ArrowDown'?1:-1)+controls.length)%controls.length].focus();
    }
  }
  return <Sheet title="Command palette" close={onClose}>
    <div className="commands" onKeyDown={move}>
      <input className="key-search" ref={field} aria-label="Find a song, page or command"
        placeholder="Find a song, page or command" value={text} onChange={e=>setText(e.target.value)}/>
      {matches.map(([name,run,Icon,key])=><button key={name} onClick={()=>{onClose();run()}}>
        <Icon size={17}/>{name}{key && <kbd>{key}</kbd>}
      </button>)}
      {query && (term!==query || isFetching ? <p>Searching…</p> : data.length ?
        data.map(song=><button key={song.id} onClick={()=>{player.setCurrentVideo(song,[song]);navigate('/home');onClose()}}>
          <img src={pickImageUrl(song.image)} alt=""/><span>{song.name}<small>{song.primaryArtists}</small></span>
        </button>) : !matches.length && <p>No matches found.</p>)}
    </div>
  </Sheet>;
}
