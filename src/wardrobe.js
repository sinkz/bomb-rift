import { Turntable } from './turntable.js';
import { inkPreview } from './spark-finish.js';
import { animateSpark } from './arena-actors.js';
import { installSpark } from './spark-model.js';
import { crestFor } from './crests.js';
import { GEAR, OUTFITS } from './legacy.js';
import { rpgArt } from './rpg-art.js';
import { setAttr, setHTML, setText } from './i18n.js';


const itemById=id=>GEAR.find(item=>item.id===id);

export class Wardrobe extends Turntable {
  createModel() {
    super.createModel();
    this.hero=this.arena.makePlayer();
    this.scene.add(this.hero);
    const {body,eyes,native}=this.hero.userData.pose;
    if(!native) {
      this.arena.heroReady?.then(()=>{
        if (!this.arena.heroAsset) { inkPreview(body,eyes);return; }
        installSpark(this.hero,this.arena.heroAsset);
        this.dirty=true;
        this.frame(0,true);
      });
    }
  }
  mount(root,meta,tryId,soft,highQuality) {
    if (!root) return;
    this.attach(root,root.querySelector('.fitting-model'),soft,highQuality);
    this.meta=meta;
    this.model={active:false, player:{
      outfit:meta.outfit, crest:meta.crest, equipment:{...meta.loadout}, step:.19, facing:[0,1],
    }};
    this.dye(meta.outfit);
    if (root.querySelector('[data-rack="crests"][aria-pressed=true]')) this.crest(meta.crest,true);
    if (tryId) this.tryOn(tryId,true);
    root.onclick=event=>{
      const button=event.target.closest('button');
      if (!button) return;
      const d=button.dataset;
      if (d.dye) this.dye(d.dye);
      if (d.crest) this.crest(d.crest);
      if (d.spin!==undefined) this.turn(Number(d.spin));
      if (d.trySlot) {
        const list=GEAR.filter(g=>g.slot===d.trySlot);
        const at=list.findIndex(g=>g.id===this.model.player.equipment[d.trySlot]);
        this.tryOn(list[(at+1)%list.length].id);
      }
      if ('fitReset' in d) {
        for (const id of Object.values(this.meta.loadout)) this.tryOn(id);
        this.turn(0);
      }
      this.frame(0,true);
    };
    this.frame(0,true);
  }
  crest(id,initial=false) {
    const c=crestFor(id);
    if (!c) return;
    this.model.player.crest=id;
    this.root.style.setProperty('--swatch',c.color);
    this.root.style.setProperty('--tint',c.color);
    for (const b of this.root.querySelectorAll('[data-crest]')) b.setAttribute('aria-pressed',String(b.dataset.crest===id));
    for (const b of this.root.querySelectorAll('[data-crest-info]')) b.hidden=b.dataset.crestInfo!==id;
    if (!initial) {
      this.goal=-.73;
      this.action={kind:'salute',age:0,duration:1.22};
    }
    this.dirty=true;
  }
  dye(id) {
    const o=OUTFITS.find(entry=>entry.id===id);
    if (!o) return;
    this.model.player.outfit=id;
    this.root.style.setProperty('--swatch',o.color);
    this.root.style.setProperty('--tint',o.light);
    if (!this.render) this.host.replaceChildren(this.root.querySelector('[data-details="'+id+'"] img').cloneNode());
    for (const b of this.root.querySelectorAll('[data-dye]')) b.setAttribute('aria-pressed',String(b.dataset.dye===id));
    for (const b of this.root.querySelectorAll('[data-details]')) b.hidden=b.dataset.details!==id;
    // A smaller hop keeps the antenna clear of the top of the podium.
    this.action={kind:'skill',age:0,duration:.38,lift:.095};
    this.dirty=true;
  }
  tryOn(id,instant=false) {
    const {model,root,meta}=this, item=itemById(id);
    if (!item) return;
    const {slot}=item;
    model.player.equipment={...model.player.equipment,[slot]:id};
    const button=root.querySelector('[data-try-slot="'+slot+'"]');
    setHTML(button,rpgArt(id)+'<span>'+item.name+'</span>');
    setAttr(button,'title',item.name);
    button.classList.toggle('trying',meta.loadout[slot]!==id);
    const trying=root.querySelector('.trying');
    root.querySelector('[data-fit-reset]').hidden=!trying;
    setText(root.querySelector('.try-info span'),trying?'Prévia sem custo. Equipe as peças na loja.':'Toque nas peças para provar sem gastar.');
    this.goal=slot==='core'?2.72:slot==='charm'?-.06:-.77;
    if (instant) this.angle=this.goal;
    this.dirty=true;
  }
  frame(dt,force=false) {
    if (!this.begin(dt,force)) return;
    if (this.action) this.action.age+=dt;
    const pose=this.hero.userData.pose;
    animateSpark(this.hero,this.model,this.action,this.time,dt,this.soft);
    this.hero.rotation.y=this.angle;
    // The turntable is viewed almost head-on. Keep the visor aimed at it.
    pose.head.rotation.x+=.19;
    pose.ring.visible=false;
    this.render.render(this.scene,this.camera);
  }
}
