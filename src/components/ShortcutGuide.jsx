import { useState } from 'react';
import Sheet from './Sheet';

const groups = [
  ['Navigation', [
    ['Keyboard shortcuts','?'], ['Command palette','Ctrl / ⌘','K'],
    ['Toggle full player','F'], ['Close panel or player','Esc'],
  ]],
  ['Playback', [
    ['Play or pause','Space'], ['Previous track','P'], ['Next track','N'],
    ['Seek 5 seconds','←','→'], ['Shuffle','S'], ['Cycle repeat','R'],
  ]],
  ['Sound', [['Volume by 5%','↓','↑'], ['Mute or unmute','M']]],
];

export function ShortcutList({filter=''}) {
  const query = filter.trim().toLowerCase();
  const sections = groups.map(([label,items])=>[label,items.filter(row=>
    [label,...row].join(' ').toLowerCase().includes(query))]).filter(([,items])=>items.length);
  return <article className="key-guide">
    {sections.map(([label,items])=><div key={label}>
      <h3>{label}</h3>
      {items.map(([action,...keys])=><div key={action}>
        {action}<span>{keys.map(key=><kbd key={key}>{key}</kbd>)}</span>
      </div>)}
    </div>)}
    {!sections.length && <p>No matching shortcuts.</p>}
  </article>;
}

export function ShortcutGuide({onClose}) {
  const [filter,setFilter] = useState('');
  return <Sheet title="Keyboard shortcuts" close={onClose}>
    <input type="search" className="key-search" aria-label="Filter shortcuts" placeholder="Filter shortcuts" value={filter} onChange={e=>setFilter(e.target.value)}/>
    <ShortcutList filter={filter}/>
  </Sheet>;
}
