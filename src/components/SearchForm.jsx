import { useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { FiSearch, FiArrowRight } from 'react-icons/fi';
import { Input } from './ui/input';

const languages = [
  'Hindi', 'English', 'Punjabi', 'Tamil', 'Telugu', 'Bengali', 'Marathi', 'Malayalam',
  'Kannada', 'Gujarati', 'Haryanvi', 'Bhojpuri', 'Urdu', 'Odia', 'Assamese', 'Rajasthani',
  'Awadhi', 'Bodo', 'Chhattisgarhi', 'Dogri', 'Garhwali', 'Himachali', 'Kashmiri',
  'Khasi', 'Konkani', 'Kumaoni', 'Maithili', 'Manipuri', 'Mizo', 'Nagpuri', 'Nepali',
  'Sanskrit', 'Santali', 'Sindhi', 'Tulu',
];

export default function SearchForm({ large = false, onInput, inline = false }) {
  const [open, setOpen] = useState(false);
  const [params] = useSearchParams();
  const navigate = useNavigate();
  return <div className="music-search"
    onBlur={e=>{if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false)}}
    onKeyDown={e=>{if(e.key==='Escape' && open){e.preventDefault();e.currentTarget.querySelector('input').focus();setOpen(false)}}}>
      <form role="search" onSubmit={e=>{
        e.preventDefault();
        setOpen(false);
        const q = e.currentTarget.term.value.trim();
        if(q) {
          try {
            const old = JSON.parse(localStorage.getItem('meld-search') || '[]');
            localStorage.setItem('meld-search',JSON.stringify([q,...old.filter(x=>x!==q)].slice(0,6)));
          } catch { /* Storage may be disabled */ }
        }
        navigate(q ? '/search?q='+encodeURIComponent(q) : '/search');
      }}>
        <FiSearch size={17}/>
        <Input className="border-0 px-0 shadow-none focus-visible:ring-0" key={params.get('q')} name="term" defaultValue={params.get('q') || ''} type="search" aria-label="Search music" placeholder={large ? "Search songs or albums" : "Search music"} maxLength={120} autoComplete="off"
          onFocus={()=>setOpen(true)} onClick={()=>setOpen(true)} onChange={e=>{onInput?.(e.target.value);setOpen(!e.target.value.trim())}}/>
        <button type="submit" aria-label="Search"><FiArrowRight/></button>
      </form>
      {(inline || open) && <section className={inline ? 'languages' : 'languages language-popup'}>
        <h2>Browse by language</h2>
        <div>{languages.map(language=>
          <Link key={language} to={'/search?q='+encodeURIComponent(language+' songs')} onClick={()=>{setOpen(false);onInput?.(language+' songs')}}>{language}</Link>
        )}</div>
      </section>}
    </div>;
}
