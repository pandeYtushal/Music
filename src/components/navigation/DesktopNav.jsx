import SearchForm from '../SearchForm';
import { useEffect, useRef } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { FiHome, FiCompass, FiSearch, FiHeart, FiClock, FiMusic, FiSettings, FiBarChart2, FiMenu, FiHeadphones } from 'react-icons/fi';
import { usePlayerStore } from '../../store/usePlayerStore';
import { useAuthStore } from '../../store/useAuthStore';

const links = [
  ['Home','/home',FiHome], ['Discover','/discover',FiCompass], ['Search','/search',FiSearch],
  ['Favorites','/favorites',FiHeart], ['Recently played','/recently-played',FiClock],
  ['Library','/playlists',FiMusic], ['Listening stats','/stats',FiBarChart2], ['Settings','/settings',FiSettings],
];

export default function DesktopNav() {
  const menu = useRef(null);
  useEffect(() => {
    const dismiss = e => {
      if (e.key === 'Escape' || !menu.current?.contains(e.target)) menu.current.open = false;
    };
    document.addEventListener('pointerdown',dismiss);
    document.addEventListener('keydown',dismiss);
    return () => {
      document.removeEventListener('pointerdown',dismiss);
      document.removeEventListener('keydown',dismiss);
    };
  },[]);
  const lists = usePlayerStore(s => s.playlists);
  const name = useAuthStore(s => s.user?.displayName || 'Listener');
  const { pathname } = useLocation();
  const nav = (items) => items.map(([label,path,Icon]) =>
    <NavLink key={path} title={label} to={path} end><Icon size={18}/><span>{label}</span></NavLink>);
  return <>
    <header className="toolbar">
      <Link className="wordmark" to="/home" title="MELDMUSIC">
        <svg width="23" height="23" viewBox="0 0 30 30" aria-hidden="true">
          <path d="M3 18V12 M9 23V7 M15 27V3 M21 21V9 M27 17V13" stroke="currentColor" strokeWidth="4" strokeLinecap="round"/>
        </svg><span>meld</span>
      </Link>
      <nav className="primary-nav">{nav([links[0],links[1],links[5],links[3]])}</nav>
      {pathname === '/search' ? <Link className="ml-auto text-sm" to="/search">Search</Link> : <SearchForm/>}
      <details ref={menu}>
        <summary aria-label="Open menu" title={name}><FiMenu size={21}/></summary>
        <nav onClick={()=>{menu.current.open=false}}>
          {nav(links)}
          {lists.length>0 && <small>My playlists</small>}
          {nav(lists.map(p=>[p.name,'/playlists/'+p.id,FiHeadphones]))}
        </nav>
      </details>
    </header>
  </>;
}
