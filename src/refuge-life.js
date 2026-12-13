import { setText } from './i18n.js';
import { CampRoutine } from './camp-routine.js';

export function refugeLife(root,model) {
  const hero=root.querySelector('#hero');
  const skin=hero.querySelector('#hero-sprite');
  const bubble=hero.querySelector('#hero-thought');
  const routine=new CampRoutine();
  let last=0, x, thought;
  function frame(now, reduced=false) {
    const dt=last ? Math.min(.1,Math.max(0,(now-last)/1000)) : 0;
    last=now;
    const state=routine.advance(dt,reduced);
    state.stride=state.distance ? state.distance*hero.parentElement.clientWidth*.135/hero.offsetWidth : 0;
    if (x!==state.x) {
      x=state.x;
      hero.style.left=state.x+'%';
      hero.style.top=state.y+'%';
      hero.style.setProperty('--walk',(state.x-48)/12);
    }
    if (hero.dataset.pose!==state.pose) {
      hero.dataset.pose=state.pose;
      hero.dataset.walking=String(state.walking);
    }
    if (thought!==state.thought) {
      thought=state.thought;
      setText(bubble,thought);
    }
    model.draw(skin,state);
  }
  return { frame, invite:pose=>routine.invite(pose), next:()=>routine.next() };
}
