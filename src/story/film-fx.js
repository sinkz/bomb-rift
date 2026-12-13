// Foreground effects in camera space. A deterministic clock lets a player
// step backwards into a cue without leaving orphaned particles on the cut.
const tau=Math.PI*2;
const fract=x=>x-Math.floor(x);
const rand=n=>fract(Math.sin(n*12.9898+75.1)*43758.54);
const warm=['#ffb034','#ff8755','#ffe2a7'];
const cool=['#80efff','#53c9ff','#e7faff'];
const flower=['#80ffe9','#ffca42','#fff1a8'];
const focuses={
  tower:[.343,.385], fracture:[.583,.284], pulse:[.58,.68], mirror:[.585,.471],
  zero:[.48,.338], lastnote:[.55,.71], duet:[.507,.46], embers:[.473,.694],
  ruins:[.354,.41], forge:[.337,.385], storm:[.575,.366], frost:[.635,.416],
  garden:[.508,.676], abyss:[.35,.361], dawn:[.515,.365], quiet:[.632,.463],
  third:[.496,.654],
};

export class FilmFX {
  constructor(canvas,soft,high) {
    this.canvas=canvas;
    this.ctx=canvas.getContext('2d');
    this.soft=soft;
    this.high=high;
  }
  draw(time,cue,model) {
    const {canvas,ctx:c}=this;
    if (!c || this.soft) return;
    const d=Math.min(this.high?1.35:1,1400/(canvas.clientWidth||1));
    const w=Math.round(canvas.clientWidth*d), h=Math.round(canvas.clientHeight*d);
    if (!w || !h) return;
    if (canvas.width!==w || canvas.height!==h) { canvas.width=w;canvas.height=h; }
    c.clearRect(0,0,w,h);
    const {fx,art}=cue;
    const [cx,cy]=focuses[art]||[.5,.435];
    const dx=model ? .5*w : w*cx, dy=model ? .43*h : h*cy;
    const size=Math.min(w,h*1.6);
    const lit=fx==='fire'||fx==='sun'||fx==='bell'||fx==='dust';
    const petals=fx==='bloom';
    const palette=petals?flower:lit?warm:cool;
    const flash=fx==='rift'||fx==='crack'||fx==='break';
    const inbound=fx==='rewind'||fx==='eclipse';
    const pulse=fx==='knock'||fx==='answer'||fx==='bell';
    const falling=fx==='snow'||fx==='rain'||petals;
    c.save();
    c.globalCompositeOperation='lighter';
    if (pulse || flash || inbound || fx==='seal') {
      const beats=pulse?[.11,.39,...(fx==='answer'?[1.1]:[])]:flash?[fx==='break'?.96:.02]:[0,.54,1.33,2.42];
      for (const b of beats) {
        const progress=(time-b)/(flash?1.25:1.05);
        if(progress<0 || progress>=1) continue;
        const p=inbound?1-progress:progress;
        const sizeFactor=flash ? .88 : b>1 ? .388 : .247;
        const r=size*.016 + size*sizeFactor*(1-(1-p)**2);
        c.globalAlpha=(1-progress)**1.4*.73;
        c.strokeStyle=fx==='bell'?'#ffbe5e':inbound?'#dc69ff':'#85faff';
        c.lineWidth=1+(1-progress)*size*.004;
        c.beginPath();c.ellipse(dx,dy,r,r*(flash?.463:.88),-.07,0,tau);c.stroke();
        const glow=c.createRadialGradient(dx,dy,0,dx,dy,r);
        glow.addColorStop(0,'#affaffaa');
        glow.addColorStop(.7,'#3768ff00');
        glow.addColorStop(.965,'#44e5ff40');
        glow.addColorStop(1,'#0464ff00');
        c.fillStyle=glow;
        c.fillRect(dx-r,dy-r,2*r,2*r);
      }
    }
    const count=this.high?104:48;
    for(let i=0;i<count;i++) {
      const a=rand(i),b=rand(i+183),s=rand(i+274);
      const life=fract(time*(.16+s*.21)+b);
      const k=size*(.00095+.0022*s*s);
      c.globalAlpha=Math.sin(life*Math.PI)*(.38+.53*b);
      c.fillStyle=c.strokeStyle=palette[i%3];
      if(flash || inbound) {
        const t=inbound?1-life:(time-(fx==='break'?1:.06)-s*.32);
        if (t<0 || t>2.78) continue;
        const angle=a*tau, speed=size*(.09+b*.65);
        const x=dx+Math.cos(angle)*speed*t,y=dy+Math.sin(angle)*speed*t*.65+(inbound?0:t*t*size*.166);
        c.globalAlpha=Math.min(.83,inbound?1-Math.abs(.5-life)*1.8:1-t/2.78);
        c.lineWidth=k*.56;
        c.beginPath();c.moveTo(x,y);
        c.lineTo(x+Math.cos(angle)*k*(4+b*9),y+Math.sin(angle)*k*4);
        c.stroke();
        continue;
      }
      if(fx==='rain') {
        c.lineWidth=.56+s;
        const x=a*w-life*w*.058,y=fract(time*(1.3+s)+b)*h;
        c.globalAlpha*=.38;
        c.beginPath();c.moveTo(x,y);c.lineTo(x-k*1.2,y+8*k);c.stroke();
        continue;
      }
      const fire=fx==='fire' && !model;
      const x=(fire?dx+(a-.5)*w*(.111+life*.21):w*a)+size*.018*Math.sin(time*1.15+a*23+life*4);
      const y=fire?dy-h*(.02+.59*life):falling?h*life:h*(1-life);
      if (petals && i%2) {
        c.globalCompositeOperation='source-over';
        c.beginPath();c.ellipse(x,y,2.48*k,k*(.65+.38*Math.cos(time*2+a*39)),time*.97+b*9,0,tau);c.fill();
        c.globalCompositeOperation='lighter';
      } else {
        c.fillRect(x,y,k,fx==='fire'?k*1.6:k);
        c.globalAlpha*=.15;
        c.fillRect(x-k,y-k,3*k,3*k);
      }
    }
    c.restore();
  }
}
