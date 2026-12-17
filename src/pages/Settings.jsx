import { useAuthStore } from '../store/useAuthStore';
import { usePlayerStore } from '../store/usePlayerStore';
import CatalogPage from '../components/CatalogPage';
import { Input } from '../components/ui/input';

const shortcuts = [
  ['Play or pause','Space'], ['Command palette','Ctrl / ⌘ + K'], ['Seek','← →'],
  ['Volume','↑ ↓'], ['Mute','M'], ['Next track','N'], ['Previous track','P'],
  ['Shuffle','S'], ['Repeat','R'], ['Full screen','F'], ['Close player','Esc']
];

function Switch({label,active,toggle}) {
  return <button role="switch" aria-label={label} aria-checked={active} onClick={toggle}><span/></button>;
}

export default function Settings() {
  const { user, setDisplayName } = useAuthStore();
  const { autoplay, toggleAutoplay, quality, setQuality, crossfade, toggleCrossfade,
    crossfadeDuration, setCrossfadeDuration, eqPreset, setEqPreset } = usePlayerStore();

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
        <label>Equalizer
          <select value={eqPreset} onChange={e => setEqPreset(e.target.value)}>
            <option value="flat">Studio flat</option><option value="bassBoost">Bass boost</option>
            <option value="electronic">Electronic</option><option value="vocal">Vocal focus</option>
            <option value="pop">Pop</option><option value="classical">Classical</option>
          </select>
        </label>
        <div>Autoplay<Switch label="Autoplay" active={autoplay} toggle={toggleAutoplay}/></div>
        <div>Crossfade<Switch label="Crossfade" active={crossfade} toggle={toggleCrossfade}/></div>
        {crossfade && <label>Duration · {crossfadeDuration}s
          <input type="range" min="1" max="12" value={crossfadeDuration}
            onChange={e => setCrossfadeDuration(Number(e.target.value))}/>
        </label>}
      </section>
      <section className="shortcuts">
        <h2>Keyboard shortcuts</h2>
        {shortcuts.map(([action,key]) => <div key={action}>{action}<kbd>{key}</kbd></div>)}
      </section>
    </div>
  </CatalogPage>;
}
