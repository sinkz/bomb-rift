import { echoAt } from './echo-history.js';
import { local as L } from './assets.js';
import { CAST } from './script.js';

// Foot positions in the original 1672 × 941 camp painting. Separate paths
// keep the garden walk, shop door and central music box accessible.
const routes = [
  { id:'hearth', a:[28.25,57.1], b:[40.15,56.8], bend:3.95, pace:3.12,
    stops:[['warm',-.95,3.5],['flowers',.54,3.3]] },
  { id:'garden', a:[65.3,65], b:[54.8,70.1], bend:1.3, pace:3.32,
    stops:[['water',-.16,5.2],['read',-.14,3.85]] },
  { id:'gate', a:[64.95,52.4], b:[69.55,48.7], bend:1.4, pace:2.15,
    stops:[['signal',.94,3.45],['birds',-.16,4.6]] },
  { id:'shop', a:[24.3,51.2], b:[20.95,58.5], bend:1.12, pace:2.18,
    stops:[['smith',-.97,3.64],['read',-.08,4.28]] },
];
// Lume is a story apparition, never a death. Keep her close to the box.
const lume = { id:'box', a:[50.7,49.5], b:[47.65,53.8], bend:-.32, pace:2.32,
  stops:[['signal',-1,3.17],['welcome',.46,3.4]] };
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
const unit=t=>Math.max(0,Math.min(1,t));
const hue=['#39e4ff','#939bff','#28ffbb','#ff8bd7','#78caff','#b792ff','#41fbdc','#6ea5ff'];
const scarves={ember:'#ff7693',jade:'#ceff9e',polar:'#e7ffff',rose:'#ffa9d4',royal:'#e9b6ff'};
const WAVE=1.96, RELEASE=.22;
export const capacity = narrow => narrow ? 3 : 4;

// Anchors share the coordinate system of the camp painting. The leaderboard
// can sit on the garden in landscape or just beside the gate on a tablet.
function paths({portrait,table,water=62,board}={}) {
  const [hearth,garden,gate,shop]=routes.map(route=>({...route}));
  hearth.bend=Math.max(.6,Math.min(hearth.bend,water-57.85));
  if (table && water<61) {
    // With a clickable table there isn't space to pass between the cups and
    // the watering sign on a phone. Approach the fire from the flower patch.
    hearth.a=[43.15,62.6];
    hearth.pace=1.86;
    hearth.bend=.28;
  }
  if (portrait) {
    garden.a=[67.5,69.4];garden.b=[56.3,72.3];
    gate.a=[67.1,53.1];gate.b=[71.8,48.2];
  }
  if (board?.top<70 && board.bottom>60 && board.left<68) {
    garden.a=[Math.max(57,board.left-2.6),72.7];
    garden.b=[53.8,70.1];
    garden.pace=2.34;
    garden.bend=.55;
  }
  if (board?.top<53 && board.bottom>43 && board.left<72) {
    gate.b=[Math.max(65.3,board.left-2.1),46.5];
    gate.a=[64.8,54.3];
  }
  return [hearth,garden,gate,shop];
}

export function echoLine(entry) {
  const {cause,number,stage}=entry;
  const place=stage===20 ? L('Bis','Encore') : stage===19 ? L('Fenda','Rift')
    : stage ? L('Fase ','Stage ')+String(stage).padStart(2,'0') : '';
  const rival=stage>=1 && stage<=18 && CAST[2*Math.floor((stage-1)/3)+Number(cause!=='champion')];
  const rematch=rival && L(`${rival}, me espera!`,`Watch out, ${rival}!`);
  const phrase={
    boss:[L('Na volta eu venço.','I’ll win next time.'),rematch,L('Faltou tão pouco!','So close!')],
    solo:[L('Perdi o compasso.','I missed a beat.'),L('Que solo foi esse?!','What a solo!'),L('Fui dançar. Péssima hora.','Bad time to dance.')],
    champion:[L('Mini? Sei…','“Mini”? Sure…'),rematch,L('Esse era o menor?!','That was the little one?!')],
    zero:[L('Ele leu meu passo.','He read my move.'),L('Eu faço essa cara?','Is that how I look?'),L('Perdi pra mim?','I lost to myself?')],
    bomba:[L('Era a minha bomba!','That was my bomb!'),L('Contei até três. Era dois.','I counted to three. It was two.'),L('Eu que pus ali…','I put that there…')],
    chao:[L('O chão foi embora.','The floor just left.'),L('Cadê o chão?','Where’s the floor?'),L('Pisei no vazio.','I stepped into thin air.')],
    horde:[L('Vieram de todo lado!','They swarmed me!'),L('Não vi o último.','Missed the last one.'),L('Por onde eles entraram?','How did they get in?')],
    lost:[L('Eu estive aqui.','I was here.'),L('Lembra de mim?','Remember me?'),L('Guardei seu lugar.','I saved your seat.')],
  }[cause][(number+stage)%3] || L('Na volta eu venço.','I’ll win next time.');
  return {label:L('Eco ','Echo ')+number+(place?' · '+place:''), phrase};
}

class Walker {
  constructor(entry, lane, slot, paths, stays=false) {
    this.slot=slot;
    this.paths=paths;
    this.stays=stays;
    this.visit=0;
    this.react=0;
    this.enter(entry,lane);
    this.clock=this.length*((slot*.207)%1);
  }
  enter(entry,lane) {
    this.entry=entry;
    this.lane=lane;
    this.route=entry ? this.paths[lane] : lume;
    const n=entry?.number || 0;
    this.color=entry ? hue[(n-1+Math.floor((entry.stage||0)/3))%hue.length] : '#78fff2';
    this.scarf=entry ? scarves[entry.outfit] : '#ffe185';
    this.pace=this.route.pace*(.94+.14*Math.sin(n*2.6+this.visit));
    this.length=2*this.pace+this.route.stops[0][2]+this.route.stops[1][2];
    this.clock=0;
    this.from=null;
    this.visit++;
  }
  greet() { if(!this.react) this.react=WAVE+2*RELEASE; }
  advance(dt, reduced, replace) {
    if (!reduced) {
      if (this.react>0) this.react=Math.max(0,this.react-dt);
      else this.clock+=dt;
      if (this.clock>=this.length) replace(this);
    } else this.react=0;
    const {route,pace,clock,length}=this;
    const turn=pace+route.stops[0][2];
    const back=!reduced && clock>=turn;
    const t=reduced?pace+1.65:back?clock-turn:clock;
    const [activity,facing,hold]=route.stops[back?1:0];
    const traveling=t<pace;
    // Put away the current prop before waving, then take the same grip back.
    const edge=Math.min(WAVE+2*RELEASE-this.react,this.react);
    const waving=this.react>0 && (traveling || edge>=RELEASE);
    const weight=this.react && !waving ? 1-smooth(unit(edge/RELEASE)) : 1;
    const u=smooth(unit(t/pace));
    const step=back?1-u:u;
    const x=mix(route.a[0],route.b[0],step);
    const y=mix(route.a[1],route.b[1],step)+route.bend*Math.sin(Math.PI*step);
    const dx=route.b[0]-route.a[0];
    const dy=(route.b[1]-route.a[1]+route.bend*Math.PI*Math.cos(Math.PI*step))*.56;
    const angle=Math.atan2(back?-dx:dx,Math.max(.46*Math.abs(dx),.62*Math.abs(dx)+(back?-dy:dy)*.54));
    const moving=traveling && !this.react;
    const stride=this.from && moving ? Math.hypot(x-this.from.x,(y-this.from.y)*.56) : 0;
    this.from={x,y};
    // Anticipate the destination slightly before the last step.
    const arrival=smooth(unit((t-pace+.3)/.5));
    const yaw=angle+Math.atan2(Math.sin(facing-angle),Math.cos(facing-angle))*arrival;
    return {
      entry:this.entry,x,y,walk:moving,step:stride,route:route.id,tint:this.color,scarf:this.scarf,
      yaw:this.react ? -.18 : yaw, direction:Math.sign(dx)*(back?-1:1),
      pose:waving?'welcome':moving?'walk':activity,weight,
      age:waving ? Math.min(WAVE,Math.max(0,WAVE+RELEASE-this.react)) : Math.max(0,t-pace),
      duration:waving?WAVE:hold, greeting:waving,
      arrival:reduced || this.react || this.stays && this.visit>1 ? 1 : unit(clock/1.04),
      fade:reduced || this.react || this.stays && this.visit>1 ? 1
        : smooth(unit(clock/.46))*(this.stays ? 1 : smooth(unit((length-clock)/.55))),
    };
  }
}

// Spend a constant number of rigs on screen. The latest fall comes first,
// then the waiting echoes take turns, without showing a number twice.
export class EchoRoutine {
  constructor(history, hasLume, narrow=false, space) {
    this.history=history;
    this.narrow=narrow;
    const map=paths(space);
    this.slots=[];
    this.nextNumber=history.total;
    const count=Math.min(history.total,capacity(narrow));
    for(let i=0;i<count;i++){
      const entry=this.next();
      this.slots.push(new Walker(entry,(entry.number-1)%capacity(narrow),i,map,history.total===capacity(narrow)));
    }
    if(hasLume) this.slots.push(new Walker(null,-1,this.slots.length,map,true));
  }
  reflow(space) {
    const map=paths(space);
    for (const walker of this.slots) {
      if (!walker.entry) continue;
      walker.paths=map;
      walker.route=map[walker.lane];
      walker.from=null;
    }
  }
  next() {
    const number=this.nextNumber;
    this.nextNumber=number===1 ? this.history.total : number-1;
    return echoAt(this.history,number);
  }
  rotate = walker => {
    if(!walker.entry) return walker.enter(null,-1);
    const size=capacity(this.narrow);
    let entry=walker.entry;
    if(this.history.total>size){
      // Different walk lengths may put visitors out of order.
      do {entry=this.next();} while(this.slots.some(s=>s.entry?.number===entry.number));
    }
    let lane=walker.lane;
    for(let i=1;i<size;i++) {
      const pick=(lane+i)%size;
      if(!this.slots.some(s=>s.lane===pick)){lane=pick;break;}
    }
    walker.enter(entry,lane);
  };
  advance(dt,reduced=false) {
    return this.slots.map(s=>s.advance(dt,reduced,this.rotate));
  }
}
