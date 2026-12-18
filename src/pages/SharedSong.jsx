import {useParams,useSearchParams,useNavigate} from 'react-router-dom';
import {useQuery} from '@tanstack/react-query';
import {usePlayerStore} from '../store/usePlayerStore';
import {getSongById} from '../api/saavn';
import {isYouTubeId} from '../utils/media';
import {Button} from '../components/ui/button';
import CatalogPage from '../components/CatalogPage';

export default function SharedSong(){
  const [params] = useSearchParams();
  const id = useParams().id || params.get('id');
  const navigate = useNavigate();
  const play = usePlayerStore(s=>s.setCurrentVideo);
  const youtube = isYouTubeId(id) && params.get('source') !== 'saavn';
  const {data:song,isFetching,refetch} = useQuery({
    queryKey:['shared',id,youtube,params.get('title')],
    queryFn:({signal})=>youtube ? {
      id,name:params.get('title')?.slice(0,180) || 'Shared track',
      primaryArtists:'YouTube',image:'https://i.ytimg.com/vi/'+id+'/hqdefault.jpg'
    } : getSongById(id,{signal}),
    enabled:!!id, retry:false,
  });
  return <CatalogPage title="Shared track">
    {song ? <section><h2>{song.name}</h2><p>{song.primaryArtists}</p>
      <Button className="mt-5" onClick={()=>{play(song,[song]);navigate('/home',{replace:true})}}>Play track</Button>
    </section> : isFetching ? 'Finding track…' : id ?
      <Button onClick={()=>refetch()}>Track unavailable. Retry</Button> : 'Missing track ID.'}
  </CatalogPage>;
}
