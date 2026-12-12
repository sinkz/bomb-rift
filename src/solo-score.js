// Four bars, four announced hits. Combat owns the playhead even with audio off.
// The offline music renderer reads these same tempos and upstrokes.
export const SOLOS = {
  ruins:  { name:'SINOS DE FERRO',  instrument:'Sinos de bronze', bpm:120, key:38, color:0xd98fff, light:0xffde83, hits:['x...x.x.x...x..x','x..x..x.x..x..x.'] },
  forge:  { name:'RIFF VULCÂNICO',  instrument:'Guitarra',        bpm:150, key:40, color:0xff4b26, light:0xffdd56, hits:['x.xx..x.x.xx..x.','x..xx.x.x.x.x.xx'] },
  abyss:  { name:'HARPA ABISSAL',   instrument:'Harpa espectral', bpm:132, key:42, color:0x35e5eb, light:0xd08bff, hits:['x.x.x.x.x.x.x.x.','x..xx..xx..xx.xx'] },
  garden: { name:'TAMBORES DE SEIVA',instrument:'Tambores',       bpm:144, key:36, color:0xff4272, light:0xd1ff56, hits:['x..x..x.x..x.x..','x.x..x.xx.x..x.x'] },
  storm:  { name:'CURTO ESTÉREO',   instrument:'Toca-discos',     bpm:160, key:42, color:0x48afff, light:0xffde59, hits:['x.x.x..xx.x.x..x','x..xx.x.x..xx.xx'] },
  frost:  { name:'ÓRGÃO GLACIAL',   instrument:'Órgão de gelo',   bpm:128, key:35, color:0x81daff, light:0xdb8eff, hits:['x...x..xx...x.x.','x..xx..xx..x.xx.'] },
};

export const barTime = world => 240 / SOLOS[world].bpm;
// Semitone shifts shared with the rendered instruments, one per measure.
export const CHANGES = {
  ruins:[0,-2,3,1], forge:[0,3,-2,0], abyss:[0,-4,3,-2],
  garden:[0,-2,0,3], storm:[0,1,0,-2], frost:[0,5,3,-2],
};
export function onBeat(world,clock,minDuration) {
  if (!Number.isFinite(clock)) return minDuration;
  const pulse=60/SOLOS[world].bpm;
  // Eighth-note grid. Always round up to preserve the full dodge window.
  return Math.max(minDuration,Math.ceil((clock+minDuration)*2/pulse-1e-7)*pulse/2-clock);
}
export const soloTime = mark => mark.solo.bar * mark.duration + mark.duration - mark.timer;

export function soloPose(world, time) {
  const score=SOLOS[world];
  const beats=Math.max(0,time)*score.bpm/60, slot=Math.floor(beats*4);
  const line=score.hits[Math.min(3,Math.floor(beats/4))%2];
  let pick=slot%16;
  while (pick>0 && line[pick]!== 'x') pick--;
  const stroke=beats-slot/4+(slot%16-pick)/4;
  return {
    beats, beat:Math.floor(beats)%4, bar:Math.min(3,Math.floor(beats/4)),
    pulse:Math.pow(1-beats%1,3), attack:Math.max(0,1-stroke*4)**2, pick,
    swing:Math.sin(beats*Math.PI), time,
  };
}
