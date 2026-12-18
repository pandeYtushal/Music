import {useListening} from '../store/listening';
import {languages} from '../utils/languages';
import {sanitizeLibrary} from '../utils/library';
import {useToast} from '../store/useToastStore';
import { useAuthStore } from '../store/useAuthStore';
import { usePlayerStore } from '../store/usePlayerStore';
import CatalogPage from '../components/CatalogPage';
import { Input } from '../components/ui/input';

import { ShortcutList } from '../components/ShortcutGuide';

function Switch({label,active,toggle}) {
  return <button role="switch" aria-label={label} aria-checked={active} onClick={toggle}><span/></button>;
}

export default function Settings() {
  const { user, setDisplayName } = useAuthStore();
  const {autoplay,toggleAutoplay,quality,setQuality,eq,setEq,fade,setFade} = usePlayerStore();
  const {languages:chosen,selectLanguages,reset}=useListening();
  const toast=useToast();

  function backup(){
    const {favorites,playlists,recentlyPlayed}=usePlayerStore.getState();
    const file=new Blob([JSON.stringify({format:'meld-library-1',favorites,playlists,recentlyPlayed})],{type:'application/json'});
    const link=document.createElement('a');
    link.href=URL.createObjectURL(file);
    link.download='meld-library.json';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  }
  async function restore(event){
    const file=event.target.files[0];
    event.target.value='';
    if(!file) return;
    try {
      if(file.size>10000000) throw new Error();
      const raw=JSON.parse(await file.text());
      if(raw.format!=='meld-library-1') throw new Error();
      const {favorites,playlists,recentlyPlayed}=sanitizeLibrary(raw);
      if(![favorites,playlists,recentlyPlayed].every((list,i)=>{
        const original=[raw.favorites,raw.playlists,raw.recentlyPlayed][i];
        return Array.isArray(original) && list.length===original.length;
      }) || playlists.some((p,i)=>p.songs.length!==raw.playlists[i].songs.length)) throw new Error();
      if(window.confirm('Replace this library with '+favorites.length+' favorites, '+playlists.length+' playlists and '+recentlyPlayed.length+' recent tracks?')){
        usePlayerStore.setState({favorites,playlists,recentlyPlayed});
      }
    } catch {toast('Invalid or oversized Meld backup. No changes made.', 'error');}
  }

  return <CatalogPage title="Settings">
    <div className="preferences">
      <section>
        <h2>Profile</h2>
        <label>Display name
          <Input defaultValue={user?.displayName} maxLength={40}
            onBlur={e => {
              e.target.value = e.target.value.trim() || 'Listener';
              setDisplayName(e.target.value);
            }}
            onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }}/>
        </label>
        <small>Saved on this device.</small>
      </section>
      <section>
        <h2>Playback</h2>
        <label>Streaming quality
          <select value={quality} onChange={e => setQuality(e.target.value)}>
            {[48,96,160,320].map(n => <option key={n} value={n+'kbps'}>{n} kbps</option>)}
          </select>
        </label>
        {typeof AudioContext!=='undefined' && <label>Equalizer
          <select value={eq} onChange={e=>setEq(e.target.value)}>
            <option value="flat">Flat</option><option value="bass">Bass boost</option>
            <option value="voice">Vocals</option><option value="bright">Bright</option>
          </select>
        </label>}
        <label>Crossfade
          <select value={fade} onChange={e=>setFade(Number(e.target.value))}>
            {[0,2,4,6,8].map(n=><option key={n} value={n}>{n?n+' seconds':'Off'}</option>)}
          </select>
        </label>
        <small>Effects require compatible direct streams. Crossfade uses the next queued track with shuffle off.</small>
        <div>Autoplay<Switch label="Autoplay" active={autoplay} toggle={toggleAutoplay}/></div>
        <small>Autoplay adds recommendations when your queue ends.</small>
      </section>
      <section>
        <h2>Music preferences</h2>
        <small>Choose up to three languages, or leave empty to learn from listening.</small>
        <label>Languages
          <select value="" disabled={chosen.length>=3} onChange={e=>selectLanguages([...chosen,e.target.value])}>
            <option value="" disabled>Add language</option>
            {languages.filter(x=>!chosen.includes(x)).map(x=><option key={x}>{x}</option>)}
          </select>
        </label>
        {chosen.map(x=><div key={x}>{x}<button className="py-3" onClick={()=>selectLanguages(chosen.filter(y=>y!==x))}>Remove</button></div>)}
        <button className="text-sm py-4" onClick={()=>{if(window.confirm('Clear listening stats and hidden tracks? Your library stays saved.')) reset();}}>Reset stats and hidden tracks</button>
      </section>
      <section>
        <h2>Library backup</h2>
        <small>Favorites, playlists and recent tracks. Listening stats stay on this device.</small>
        <div><button onClick={backup}>Export library</button></div>
        <label>Restore library<input type="file" accept=".json" onChange={restore}/></label>
      </section>
      <section className="shortcuts">
        <h2>Keyboard shortcuts</h2>
        <ShortcutList/>
      </section>
    </div>
  </CatalogPage>;
}
