import * as T from 'three';
import { Piece,V,up,PI,TAU,signs,tag,metal,neon,horizontal,ink } from './shapes.js';
import { soloPose } from '../../src/solo-score.js';
import { cast, phrasing } from '../catalog.js';
import { accents } from './accents.js';
import { arenaPose, strike as swing, escape } from './arena.js';

const {sin,cos,pow,max}=Math;
const ease=(x,a,b)=>T.MathUtils.smootherstep(x,a,b);
const bump=(x,a,b,c,d)=>ease(x,a,b)*(1-ease(x,c,d));
function motion(index,id,u){
  const solo=id==='Solo',t=u*TAU;
  const beat=solo?soloPose(cast[index].world,960/cast[index].bpm*(u%1)):null;
  const phrasingAtTime=solo?phrasing(index,u):null;
  const rise=id==='Attack'?bump(u,.03,.317,.365,.578):0;
  const strike=id==='Attack'?bump(u,.357,.506,.58,.969):0;
  const hurt=id==='Hurt'?bump(u,0,.173,.195,.93):0;
  const stagger=id==='Stagger'?bump(u,0,.155,.78,1):0;
  const fall=id==='Death'?ease(u,.04,.79):0;
  const walk=id==='Walk'?1:0;
  const entrance=id==='Entrance'?1:0;
  const land=entrance*bump(u,.31,.438,.495,.73);
  const attack=beat?.attack??0;
  const pulse=beat?.pulse??0;
  const wave=solo?t*8:t;
  const blink=1-.96*max(hurt,bump(u,.63,.663,.677,.716),stagger*bump(u,.245,.285,.314,.378),
    solo?bump(u,.09,.102,.106,.12):0);
  return {id,u,t,solo,wave,attack,pulse,phrase:phrasingAtTime,rise,strike,hurt,stagger,fall,walk,entrance,land,blink};
}
function segment(part,a,b){
  const axis=b.clone().sub(a);
  part.position.copy(a);part.scale.y=axis.length();
  part.quaternion.setFromUnitVectors(up,axis.normalize());
}
const baseHeight=1.38;
export class Dancer{
  constructor(i,neck,kit){
    this.index=i;
    this.kit=kit;
    this.root=new Piece('Root');
    this.body=this.root.child('Torso',[0,baseHeight,0]);
    this.face=this.body.child('Head',neck);
    this.stage=this.body.child('Recital',[0,-baseHeight,0]);
    this.contacts=[];
    this.hands=[];
    this.offstage=[];
    this.motion=[];
    this.legs=[];
  }
  animate(move){this.motion.push(move);}
  blink(eye){this.animate(m=>{eye.scale.y*=m.blink;});}
  // Parts that belong exclusively to the combat costume are outside
  // the concert hierarchy, e.g. the diva's ribbons and the DJ's front feet.
  costume(node){this.offstage.push(node);return node;}
  step(s,j,a,knee,foot,radius,col=this.kit){
    const suffix=tag(s)+j;
    const thigh=this.root.child('Hip'+suffix);
    const shin=this.root.child('Knee'+suffix);
    const boot=this.root.child('Foot'+suffix,foot);
    const {dark,mid,edge,glow}=col;
    const r=radius;
    thigh.rod(dark,[0,0,0],[0,1,0],r*.81,r*.7);
    thigh.rod(mid,[0,.11,0],[0,.6,0],r*1.03,r*.92);
    shin.rod(dark,[0,0,0],[0,1,0],r*.67,r*.84);
    shin.rod(mid,[0,.26,0],[0,.78,0],r,r*1.12);
    shin.rod(edge,[0,.67,0],[0,.743,0],r*1.18);
    shin.ball(dark,[0,.02,0],[r*1.076,.21,r*1.07]);
    shin.ball(metal(mid),[s*r*.59,.024,0],[r*.61,.154,r*.753]);
    shin.ball(neon(glow),[s*r*1.1,.024,0],[r*.168,.062,r*.346]);
    if(this.index>=3&&!j){this.costume(thigh);this.costume(shin);this.costume(boot);}
    this.legs.push({s,j,a:V(a),k:V(knee),f:V(foot),thigh,shin,boot});
    return boot;
  }
  // Two free arms in the regular animations. The elbows and cuffs are
  // deliberately asymmetric on some characters to sell the wind-up.
  arm(s,shoulder,elbow,wrist,r){
    const {dark,mid,edge,glow}=this.kit;
    const a=this.costume(this.body.child('Arm'+tag(s),shoulder));
    const b=a.child('Forearm'+tag(s),elbow),hand=b.child('Hand'+tag(s),wrist);
    a.rod(dark,[0,0,0],elbow,r*.79,r*.697);
    a.ball(mid,[0,0,0],[r*1.42,r*1.48,r*1.38]);
    a.ball(edge,[s*r*1.196,.04,0],[r*.32,r*.78,r*.85]);
    b.ball(dark,[0,0,0],r*.87);
    b.rod(mid,elbow.map(()=>0),wrist,r*.84,r*1.11);
    b.rod(edge,wrist.map(t=>t*.682),wrist.map(t=>t*.809),r*1.168);
    b.rod(neon(glow),wrist.map(t=>t*.833),wrist.map(t=>t*.884),r*1.16);
    this.animate(({wave:t,rise,strike,hurt,walk,land,fall,stagger})=>{
      const reach=this.index===2?.5:this.index===1?(s>0?1.12:1.72):1.41;
      a.rotation.set(.43*s*walk*sin(t)-rise*reach-.36*land-.21*hurt-.32*strike,
        s*(strike*.13+rise*.21),s*(.126+.06*cos(t)+.56*rise+.34*hurt+.32*land+.15*stagger));
      b.rotation.x=-.13-.08*sin(t+.46)-.17*strike-.32*rise+.19*fall;
      hand.rotation.z=.091*s*sin(t+.568);
    });
    return {a,b,hand};
  }
  // The hand's transform is local to the instrument. The shoulder and
  // elbow use that contact in the moving chest space, after all beats.
  reach(parent,s,anchor,r,guide,socket,paint=this.kit){
    const {dark,mid,edge,glow}=paint;
    const a=V(anchor),upper=this.stage.child('PlayingArm'+tag(s));
    const lower=this.stage.child('PlayingForearm'+tag(s));
    const hand=parent.child('Grip'+tag(s));
    this.stage.ball(mid,anchor,[r*1.63,r*1.52,r*1.61]);
    this.stage.ball(edge,[anchor[0]+s*r*1.17,anchor[1]+.043,anchor[2]],[r*.6,r*.92,r*.97]);
    upper.rod(dark,[0,0,0],[0,1,0],r*.82,r*.7);
    upper.rod(mid,[0,.084,0],[0,.6,0],r*1.12,r*.91);
    upper.rod(edge,[0,.19,0],[0,.25,0],r*1.13);
    upper.ball(dark,[0,1,0],[r*1.044,.173,r*1.044]);
    upper.ball(metal(mid),[0,1,s*r*.75],[r*.7,.122,r*.46]);
    lower.rod(ink,[0,0,0],[0,1,0],r*.76,r*.58);
    lower.rod(mid,[0,.121,0],[0,.794,0],r*1.138,r*.97);
    lower.rod(edge,[0,.158,0],[0,.239,0],r*1.164);
    lower.rod(neon(glow),[0,.65,0],[0,.71,0],r*1.036);
    lower.ball(dark,[0,.96,0],[r*.743,.105,r*.743]);
    this.hands[Number(s>0)]=hand;
    const pt=V(socket);
    this.contacts.push(m=>{
      const wrist=pt.clone();
      // No dependency on a rendered frame or a world-matrix update.
      for(let node=hand;node!==this.stage;node=node.parent){
        wrist.multiply(node.scale).applyQuaternion(node.quaternion).add(node.position);
      }
      const elbow=V(guide(m,wrist));
      segment(upper,a,elbow);
      segment(lower,elbow,wrist);
    });
    return hand;
  }
  build(){
    const {root,body,face,stage}=this;
    accents(this);
    root.seal();
    const bind=[];
    root.traverse(o=>{
      if(o.isMesh)return;
      bind.push({joint:o,p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone()});
    });
    const sample=(id,u)=>{
      for(const {joint,p,q,s} of bind){
        joint.position.copy(p);joint.quaternion.copy(q);joint.scale.copy(s);
      }
      const m=motion(this.index,...arenaPose(id,u));
      const {wave:t,solo,walk:uWalk,entrance,rise,strike,fall,stagger,hurt,land,pulse,attack}=m;
      const step=uWalk*sin(t),wobble=stagger*sin(t*5);
      const float=this.index===2;
      const pitch=solo?.055*sin(2*t):.044*sin(t);
      const recoil=-.244*rise+.239*strike+.116*land-.2*hurt+.169*stagger+.358*fall;
      const squash=land*.196+.074*strike+.043*hurt+.066*stagger+.25*fall;
      const scale=1-.958*(id==='Death'?ease(u,.646,1):0);
      root.scale.set(1+squash*.48,1-squash,1+squash*.48).multiplyScalar(scale);
      root.position.y=entrance*(2.042*(1-ease(u,0,.427))+.15*bump(u,.482,.64,.64,.84))+
        (float?.24+.084*sin(t):0)+rise*(this.index===0?.413:.117);
      root.rotation.y=entrance*(this.index===2?TAU:1.82)*(1-ease(u,0,.579));
      body.rotation.set(.58*recoil+pitch,step*.137+.051*sin(t)+.133*hurt+.18*rise-.16*strike,
        (solo?.058:.032)*cos(t)+.112*step+.163*hurt+.085*wobble);
      body.position.x+=.117*step+.096*wobble;
      body.position.y+=.05*sin(t)+.057*uWalk*cos(2*t)-.067*pulse-.13*fall;
      face.rotation.set(.041*sin(t*2+.5)+.57*recoil+.095*attack+.18*stagger,
        .155*sin(t+.67)-.176*step+.133*stagger*sin(3*t),.058*cos(t+.72)+.106*wobble-.179*hurt);
      face.scale.multiplyScalar(1+.022*attack+.061*rise);
      if(id==='Attack'){
        const contact=bump(u,.421,.526,.552,.707);
        root.scale.y*=1-.131*contact;
        if(this.index===0){
          root.position.y+=.284*bump(u,.118,.309,.377,.491);
          body.position.y-=.11*contact;
          body.rotation.y+=.244*(rise-strike);
        }
        if(this.index===1){
          root.position.z+=.471*strike;
          body.rotation.y+=.412*rise-.388*strike;
          body.rotation.z-=.11*(rise-strike);
        }
        if(this.index===2){
          root.position.y+=.249*rise;
          root.rotation.y=TAU*ease(u,.115,.484);
        }
        if(this.index===3){
          face.scale.multiplyScalar(1+.112*strike);
          face.rotation.z+=.289*rise-.133*strike;
        }
        if(this.index===4){
          const leap=bump(u,.247,.379,.392,.525);
          root.position.y+=.456*leap;
          root.rotation.y=-TAU*ease(u,.224,.583);
        }
        if(this.index===5){
          body.rotation.x-=.303*rise;
          body.position.y+=.359*rise;
        }
      }
      stage.visible=solo;
      for(const part of this.offstage)part.visible=!solo;
      for(const {s,j,a,k,f,thigh,shin,boot} of this.legs){
        const phase=t+(s>0?PI:0)+j*PI;
        const lift=.27*uWalk*pow(max(0,sin(phase)),1.76);
        boot.position.y+=lift;boot.position.z-=.342*uWalk*cos(phase);
        boot.rotation.x=-lift*.81;
        const knee=k.clone();
        knee.z-=.23*uWalk*cos(phase);knee.y+=lift*.47;
        knee.x+=s*(.085*land+.12*fall-.097*rise);
        const hip=a.clone();
        hip.y+=body.position.y-baseHeight;
        if(this.index===5&&j===0&&id==='Attack'){
          hip.y+=.294*rise;
          boot.position.y+=.852*rise;
          boot.position.z+=.431*rise+.169*strike;
          boot.rotation.x-=.491*rise;
          knee.y+=.791*rise;knee.z+=.33*rise;
        }
        segment(thigh,hip,knee);segment(shin,knee,boot.position);
      }
      for(const fn of this.motion)fn(m);
      if(solo)for(const contact of this.contacts)contact(m);
      if(id==='Strike')swing(this.index,root,u);
      if(id==='Escape')escape(this.index,root,u);
    };
    sample('Idle',0);
    return {root,sample,hands:this.hands,bind};
  }
}
