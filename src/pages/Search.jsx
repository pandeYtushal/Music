import {Link,useSearchParams} from 'react-router-dom';
import {useQuery} from '@tanstack/react-query';
import TrackRows from '../components/TrackRows';
import {searchSongs} from '../api/saavn';
import CatalogPage from '../components/CatalogPage';
import SearchForm from '../components/SearchForm';
import {FiArrowUpRight} from 'react-icons/fi';

export default function Search(){
  const [params]=useSearchParams();
  const q=params.get('q')?.trim();

  const {data=[],isFetching}=useQuery({queryKey:['search',q],queryFn:()=>searchSongs(q,{limit:24}),enabled:!!q});
  let history=[];
  try { history=JSON.parse(localStorage.getItem('meld-search') || '[]').filter(x=>typeof x==='string'); } catch { /* optional */ }
  const links = items => <div className="search-links">{items.map((x,i) =>
    <Link key={x} to={'/search?q='+encodeURIComponent(x)}>
      <i>{String(i+1).padStart(2,'0')}</i>{x}<FiArrowUpRight/>
    </Link>)}</div>;

  return <CatalogPage title="Search">
    <div className="lookup"><SearchForm large/></div>
    {!q && history.length>0 && <section><h2>Recent searches</h2>{links(history)}</section>}
    {q && (data.length ? <><h2>Tracks <i>{data.length}</i></h2><TrackRows songs={data}/></> :
      <p role="status">{isFetching ? 'Searching…' : 'No tracks found. Try another search.'}</p>)}
  </CatalogPage>;
}
