export function SeekBar({played, onSeek}) {
  const value = Number.isFinite(played) ? Math.min(1, Math.max(0, played)) : 0;
  return <input className="timeline" type="range" aria-label="Seek position"
    min="0" max="1" step="0.001" value={value} style={{'--progress':value*100+'%'}}
    onChange={e=>onSeek(Number(e.target.value))}/>;
}
