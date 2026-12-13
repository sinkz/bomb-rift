// All distances below are in units of one small visitor's height. The floor
// stays at zero as the native animation bends the knees or lifts a hand.
const tau=Math.PI*2;
const clamp=n=>Math.min(1,Math.max(0,n));
function glow(c,x,y,r,tint,amount) {
  c.save();
  c.globalAlpha*=amount;
  const bloom=c.createRadialGradient(x,y,0,x,y,r);
  bloom.addColorStop(0,tint);bloom.addColorStop(1,tint+'00');
  c.fillStyle=bloom;c.fillRect(x-r,y-r,r*2,r*2);
  c.restore();
}
function spark(c,x,y,r,tint) {
  c.fillStyle=tint;
  c.beginPath();
  c.moveTo(x-r,y);c.lineTo(x-r*.21,y-r*.24);c.lineTo(x,y-1.45*r);
  c.lineTo(x+r*.21,y-r*.24);c.lineTo(x+r,y);c.lineTo(x,y+r*.33);
  c.closePath();c.fill();
}
function ripple(c,x,y,r,tint,amount,squash=.38) {
  c.save();c.globalAlpha*=amount;c.strokeStyle=tint;c.lineWidth=.018;
  c.beginPath();c.ellipse(x,y,r,r*squash,0,0,tau);c.stroke();
  c.restore();
}
function petals(c,age,tint) {
  for(let i=0;i<3;i++){
    const u=clamp((age-.63-i*.32)*2.8);
    if(!u) break;
    const x=.15+.21*i, y=-.12*u+.045*Math.sin(i*4);
    c.save();c.translate(x,y);c.scale(u,u);
    glow(c,0,0,.23,tint,.62);
    c.fillStyle=i===1?'#fffdd1':tint;
    c.rotate(age*.25+i*2);
    for(let n=0;n<5;n++){
      c.rotate(tau/5);c.beginPath();c.ellipse(0,.052,.031,.053,0,0,tau);c.fill();
    }
    c.fillStyle='#ffb03a';c.beginPath();c.arc(0,0,.034,0,tau);c.fill();
    c.restore();
  }
}
function interaction(c,f,w,h) {
  const {handX:x,handY:y,age:a,pose,tint}=f;
  const gain=clamp(a/.48)*clamp((f.duration-a)/.44)*f.weight;
  if(!gain)return;
  c.save();c.globalAlpha*=gain;
  if(pose==='warm' || pose==='signal') {
    const fire=pose==='warm',gate=f.route==='gate';
    const dx=((fire?38:gate?73.65:43.6)-f.x)*w/100;
    const dy=((fire?50.8:gate?38.8:53.4)-f.y)*h/100;
    const color=fire?'#ffbd50':gate?'#60fcff':'#ffdf77';
    const phase=(a*1.18)%1;
    if(!fire) ripple(c,dx,dy,.13+phase*(gate?.94:.52),color,(1-phase)*.95,gate?1.13:.49);
    glow(c,dx,dy,gate?1:.68,color,.21+phase*.4);
    glow(c,x,y,.27,color,.59);
    for(let i=0;i<10;i++){
      const u=(phase+i*.103)%1,v=fire?1-u:u;
      const lift=Math.sin(Math.PI*v),s=Math.sin(i*3.7);
      const px=x+(dx-x)*v+lift*.14*s;
      const py=y+(dy-y)*v-lift*(.25+.23*s);
      spark(c,px,py,(i%3===0?.071:.036)*lift,i%2?color:'#fff8cc');
    }
  }else if(pose==='flowers') petals(c,a,tint);
  else if(pose==='smith'){
    const hit=(a+.05)%.85/.85;
    if(hit<.58){
      const t=hit/.58;
      glow(c,x,y,.42,'#ffa339',.86*(1-t));
      for(let i=0;i<9;i++)spark(c,x+.54*t*Math.sin(i*5),y+t*(1.12*t-1.38-.43*Math.cos(i)),.055*(1-t),'#ffe989');
    }
  }else if(f.greeting){
    const u=clamp((a-.19)/1.43);
    ripple(c,0,0,.3+u*.52,tint,1-u);
    for(let i=0;i<9;i++){
      const k=i*2.4+a;
      spark(c,Math.cos(k)*(.25+u*.5),-.6+.45*Math.sin(k)-u*.49,.06*Math.sin(u*Math.PI),'#fff4a6');
    }
  }
  c.restore();
}

export function drawSpirit(c,source,sx,sy,sw,sh,cell,f,time,w,h,soft) {
  const s=c.canvas.height/4;
  c.setTransform(s,0,0,s,2*s,3*s);
  c.globalCompositeOperation='source-over';
  c.clearRect(-2,-3,6,4);
  const {tint}=f;
  const float=soft||f.walk?0:.024*Math.sin(time*3.2);
  const extent=cell/1.71;
  // Leave the dark visor readable on a bright fire. Fade the feet instead
  // of making the entire body transparent or hue-rotating the real costume.
  c.globalAlpha=f.opacity*(f.greeting?.99:.93);
  c.drawImage(source,sx,sy,sw,sh,-extent/2,-(cell/2+.808)/1.71+float,extent,extent);
  const mist=c.createLinearGradient(0,-.56,0,.03);
  mist.addColorStop(0,'#fff');mist.addColorStop(.62,'#ffffffaf');mist.addColorStop(1,'#ffffff12');
  c.globalCompositeOperation='destination-in';c.globalAlpha=1;c.fillStyle=mist;c.fillRect(-2,-3,4,4);
  c.globalCompositeOperation='destination-over';c.globalAlpha=f.opacity;
  glow(c,0,-.58,.63,'#06092d',.68);
  glow(c,0,-.54,.84,tint,f.greeting?.72:.42);
  c.save();c.scale(1,.29);glow(c,0,0,.68,tint,.67);c.restore();
  if(!soft) {
    if (f.arrival<1) {
      const k=f.arrival;
      ripple(c,0,-.05,.18+.69*k,'#c5ffff',1-k);
      for (let i=0;i<10;i++) {
        const a=i*2.4+3.14*k;
        spark(c,Math.sin(a)*(.58-.4*k),-.08-k*(.77+.56*Math.cos(i)**2),.06*Math.sin(Math.PI*k),i%2?tint:'#fffbd5');
      }
    }
    const tail=f.walk?-f.direction:0;
    for(let i=0;i<9;i++){
      const u=(time*.79+i*.314)%1, life=Math.sin(Math.PI*u);
      const x=.34*Math.sin(i*2.41+u*.86)+tail*.59*u;
      const y=-.08-u*(.4+.52*Math.cos(i)**2);
      spark(c,x,y,(i%3===0?.047:.026)*life,i%3===1?tint:'#d9ffff');
    }
    if(f.walk)ripple(c,tail*.15,-.015,.14+(time*2.6%1)*.27,tint,.49*(1-time*2.6%1));
  }
  c.globalCompositeOperation='source-over';
  // A curl of vapour detaches from the feet as the scarf moves past.
  if (!soft) {
    c.save();c.strokeStyle=tint;c.lineCap='round';
    for(let i=0;i<2;i++) {
      const u=(time*.89+.5*i)%1;
      c.globalAlpha=f.opacity*.65*Math.sin(u*Math.PI);
      c.lineWidth=.029*(1-u)+.008;
      c.beginPath();
      c.ellipse((f.walk?-f.direction:.2)*.27*u,-.05-u*.21,.18+u*.22,.044+u*.043,.07*Math.sin(time*3),u*tau,u*tau+3.96);
      c.stroke();
    }
    c.restore();
  }
  interaction(c,f,w,h);
  c.globalAlpha=1;
}
