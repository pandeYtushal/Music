import {useState,useEffect} from 'react';
import {uniqueRecordings} from '../utils/library';
import {Link,useSearchParams} from 'react-router-dom';
import {useQuery} from '@tanstack/react-query';
import TrackRows from '../components/TrackRows';
import {searchSongs} from '../api/saavn';
import CatalogPage from '../components/CatalogPage';
import SearchForm from '../components/SearchForm';
import {FiArrowUpRight} from 'react-icons/fi';

export default function Search(){
  const [params]=useSearchParams();
  const term=params.get('q')?.trim() || '';
  return <SearchResults key={term} term={term}/>;
}

function SearchResults({term}){
  const [draft,setDraft]=useState(term);
  const [q,setQuery]=useState(term);
  useEffect(()=>{
    const timer=setTimeout(()=>setQuery(draft.trim()),320);
    return ()=>clearTimeout(timer);
  },[draft]);

  const {data=[],isFetching,isError,refetch}=useQuery({select:uniqueRecordings,queryKey:['search',q],retry:false,queryFn:({signal})=>searchSongs(q,{limit:24,signal}),enabled:!!q});
  let history=[];
  try { history=JSON.parse(localStorage.getItem('meld-search') || '[]').filter(x=>typeof x==='string'); } catch { /* optional */ }
  const links = items => <div className="search-links">{items.map((x,i) =>
    <Link key={x} to={'/search?q='+encodeURIComponent(x)}>
      <i>{String(i+1).padStart(2,'0')}</i>{x}<FiArrowUpRight/>
    </Link>)}</div>;

  return <CatalogPage title="Search">
    <div className="lookup"><SearchForm large onInput={setDraft} inline={!draft.trim()}/></div>
    {!draft.trim() && history.length>0 && <section><h2>Recent searches</h2>{links(history)}</section>}
    {draft.trim() !== q ? <p role="status">Searching…</p> : q && (data.length ? <><h2>Tracks <i>{data.length}</i></h2><TrackRows songs={data}/></> :
      <p role="status">{isFetching ? 'Searching…' : isError ? <button onClick={()=>refetch()}>Search unavailable. Try again</button> : 'No tracks found. Try another search.'}</p>)}
  </CatalogPage>;
}
