const rad=Math.PI/180;
const bound=(a,lo,hi)=>Math.max(lo,Math.min(hi,a));
export function cameraControls(boxes,buttons,layout,changed,notify){
  const {turn,quarter,closer,further,hands,reset}=buttons;
  const initial={zoom:1,dx:0,dy:0,pitch:9*rad,yaw:-11*rad,hand:-1,spin:false};
  const state={...initial};
  function refresh(){
    turn.setAttribute('aria-pressed',state.spin);
    hands.setAttribute('aria-pressed',state.hand>=0);
    if(state.hand<0)delete hands.dataset.hand;
    else hands.dataset.hand=String(state.hand+1);
    const label=['Inspecionar mãos','Ver a segunda mão','Ver o corpo inteiro'][state.hand+1];
    hands.dataset.hint=label+' · H';
    hands.setAttribute('aria-label',label);
    changed();
  }
  function zoom(factor){
    state.zoom=bound(state.zoom*factor,.56,7);refresh();
  }
  turn.onclick=()=>{state.spin=!state.spin;refresh();};
  quarter.onclick=()=>{
    state.spin=false;
    state.yaw=(Math.floor((state.yaw+30*rad)/(90*rad))+1)*90*rad;
    state.pitch=0;refresh();
  };
  closer.onclick=()=>zoom(1.22);
  further.onclick=()=>zoom(1/1.22);
  hands.onclick=()=>{
    state.hand=(state.hand+2)%3-1;
    state.dx=state.dy=0;state.zoom=1;
    state.pitch=(state.hand===-1?9:21)*rad;
    state.yaw=state.hand<0?initial.yaw:state.hand===0?-42*rad:42*rad;
    state.spin=false;
    notify(state.hand===-1?'Corpo inteiro':'Mão '+(state.hand+1)+' de 2');
    refresh();
  };
  reset.onclick=()=>{Object.assign(state,initial);refresh();};
  boxes.forEach((box,i)=>{
    const pointers=new Map();
    const actions=target=>target.closest('button, select, label, .actions');
    let prev,distance;
    function measure(){
      const [a,b]=pointers.values();
      if(!a)return;
      distance=b?Math.hypot(a.x-b.x,a.y-b.y):0;
      prev=b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2}:a;
    }
    box.addEventListener('pointerdown',e=>{
      if(actions(e.target)||pointers.size>=2)return;
      box.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      box.classList.add('dragging');
      state.spin=false;refresh();measure();
    });
    box.addEventListener('pointermove',e=>{
      if(!pointers.has(e.pointerId))return;
      const old=prev,d=distance;
      pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      measure();
      const dx=prev.x-old.x,dy=prev.y-old.y;
      if(pointers.size===2||(e.buttons&6)||e.shiftKey){
        if(d>3)zoom(distance/d);
        state.dx=bound(state.dx-dx/box.clientWidth,-1.8,1.8);
        state.dy=bound(state.dy+dy/box.clientHeight,-1.8,1.8);
      }else{
        state.yaw-=dx*5.8/Math.max(280,Math.min(box.clientWidth,box.clientHeight*1.2));
        state.pitch=bound(state.pitch+dy*.008,-84*rad,87*rad);
      }
      changed();
    });
    box.addEventListener('lostpointercapture',e=>{
      pointers.delete(e.pointerId);
      if(!pointers.size)box.classList.remove('dragging');
      measure();
    });
    box.addEventListener('dblclick',e=>{if(!actions(e.target))layout(i);});
    box.addEventListener('wheel',e=>{
      if(actions(e.target))return;
      e.preventDefault();
      zoom(Math.exp(-bound(e.deltaY*(e.deltaMode===1?16:1)*.00145,-.5,.5)));
    },{passive:false});
    box.oncontextmenu=e=>{if(!actions(e.target))e.preventDefault();};
  });
  return {
    state,
    advance(dt){if(state.spin)state.yaw+=dt*Math.PI/6;},
    mode(solo){
      hands.disabled=!solo;
      if(!solo&&state.hand>=0)reset.click();
      refresh();
    }
  };
}
