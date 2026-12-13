import * as T from 'three';
import { EchoRoutine, echoLine } from './echo-routine.js';
import { dressEcho } from './echo-paint.js';
import { drawSpirit } from './echo-fx.js';

const CELL=3.4;
const target=new T.Vector3();
const row=new T.Vector3();

// One pass in the existing camp renderer, tiled like a contact sheet. All
// visitors keep independent skeletons, and none owns a WebGL context.
export class CampEchoes {
  constructor(camp,makeRig) {
    this.camp=camp;
    this.makeRig=makeRig;
    this.camera=camp.camera.clone();
    this.scene=new T.Scene();
    for(const light of camp.scene.children) if (light.isLight) this.scene.add(light.clone());
    this.pool=[];
    this.elapsed=0;
  }
  attach(landscape,memory) {
    this.landscape=landscape;
    this.hub=landscape?.parentElement;
    this.host=landscape?.querySelector('.camp-spirits');
    this.history=memory?.state.echoes;
    this.sister=memory?.complete && !memory.restored;
    this.dirty=true;
    if (!this.history?.total && !this.sister) {
      this.routine=null;
      this.visitors=[];
    }
  }
  create(sister) {
    const actor=this.camp.arena.makePlayer();
    const group=new T.Group();
    group.add(actor);
    this.scene.add(group);
    return {group,rig:this.makeRig(actor,group),paint:dressEcho(actor,sister)};
  }
  needsLayout() {
    if (!this.host || !this.history?.total && !this.sister) return false;
    return this.dirty || this.hub.clientWidth!==this.width || this.hub.clientHeight!==this.height ||
      this.hub.lastElementChild!==this.lastChild || this.quality!==this.camp.arena.quality;
  }
  layout() {
    this.width=this.hub.clientWidth;
    this.height=this.hub.clientHeight;
    this.lastChild=this.hub.lastElementChild;
    this.quality=this.camp.arena.quality;
    const rect=this.landscape.getBoundingClientRect();
    const w=this.w=rect.width,h=this.h=rect.height;
    const hero=this.hero=this.camp.host.parentElement.clientWidth;
    const narrow=this.width<750 || this.height<=520 || this.width<w*.62;
    const limits=element=>{
      const {left,top,bottom}=element.getBoundingClientRect();
      return {left:(left-rect.left)/w*100,top:(top-rect.top)/h*100,bottom:(bottom-rect.top)/h*100};
    };
    const leaders=this.hub.querySelector('.leaders');
    const space={
      portrait:this.width<w*.62,
      table:!!this.hub.querySelector('#song-table'),
      water:limits(this.hub.querySelector('#water')).top,
      board:leaders && limits(leaders),
    };
    const history=this.history || {total:0,recent:[]};
    const key=[history.total,this.sister,narrow].join('-');
    if(!this.routine || this.key!==key || this.routine.history!==history) {
      this.key=key;
      this.routine=new EchoRoutine(history,this.sister,narrow,space);
    } else this.routine.reflow(space);
    this.last=null;
    this.dirty=false;
    const focus=this.host.contains(document.activeElement) && document.activeElement.dataset.number;
    this.host.replaceChildren();
    for(const v of this.pool) if(v) v.group.visible=false;
    const n=this.routine.slots.length;
    if(!n) return;
    const cols=this.cols=n<=1 ? 1 : n<=4 ? 2 : 3;
    const rows=this.rows=Math.ceil(n/cols);
    const cx=cols*CELL*.5,cy=rows*CELL*.5;
    Object.assign(this.camera,{left:-cx,right:cx,bottom:-cy,top:cy});
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
    row.set(0,1,0).applyQuaternion(this.camera.quaternion);
    const density=this.quality?1.8:1.25;
    this.visitors=this.routine.slots.map((walker,index)=>{
      const sister=!walker.entry;
      const slot=sister?4:index;
      const actor=this.pool[slot]??=this.create(sister);
      actor.group.visible=true;
      const el=document.createElement(sister?'div':'button');
      el.className='camp-spirit';
      el.setAttribute('translate','no');
      if (sister) {el.classList.add('lume-echo');el.setAttribute('aria-hidden','true');}
      else {el.type='button';el.dataset.echo=String(index);}
      const canvas=document.createElement('canvas');
      canvas.setAttribute('aria-hidden','true');
      el.append(canvas);
      this.host.append(el);
      const size=Math.max(25,Math.min(w*.052,hero*(sister?.456:.392)));
      const hit=Math.max(36,size);
      el.style.width=hit+'px';
      // Leave room on the right for the signal to reach the portal even
      // when the Top 5 moves the walker away from the steps.
      const width=sister?4:5.6;
      canvas.style.width=Math.round(size*width)+'px';
      canvas.style.height=Math.round(size*4)+'px';
      canvas.style.left=(hit/2-2*size)+'px';
      canvas.width=Math.round(size*width*density);
      canvas.height=Math.round(size*4*density);
      const ctx=canvas.getContext('2d');
      const col=index%cols, line=Math.floor(index/cols);
      const position=row.clone().multiplyScalar(cy-CELL*(line+.5));
      position.x=CELL*(col+.5)-cx;
      return {walker,actor,ctx,el,canvas,position,size,hit,col,line};
    });
    if (focus) (this.visitors.find(v=>v.walker.entry?.number===Number(focus)) || this.visitors[0]).el.focus({preventScroll:true});
  }
  greet(index) {
    const walker=this.routine?.slots[index];
    if (!walker?.entry) return;
    if (!this.soft) walker.greet();
    return {...echoLine(walker.entry),x:walker.from?.x};
  }
  draw(state) {
    if (!this.host || !this.history?.total && !this.sister || document.hidden) return;
    if(this.needsLayout()) this.layout();
    const {w,h,hero}=this;
    const soft=state.reduced;
    if (!soft) this.elapsed+=state.dt;
    const dt=this.last==null?0:this.elapsed-this.last;
    if (this.last!=null && this.soft===soft &&
       (soft || dt<1/(this.camp.arena.quality?30:18)-.001))return;
    this.soft=soft;
    this.last=this.elapsed;
    const frames=this.routine.advance(Math.min(.14,dt),soft);
    const {render}=this.camp;
    const source=render.domElement;
    const sw=source.width/this.cols,sh=source.height/this.rows;
    for (const [index,v] of this.visitors.entries()) {
      const f=frames[index], {walker,actor,el,hit,size}=v;
      const {rig,group,paint}=actor;
      if (f.entry && v.entry!==f.entry) {
        const line=echoLine(f.entry);
        el.setAttribute('aria-label',line.label+' · '+line.phrase);
        el.dataset.number=String(f.entry.number);
        el.dataset.echoLane=String(walker.lane);
        v.entry=f.entry;
      }
      if(el.dataset.pose!==f.pose)el.dataset.pose=f.pose;
      const time=soft?0:this.elapsed+walker.slot*1.57;
      const x=w*f.x/100, y=h*f.y/100;
      el.style.transform=`translate3d(${(x-hit/2).toFixed(2)}px,${(y-hit).toFixed(2)}px,0)`;
      const near=Math.hypot(x-w*state.x/100,(y-h*state.y/100)*.9);
      const distance=T.MathUtils.smoothstep(near,hero*.32,hero*.72);
      f.opacity=f.fade*(.32+.68*distance);
      // Sample at the origin so held props use the exact local hand pose.
      group.position.set(0,0,0);
      if (!dt || !v.ready)rig.yaw=f.yaw;
      v.ready=true;
      rig.sample({...f,time,dt,reduced:soft,walking:f.walk,stride:f.step*w/(100*size)});
      paint(f,time);
      group.position.copy(v.position);
      // Latch the contact point on impact. Sparks keep rising from the
      // anvil when the arm lifts for the next strike.
      if (f.pose==='smith') {
        const beat=Math.floor((f.age+.05)/.85);
        if (v.beat!==beat) {
          v.beat=beat;
          v.contact=rig.props.mallet.localToWorld(new T.Vector3(-.19,.52,0));
        }
        target.copy(v.contact);
      } else {
        v.beat=null;
        rig.hero.userData.pose.hands[1].getWorldPosition(target);
      }
      target.project(this.camera);
      f.handX=(((target.x+1)*.5*this.cols-v.col)-.5)*CELL/1.71;
      f.handY=(((1-target.y)*.5*this.rows-v.line-.5)*CELL-.808)/1.71;
    }
    render.render(this.scene,this.camera);
    for (const [index,v] of this.visitors.entries()) {
      if (!v.ctx) continue;
      const f=frames[index];
      drawSpirit(v.ctx,source,v.col*sw,v.line*sh,sw,sh,CELL,f,
        soft?0:this.elapsed+index*1.57,w/v.size,h/v.size,soft);
    }
  }
}
