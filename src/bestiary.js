import * as THREE from 'three';
import { inkPreview } from './spark-finish.js';
import { Turntable } from './turntable.js';
import { fieldBook, folio } from './field-book.js';
import { studyMoves, patternDiagram } from './study-patterns.js';
import { rivalKeyFor, loadBossLibrary } from './boss-models.js';
import { fitGuardian, arenaFinish } from './encounter-art.js';
import { animateEnemy } from './arena-monsters.js';
import { animateEncounter, resetGesture } from './encounter-motion.js';
import { elements, elementalImpact, prepareStrike } from './elemental-fx.js';
import { hordeSpell, channel, contactBurst } from './horde-spells.js';
import { SpellField } from './spell-field.js';
import { setText, setHTML } from './i18n.js';
import { SOLOS, soloPose, barTime } from './solo-score.js';
import { SoundWaves } from './solo-fx.js';
import { recitalBounds } from './stage-rig.js';
import { InstrumentTrails } from './instrument-trails.js';

const offStage = new THREE.Vector3(100,0,100);
const origin = {x:0,z:0};

// Depth of the horizontal centre and enclosing radius in GLB units.
// Measured from the skinned Solo and Strike vertices at 60 samples/second.
const nativeFit = {
  morthos: {solo:[1.32,2.51],strike:[1.11,3.05]},
  vulkar:  {solo:[ .08,3.09],strike:[ .14,3.85]},
  nyxara:  {solo:[ .12,2.05],strike:[1.14,2.78]},
  briarok: {solo:[ .61,2.97],strike:[ .81,3.46]},
  fulgra:  {solo:[ .49,3.31],strike:[ .24,4.04]},
  nivor:   {solo:[ .72,3.19],strike:[ .40,4.02]},
};

// Study poses use the actual joints, clips and spell batches. This little
// stage holds no references to live combatants or to the simulation clock.
export class Bestiary extends Turntable {
  constructor(arena,sound) {
    super(arena,.46);
    this.sound=sound;
    this.page=0;
    this.selected=[0,8,14];
    this.ticket=0;
    this.recital=0;
  }
  createModel() {
    super.createModel();
    this.pivot=new THREE.Group();
    this.scene.add(this.pivot);
    this.field=new SpellField(this.pivot);
    this.waves=new SoundWaves(this.pivot);
    this.trails=new InstrumentTrails(this.scene);
    this.objects=new Map();
    this.game={width:1,height:1,enemies:[],bombs:[],player:{...origin,fuse:2.1,capacity:1}};
    this.at=(x,z)=>[x,z];
  }
  mount(root,soft,highQuality,showIntro,practice) {
    this.attach(root,root.querySelector('.fitting-model'),soft,highQuality);
    this.reducedMotion=soft;
    this.quality=highQuality;
    this.canPractice=!!practice;
    root.onclick=e=>{
      const button=e.target.closest('button');
      if (!button) return;
      const d=button.dataset;
      if (d.family!==undefined) this.show(this.selected[d.family]);
      if (d.pageId!==undefined) this.show(Number(d.pageId));
      if (d.spin!==undefined) this.turn(Number(d.spin));
      if (d.pattern) this.technique(this.pattern+Number(d.pattern));
      if ('studySolo' in d) {
        if (!this.moves[this.pattern].solo) this.technique(this.moves.findIndex(m=>m.solo));
        this.demonstrate();
      }
      if ('demo' in d) this.demonstrate();
      if ('studyIntro' in d) {
        if (this.soloMusic) this.technique(this.pattern);
        showIntro(this.entry.stage);
      }
      if ('studyTrial' in d && practice) {
        if (!this.entry.stage) return practice(this.entry.type);
        const skill=this.moves[this.pattern];
        const strike=this.entry.type==='boss' && !!(skill.strike || skill.pursuit);
        practice(this.entry.stage.number-Number(strike),!!skill.solo,strike,!!skill.echo);
      }
    };
    this.show(this.page);
  }
  clear() {
    this.ticket++;
    this.trails?.clear();
    this.actor?.dispose();
    this.skin?.dispose();
    this.puppet?.removeFromParent();
    this.actor=this.puppet=this.skin=this.demo=this.creature=null;
    this.soloMusic=null;
    if (this.waves) this.waves.mesh.visible=false;
    this.objects?.clear();
  }
  show(n) {
    const e=fieldBook[n];
    if (!e) return;
    this.clear();
    this.page=this.selected[e.family]=n;
    this.entry=e;
    if (this.game) this.game.biome=e.stage?.world;
    this.angle=this.goal=this.front;
    const root=this.root;
    root.style.setProperty('--swatch',e.color);
    root.style.setProperty('--world-color',e.color);
    root.style.setProperty('--tint',e.color);
    root.dataset.family=e.family;
    setText(root.querySelector('.study-folio'),folio(n));
    setText(root.querySelector('.study-info small'),e.role);
    setText(root.querySelector('.study-info h3'),e.name);
    this.moves=studyMoves(e);
    this.technique(0);
    setHTML(root.querySelector('.study-portrait'),e.art);
    for (const b of root.querySelectorAll('button[data-family]')) {
      b.setAttribute('aria-pressed',String(Number(b.dataset.family)===e.family));
    }
    for (const b of root.querySelectorAll('[data-page-id]')) {
      const i=Number(b.dataset.pageId);
      b.hidden=fieldBook[i].family!==e.family;
      b.setAttribute('aria-pressed',String(i===n));
    }
    root.querySelector('[data-study-intro]').hidden=!e.stage;
    const trial=root.querySelector('[data-study-trial]');
    trial.hidden=!this.canPractice;
    setText(trial,e.stage?'Treino':'Treinar Frenesi');
    root.querySelector('[data-demo]').disabled=true;
    const soloButton=root.querySelector('[data-study-solo]');
    soloButton.hidden=e.type!=='boss';
    soloButton.disabled=true;
    if (e.type==='boss') {
      setText(soloButton.querySelector('span'),'Solo · '+SOLOS[e.world].bpm+' BPM');
      if (this.sound.musicEnabled) this.sound.solos?.load(e.world);
      if (this.sound.enabled) this.sound.instruments?.load(e.world);
    }
    root.querySelector('[data-demo]').removeAttribute('aria-disabled');
    root.classList.remove('ready');
    if (!this.render) return;
    const ticket=this.ticket;
    if (e.type==='boss' || e.type==='sentinel') {
      const key=rivalKeyFor(e.world,e.type==='sentinel');
      this.ready=loadBossLibrary(this.arena.bossSources,[key]).then(lib=>{
        if (ticket!==this.ticket || !root.isConnected) return;
        this.actor=lib.create(key);
        fitGuardian(this.actor,offStage,true);
        this.display(this.actor.root);
      }).catch(()=>{
        if (ticket===this.ticket && root.isConnected) this.fallback(e);
      });
    } else {
      this.ready=this.arena.horde.ready.then(()=>{
        if (ticket!==this.ticket || !root.isConnected) return;
        this.creature=this.arena.horde.preview(e.type);
        if (!this.creature) return this.fallback(e);
        const puppet=new THREE.Group();
        puppet.add(this.creature.mesh);
        this.display(puppet);
      });
    }
  }
  fallback(e) {
    const puppet=this.arena.makeEnemy(e.type,e.world);
    // The arena's stencil follows the live player. Keep it off the podium.
    if (e.type==='sentinel') {
      for (const part of puppet.children) if (part.material?.isMeshStandardMaterial) {
        if (!this.skin) {
          this.skin=part.material.clone();
          arenaFinish(this.skin,offStage,puppet.userData.accent);
        }
        part.material=this.skin;
      }
    }
    this.display(puppet);
    this.ready=Promise.resolve();
  }
  technique(n) {
    const {moves,root}=this;
    this.trails?.clear();
    const i=this.pattern=(n+moves.length)%moves.length;
    const move=moves[i];
    this.soloMusic=null;
    this.dirty=true;
    this.cue=-1;
    root.querySelector('.study-beats').hidden=!move.solo;
    root.querySelector('[data-study-solo]').setAttribute('aria-pressed','false');
    setText(root.querySelector('[data-demo]'),move.solo?'Tocar solo':'Ver golpe');
    const pages=root.querySelector('.study-pages');
    const grid=root.querySelector('.study-grid');
    pages.hidden=moves.length<2;
    setText(pages.querySelector('b'),(i+1)+' / '+moves.length);
    setText(root.querySelector('.study-info h4'),move.name);
    setText(root.querySelector('.study-info p'),move.tip);
    grid.hidden=!move.cells;
    setHTML(grid,patternDiagram(move));
    root.removeAttribute('data-wave');
    if (this.demo) {
      this.demo=null;
      this.actor?.reset();
      this.dirty=true;
      root.querySelector('[data-demo]').removeAttribute('aria-disabled');
    }
  }
  display(puppet) {
    this.puppet=puppet;
    this.pivot.add(puppet);
    this.rim.color.set(this.entry.color);
    const type=this.entry.type;
    this.entity=this.game.finale={id:1,type,x:0,z:0,champion:type==='sentinel',awake:true};
    this.objects.set(1,puppet);
    if (this.creature) {
      puppet.userData.idle=0;
      this.creature.preview(puppet.userData,this.entity,false,0,true,null);
    }
    else if (!this.actor) {
      inkPreview(puppet);
      animateEnemy(puppet,this.entity,false,0,0,true);
    }
    this.pivot.position.set(0,0,0);
    this.pivot.scale.setScalar(1);
    this.pivot.rotation.y=0;
    this.pivot.updateMatrixWorld(true);
    const box=this.creature?.idleBounds??new THREE.Box3().setFromObject(puppet,true);
    const size=box.getSize(new THREE.Vector3());
    this.fit=Math.min(1.47/box.max.y,2.08/Math.hypot(size.x,size.z)*1.12);
    this.pivot.scale.setScalar(this.fit);
    this.root.classList.add('ready');
    this.root.querySelector('[data-demo]').disabled=false;
    this.root.querySelector('[data-study-solo]').disabled=false;
    this.frame(0,true);
  }
  span(w,h) { return Math.max(1.045,1.21*h/w); }
  demonstrate() {
    if (this.puppet && this.moves[this.pattern].solo) {
      if (this.soloMusic) { this.technique(this.pattern); return; }
      this.soloMusic={id:'book-'+(++this.recital),world:this.entry.world,time:0};
      this.root.querySelector('[data-study-solo]').setAttribute('aria-pressed','true');
      setText(this.root.querySelector('[data-demo]'),'Parar solo');
      return;
    }
    if (!this.puppet || this.demo) return;
    const {world,type}=this.entry;
    const duration=world?1.23:type==='weaver'||type==='spore'?1.8:type==='oracle'?1.1:.91;
    const target={x:.51,z:.55};
    const move={duration,timer:duration,target,source:{...origin,tipo:type},cells:[target]};
    if (world) {
      const mini=type==='sentinel';
      move.champion=mini;
      // The podium is smaller than the arena. Keep the footprint intact
      // and shrink the individual shards instead of substituting a ring.
      const skill=this.moves[this.pattern];
      const local=({x,z})=>({x:x-5,z:z-5});
      move.cells=skill.cells.map(local);
      move.after=skill.after?.map(local);
      if (skill.echo) move.reply=180/SOLOS[world].bpm;
      const radius=Math.max(1,...[...move.cells,...move.after||[]].map(c=>Math.hypot(c.x,c.z)));
      move.spread=Math.min(1,(mini?1.62:2.32)/radius);
      if (skill.strike) move.strike=true;
      else move.slam={kind:elements[world].kind,from:origin,to:origin,jump:!!skill.pursuit,
        flight:skill.pursuit ? .77 : .58,height:mini ? 1.31 : skill.pursuit ? .81 : .34};
      this.actor?.prepare(duration,!!skill.signature,!!skill.strike,skill.pursuit?'Leap':null);
      this.root.dataset.wave='windup';
    }
    this.demo=move;
    if (move.strike) this.sound.play('warning',{move:'touch',world,strike:true});
    else this.sound.play(type==='oracle'?'enemyMend':'enemyCast',{world,entityType:type,champion:!!world});
    this.root.querySelector('[data-demo]').setAttribute('aria-disabled','true');
  }
  playSolo(dt) {
    const {world,stage}=this.entry, duration=barTime(world);
    const song=this.soloMusic, skill=this.moves[this.pattern];
    if (song && (song.time+=dt)>=duration*4) this.technique(this.pattern);
    const time=this.soloMusic?.time ?? .57;
    const pose=soloPose(world,time);
    const bar=pose.bar;
    if (this.cue!==bar) {
      this.cue=bar;
      setHTML(this.root.querySelector('.study-grid'),patternDiagram({cells:skill.sequence[bar]}));
      const meter=this.root.querySelector('.study-beats');
      for(const [j,node] of [...meter.children].entries()) node.classList.toggle('current',j===bar);
    }
    const {actor,pivot}=this;
    let scale=Math.min(this.fit,1.34/(actor?.root.userData.labelHeight || 4));
    if (actor) {
      const legacy=recitalBounds[actor.key];
      const [depth,radius]=actor.native?nativeFit[actor.key].solo:[legacy.depth,legacy.radius];
      const unit=actor.root.scale.x*actor.model.scale.x;
      scale=Math.min(scale,(this.camera.right-.035)/(unit*radius));
      // The front lip of Fulgra's decks sits below her feet in projection.
      pivot.position.set(-Math.sin(this.angle)*depth*unit*scale,actor.key==='fulgra'?.083:0,0);
    }
    pivot.scale.setScalar(scale);
    this.field.group.scale.set(1,1,1);
    this.game.stage=stage;
    if (this.actor) {
      resetGesture(this.actor);
      this.actor.update(this.soft?0:dt,{solo:pose,reducedMotion:this.soft});
    }
    this.waves.frame(this.field,this,this.soloMusic && {
      solo:{world,bar},source:origin,origin,timer:duration*(bar+1)-time,duration,
    });
    this.field.end();
    this.render.render(this.scene,this.camera);
  }
  frame(dt,force=false) {
    if (!this.puppet || !this.begin(dt,force || !!this.demo || !!this.soloMusic)) return;
    const {puppet,actor,entity,field,entry,demo}=this;
    const {type,world}=entry;
    field.begin(this.game);
    this.pivot.rotation.y=this.angle;
    if (this.moves[this.pattern].solo) { this.playSolo(dt); return; }
    this.pivot.position.set(0,0,0);
    this.waves.mesh.visible=false;
    if (demo) {
      const prev=demo.timer;
      demo.timer-=dt;
      if (prev>0 && demo.timer<=0) {
        actor?.impact();
        if (world) {
          puppet.userData.touchdown=.42;
          this.root.dataset.wave=demo.response?'second':'first';
          this.sound.play(demo.strike?'instrumentHit':'slamLanded',{world,kind:elements[world].kind,response:demo.response});
          if (demo.reply) {
            const duration=demo.reply;
            // Keep the first impact on the floor while the actor winds up
            // the response. The field book uses the same three-beat gap.
            demo.first=demo.cells;
            demo.cells=demo.after;
            demo.after=null;
            demo.slam={...demo.slam,jump:false,height:.32,flight:.43};
            demo.response=true;
            demo.reply=null;
            demo.duration=duration;
            demo.timer+=duration;
            actor?.prepare(duration,false,false,'Echo');
            this.sound.play('warning',{world,response:true});
          }
        } else {
          puppet.userData.strike=.44;
          this.sound.play(type==='weaver'?'webBurst':type==='oracle'?'enemyHeal':type==='ember'?'enemyCharge':'enemyExplosion',{entityType:type});
        }
      }
    }
    const cast=demo?.timer>0, release=demo && !cast, timer=cast?demo.timer:0;
    // Leave room above the plinth for the joints and for the top of a
    // projectile's arc. The feet stay pinned and the arena is unaffected.
    const pose=demo && !this.soft ? THREE.MathUtils.smoothstep(
      Math.min(demo.duration-demo.timer,demo.timer+.86),0,.38) : 0;
    const margin=type==='sentinel' ? .21 : demo?.slam?.jump ? .23 :
      type==='boss' ? .092 : type==='ember' ? .23 : .16;
    let scale=this.fit*(1-margin*pose);
    if (demo?.strike && actor?.native && (cast || demo.timer>-.6)) {
      const [depth,radius]=nativeFit[actor.key].strike;
      const unit=actor.root.scale.x*actor.model.scale.x;
      scale=Math.min(scale,(this.camera.right-.05)/(unit*radius));
      this.pivot.position.set(-Math.sin(this.angle)*depth*unit*scale,.048,0);
    }
    this.pivot.scale.setScalar(scale);
    field.group.scale.y=type==='spore'?.54:type==='weaver'||type==='wisp'?.75:1;
    field.group.scale.x=field.group.scale.z=type==='weaver'?.76:1;
    if (actor) {
      resetGesture(actor);
      actor.update(this.soft && !demo?0:dt,{casting:cast,castTimer:timer,reducedMotion:this.soft});
    } else {
      Object.assign(entity,{intent:cast?'cast':'idle', castTimer:timer,
        mending:type==='oracle'?timer:0, windup:type==='ember'?timer:0,
        chargeSteps:type==='ember' && release?1:0,chargeDir:[0,1],awake:!cast});
      if (this.creature) this.creature.preview(puppet.userData,entity,!!release,dt,this.soft,cast?demo:null);
      else animateEnemy(puppet,entity,!!release,this.time,dt,this.soft);
    }
    if (world) {
      const move=cast?demo:null;
      animateEncounter(this,puppet,entity,move,dt);
      if (cast) prepareStrike(field,this,demo,elements[world]);
      if (cast && demo.first && !this.soft) {
        field.group.scale.x=field.group.scale.z=demo.spread;
        elementalImpact(field,demo.first,elements[world],demo.duration-demo.timer,this.quality,3);
      }
      if (release) {
        const second=demo.after && demo.timer<=-.42;
        if (second && this.root.dataset.wave!=='second') this.root.dataset.wave='second';
        if (!this.soft) {
          field.group.scale.x=field.group.scale.z=demo.spread;
          const age=-demo.timer-(second ? .42 : 0);
          elementalImpact(field,second ? demo.after : demo.cells,elements[world],age,this.quality,3);
        }
      }
    } else if (cast) {
      channel(field,this,entity);
      hordeSpell(field,demo,this.soft);
    } else if (release && !this.soft) {
      if (type==='spore' || type==='wisp') {
        const theme=type==='spore'?elements.garden:elements.abyss;
        field.group.scale.y=.42;
        elementalImpact(field,demo.cells,theme,-demo.timer,true,1);
      } else {
        field.group.scale.setScalar(type==='beetle'?1.08:.81);
        contactBurst(field,type,0,0,-demo.timer);
      }
    }
    this.trails.frame(this,demo?.strike ? actor : null,null,dt);
    if (demo && demo.timer <= (demo.after ? -1.19 : -.87)) {
      this.demo=null;
      this.root.removeAttribute('data-wave');
      this.root.querySelector('[data-demo]').removeAttribute('aria-disabled');
      this.dirty=true;
    }
    field.end();
    this.render.render(this.scene,this.camera);
  }
}
