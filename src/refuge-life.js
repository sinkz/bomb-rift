import { setText } from './i18n.js';
import { CampRoutine } from './camp-routine.js';
import { local as L } from './story/assets.js';

export function refugeLife(root,model) {
  const hero=root.querySelector('#hero');
  const skin=hero.querySelector('#hero-sprite');
  const bubble=hero.querySelector('#hero-thought');
  const routine=new CampRoutine();
  let last=0, x, thought, echo, remaining=0, hint=0;
  function notice(total) {
    if (!total || model.announced===total) return;
    model.announced=total;
    hint=3.8;
    remaining=0;
  }
  function clear() {hint=remaining=0;}
  function greet(index) {
    const reply=model.echoes?.greet(index);
    if (!reply) return;
    hint=0;
    echo=reply;
    remaining=3.25;
  }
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
    remaining=Math.max(0,remaining-dt);
    hint=Math.max(0,hint-dt);
    if (remaining && echo.x && !reduced && !state.walking && state.pose!=='sleep') {
      const turn=Math.min(1,(3.25-remaining)*3.2,remaining*1.6);
      state.glance=Math.tanh((echo.x-state.x)/8)*turn*.48;
    }
    const line=remaining ? echo.label+'\n'+echo.phrase
      : hint ? L('Ei! Toque num eco.','Hey! Tap an echo.') : state.thought;
    if (thought!==line) {
      thought=line;
      bubble.toggleAttribute('data-echo',remaining>0);
      setText(bubble,thought);
    }
    model.draw(skin,state);
  }
  return { frame, greet, notice, clear, invite:pose=>{clear();routine.invite(pose);}, next:()=>{clear();routine.next();} };
}
