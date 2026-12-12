import { MathUtils } from 'three';
import { PI,TAU } from './shapes.js';

const ease=(u,a,b)=>MathUtils.smootherstep(u,a,b);
const arc=(u,a,b)=>Math.sin(PI*MathUtils.clamp((u-a)/(b-a),0,1));

// Author the alternative rig in its own proportions. The wrists stay in
// instrument space, with the usual elbow solve before the full-body sweep.
// The conductor lands on a picked note at 60/96 of the clip.
export function arenaPose(id,u){
  if(id==='Strike')return ['Solo',(19+8*u)/64];
  if(id==='Escape')return ['Hurt',ease(u,0,.44)];
  return [id,u];
}

export function strike(index,root,u) {
  const brace=ease(u,.01,.36)*(1-ease(u,.438,.604));
  const snap=ease(u,.443,.625)*(1-ease(u,.695,.997));
  const overshoot=arc(u,.617,.911);
  const impact=arc(u,.581,.716);
  const lift=arc(u,.25,.621);
  const release=arc(u,.67,.984);
  let forward=0,turn=0,up=0,roll=0,pitch=0,crush=0;
  switch(index){
    case 0: // Two falling bells, a heavy landing and a smaller rebound.
      forward=.43*snap;
      turn=.24*brace-.15*snap;
      up=.93*lift+.174*release;
      pitch=-.195*lift;
      crush=.195*impact;
      break;
    case 1: // Pick hand pulls back and the headstock swings through on the off side.
      forward=.83*snap;
      turn=.91*brace-.64*snap-.47*overshoot;
      roll=.136*lift;
      up=.31*lift;
      crush=.094*impact;
      break;
    case 2: // Bank left, then flick the outer edge of the harp in a rising spiral.
      forward=.85*snap;
      turn=-.77*brace+.68*snap+.51*overshoot;
      up=.391*lift+.365*overshoot;
      roll=.18*overshoot-.23*lift;
      crush=.06*impact;
      break;
    case 3: // A pair of alternating kicks into the drums.
      turn=.255*arc(u,.046,.296)-.33*arc(u,.272,.535)+.219*overshoot;
      up=.17*lift;
      forward=.58*snap+.13*arc(u,.1,.292);
      crush=.081*arc(u,.133,.245)+.202*impact;
      break;
    case 4: // Wind counterclockwise, spin on the mixer, then settle on all six feet.
      forward=.59*snap;
      turn=.57*brace-TAU*ease(u,.301,.633)-.4*overshoot;
      up=.66*lift;
      pitch=-.095*lift;
      crush=.12*impact;
      break;
    case 5: // Rock onto the rear paws. Both ranks of pipes land together.
      forward=.51*snap;
      turn=.072*brace-.115*snap;
      up=.66*lift+.13*release;
      pitch=-.24*lift;
      crush=.184*impact+.042*arc(u,.74,.86);
      break;
  }
  root.position.y+=up;
  root.position.z+=forward-.25*brace;
  root.rotateY(turn);root.rotateX(pitch);root.rotateZ(roll);
  root.scale.set(1+crush*.46,1-crush,1+crush*.29);
}

export function escape(index,root,u){
  const kneel=arc(u,.054,.344),open=ease(u,.281,.557);
  const ascent=ease(u,.325,.783),spiral=ease(u,.24,.796);
  const air=arc(u,.33,.79),fold=ease(u,.551,.842);
  const turns=[.5,1,-2,-.25,2,-.5][index];
  const length=[1.73,2.07,2.31,.14,1.33,1.38][index];
  const roll=[.12,.57,-.35,0,-.17,.12][index];
  // The gardener contracts into a seed. The other five move up through the seal.
  root.position.y+=length*ascent+[.47,.88,.48,0,.83,.63][index]*air;
  root.position.x+=.227*air*Math.sin(turns*TAU*spiral);
  root.position.z-=.51*air;
  root.rotateY(turns*TAU*spiral-.25*kneel);
  root.rotateZ(roll*air);
  root.rotateX(index===3?-.26*fold:-.22*air);
  const tuck=1-.99*fold;
  root.scale.set(1+.13*kneel-.06*air,1-.249*kneel+.16*air+.12*open,1+.14*kneel).multiplyScalar(tuck);
}
