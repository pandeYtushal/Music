const presets = {
  flat:[0,0,0], bass:[6,0,-1], voice:[-2,4,1], bright:[-1,0,4],
};
let context;
const graphs=new WeakMap();

export function applyPreset(audio,preset){
  if(!audio || (!graphs.has(audio) && preset==='flat')) return;
  context ??= new AudioContext();
  if(context.state==='suspended') context.resume().catch(()=>{});
  let filters=graphs.get(audio);
  if(!filters){
    const source=context.createMediaElementSource(audio);
    filters=['lowshelf','peaking','highshelf'].map((type,i)=>{
      const filter=context.createBiquadFilter();
      filter.type=type;
      filter.frequency.value=[160,1400,6000][i];
      return filter;
    });
    filters.reduce((node,next)=>node.connect(next),source).connect(context.destination);
    graphs.set(audio,filters);
  }
  filters.forEach((filter,i)=>filter.gain.setTargetAtTime((presets[preset]||presets.flat)[i],context.currentTime,0.025));
}

export function fadeLevels(remaining,duration,volume) {
  const outgoing=Math.max(0,Math.min(1,remaining/duration));
  return [outgoing*volume,(1-outgoing)*volume];
}
