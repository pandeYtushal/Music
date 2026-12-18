import {useToastStore} from './useToastStore.js';
import {create} from 'zustand';
import {createJSONStorage,persist} from 'zustand/middleware';

export const useListening = create(persist(set=>({
  sessions:[], hidden:[], languages:[],
  selectLanguages:languages=>set({languages}),
  toggleHidden:id=>set(s=>({hidden:s.hidden.includes(id)
    ? s.hidden.filter(x=>x!==id) : [id,...s.hidden].slice(0,500)})),
  save:entry=>set(s=>({sessions:[entry,...s.sessions.filter(x=>x.key!==entry.key)].slice(0,500)})),
  reset:()=>{ tracker.clear(); set({sessions:[],hidden:[]}); },
}),{name:'meld-listening-v1',storage:createJSONStorage(()=>({
  getItem:key=>window.localStorage.getItem(key),
  removeItem:key=>window.localStorage.removeItem(key),
  setItem(key,value){
    try {window.localStorage.setItem(key,value);}
    catch {useToastStore.getState().addToast('Listening data could not be saved.', 'error');}
  }
}))}));

// Count forward media progress only. Pauses, seeks and failed loads are not skips.
export function createTracker(save) {
  let entry, last, saved;
  function flush(outcome='playing') {
    if (!entry || entry.seconds<1) return;
    saved=entry.seconds;
    save({...entry,seconds:Math.round(saved),outcome});
  }
  function clear(){ entry=null; last=null; saved=0; }
  clear();
  return {
    clear, flush,
    seek(){last=null;},
    progress(song,position){
      if (!song || !Number.isFinite(position)) return;
      if (entry?.id!==song.id) {
        flush();
        clear();
        const {id,name,primaryArtists,language}=song;
        entry={id,name,primaryArtists,language,key:Date.now()+'-'+id,seconds:0};
      }
      if (last!==null && position>last && position-last<3) entry.seconds+=position-last;
      last=position;
      if ((!saved && entry.seconds>=1) || entry.seconds-saved>=15) flush();
    },
    finish(reason){
      flush(reason==='next' && entry?.seconds<20 ? 'skip' : reason);
      clear();
    }
  };
}

export const tracker=createTracker(entry=>useListening.getState().save(entry));
