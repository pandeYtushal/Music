import {uniqueRecordings} from '../utils/library';
import {Link} from 'react-router-dom';
import Mixes from '../components/Mixes';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FiArrowUpRight, FiPlay } from 'react-icons/fi';
import CatalogPage from '../components/CatalogPage';
import TrackRows from '../components/TrackRows';
import { Button } from '../components/ui/button';
import { searchSongs } from '../api/saavn';
import { usePlayerStore } from '../store/usePlayerStore';

const stations = [
  ['New releases', 'new hindi songs'],
  ['Deep focus', 'instrumental acoustic lofi'],
  ['Night drive', 'late night drive electronic'],
  ['Soul & romance', 'soulful romantic acoustic'],
  ['High energy', 'upbeat dance pop hits'],
  ['Chill out', 'soft chill morning melodies'],
  ['Classics', 'evergreen golden hits'],
];

export default function Discover() {
  const [selected, select] = useState(0);
  const [title, query] = stations[selected];
  const play = usePlayerStore(s => s.setCurrentVideo);
  const { data: songs = [], isFetching, refetch } = useQuery({
    select:uniqueRecordings,
    queryKey: ['station', query],
    queryFn: () => searchSongs(query, { limit: 16 }),
  });

  return <CatalogPage title="Discover" action={<Link to="/search">Languages ↗</Link>}>
    <div className="catalog-split">
      <nav aria-label="Browse music" className="station-list scrollbar-hide">
        {stations.map(([name], i) => (
          <button key={name} aria-pressed={i === selected} onClick={() => select(i)}>
            <i>0{i + 1}</i>{name}<FiArrowUpRight />
          </button>
        ))}
      </nav>
      <section>
        <h2>{title}
          {songs.length > 0 && <Button size="sm" onClick={() => play(songs[0], songs)}><FiPlay/>Play all</Button>}
        </h2>
        {songs.length ? <TrackRows songs={songs}/> : isFetching ?
          <p role="status">Finding tracks…</p> : <button onClick={() => refetch()}>No tracks available. Retry</button>}
      </section>
    </div>
    <Mixes/>
  </CatalogPage>;
}
