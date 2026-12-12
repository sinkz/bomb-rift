// Coordinates are CSS pixels relative to the same canvas as projectWorld.
// Root each caption close to the hit. Adjacent lanes are only a fallback
// when the first one covers a face, a health bar or another announcement.
export class CaptionLanes {
  constructor(width,height,top,bottom) {
    this.width=width;
    this.height=height;
    this.top=Math.max(4,Math.min(top,height*.31));
    this.bottom=Math.max(height*.68,height-bottom);
    this.boxes=[];
  }
  reserve(x,y,w,h) {
    this.boxes.push({left:x-w/2-3,right:x+w/2+3,top:y-h-3,bottom:y+3});
  }
  free(x,y,w,h) {
    if (x-w/2<3 || x+w/2>this.width-3 || y-h<this.top || y>this.bottom) return false;
    for (const b of this.boxes)
      if (x+w/2>b.left && x-w/2<b.right && y>b.top && y-h<b.bottom) return false;
    return true;
  }
  // Enemy tags must stay attached. Drop words before moving a tag far
  // enough for it to look like it belongs to the next monster.
  status(x,y,w,h) {
    if (this.free(x,y,w,h)) {
      this.reserve(x,y,w,h);
      return {x,y};
    }
    for (const rise of [0,12,24]) if (this.free(x,y-rise,26,18)) {
      this.reserve(x,y-rise,26,18);
      return {x,y:y-rise,compact:true};
    }
    return null;
  }
  hit(x,y,w,h,keep,important=false) {
    if (!important && (x < -16 || x > this.width+16 || y < -16 || y > this.height+16)) return null;
    const margin=w/2+5;
    const startX=Math.min(this.width-margin,Math.max(margin,x));
    const startY=Math.min(this.bottom,Math.max(this.top+h,y));
    let best=Infinity,result=null;
    // Find the nearest free rectangle. Bias towards the previous lane to
    // avoid horizontal jumps when numbers are separated by just one pixel.
    for (let lane=0;lane<25;lane++) {
      const offset=[0,1,-1,2,-2][lane%5];
      const row=[0,1,2,-1,-2][Math.floor(lane/5)];
      const px=startX+offset*(w*.5+24),py=startY-row*(h+5);
      const cost=Math.abs(px-startX)*.92+Math.abs(py-startY)-(lane===keep?19:0);
      if (cost>=best || !this.free(px,py,w,h)) continue;
      result={x:px,y:py,lane};
      best=cost;
      if (cost<=0) break;
    }
    // A cluster of simultaneous chain hits can occupy every lane. Keep
    // direct player feedback and drop duplicates before covering the hero.
    if (!result && !important) return null;
    result ??= {x:startX,y:startY,lane:0};
    this.reserve(result.x,result.y,w,h);
    return result;
  }
}

const symbols={ember:'➤',oracle:'✚',wisp:'◈',weaver:'✦',spore:'✦',mimic:'!'};
const chants={wisp:'◈ ORBE DA MARÉ',weaver:'✦ TEIA',spore:'✦ ESPOROS',sentinel:'✦ ABALO'};

export function hordeCaption(enemy,warnings) {
  const kind=enemy.type;
  if (enemy.mending>0) return ['✦ CURANDO A HORDA',symbols.oracle,'aid'];
  if (enemy.windup>0) return ['⚠ INVESTIDA',symbols.ember,'rush'];
  if (enemy.intent==='ambush') return ['⚠ EMBOSCADA','!','rush'];
  if (warnings.some(w=>w.caster===enemy.id)) return [chants[kind]||'✦ CONJURANDO',symbols[kind]||'✦','spell'];
  if (enemy.frozen>0) return ['❄ CONGELADO','❄','frozen'];
  if (enemy.slow>0) return ['❄ LENTO','❄','cold'];
  if (kind==='sentinel') return ['◆ SENTINELA','◆','rare'];
  if (enemy.intent==='evade') return ['↗','↗','evade'];
  if (enemy.hp<enemy.maxHp) return ['','','wounded'];
}
