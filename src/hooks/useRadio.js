import {useQuery} from '@tanstack/react-query';
import {useListening} from '../store/listening';
import {usePlayerStore} from '../store/usePlayerStore';
import {searchSongs} from '../api/saavn';
import {rankTracks,taste} from '../utils/radio';

export function useRadio(theme,limit) {
  const {sessions,languages,hidden}=useListening();
  const favorites=usePlayerStore(s=>s.favorites);
  const profile={sessions,languages,hidden,favorites};
  const {choices,top}=taste(profile);
  const queries=choices.slice(0,3).map(language=>language+' '+(theme||'hits'));
  if(!theme && top) queries.unshift(top+' songs');
  queries.push(choices[0]+' '+(theme||'indie')+' new releases');
  return useQuery({
    queryKey:['radio',queries],
    queryFn:async({signal})=>{
      const groups=await Promise.all(queries.map(q=>searchSongs(q,{signal,limit:16}).catch(()=>[])));
      if(!groups.some(group=>group.length)) throw new Error('No music available');
      return groups;
    },
    select:groups=>rankTracks(groups,profile,limit),
    retry:false, staleTime:300000
  });
}
