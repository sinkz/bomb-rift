// One playhead for transport, GLB pose and the optional soundtrack.
// Let a voice finish over the last pose before restarting the entrance.
export function playback(update) {
  const audio=new Audio();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  audio.volume=.8;
  let time=0,paused=reduced,clip=0,enabled=false,source='',rate=1;
  let ticket=0;
  const duration=()=>Math.max(clip,source && enabled && Number.isFinite(audio.duration)?audio.duration:0);
  const stop=()=>{ ticket++; audio.pause(); };
  function sync() {
    stop();
    if (!source || !enabled || paused || document.hidden) return;
    if (Number.isFinite(audio.duration) && time>=audio.duration) return;
    audio.currentTime=time;
    audio.playbackRate=rate;
    const request=ticket;
    audio.play().catch(()=>{
      if (request!==ticket) return;
      enabled=false;
      update();
    });
  }
  document.addEventListener('visibilitychange',sync);
  return {
    get enabled(){return enabled;},
    get running(){return !paused;},
    get speed(){return rate;},
    get time(){return time;},
    get phase(){return clip?Math.min(1,time/clip):0;},
    get duration(){return duration();},
    set(length,track,at,requested) {
      stop();
      if (track!==source) {
        source=track;
        if (track) audio.src=track;
        else { audio.removeAttribute('src'); audio.load(); }
      }
      clip=length;
      time=Math.max(0,Math.min(length,at??0));
      paused=at!==undefined||(!requested && reduced);
      sync();
    },
    seek(value){ time=value*duration(); paused=true; sync(); },
    slow() {
      rate=rate===1?.5:rate===.5?.25:1;
      audio.playbackRate=rate;
    },
    toggle(){
      paused=!paused;
      if (!paused && time>=duration()-.00001) time=0;
      sync();
    },
    sound(){
      enabled=!enabled;
      if(enabled){ time=0; paused=false; }
      sync();
    },
    advance(dt) {
      if (paused||!clip) return;
      if (source && enabled && !audio.paused && !audio.ended) time=audio.currentTime;
      else time+=dt*rate;
      if (time>=duration()){
        time=0;
        sync();
      }
    }
  };
}
