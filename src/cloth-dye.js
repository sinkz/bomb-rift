import { OUTFITS } from './legacy.js';

const original = new URL('./assets/overdrive/spark.webp',import.meta.url).href;
const outfits = new Map(OUTFITS.map(o=>[o.id,o]));
const portraits = new Map([['ember',original]]);
const pending = new Set();
let artwork;

// Coordinates are relative to the cropped, visible sprite, NOT the sheet.
// Each stencil excludes the visor, antenna, buckle, hand props and belt even
// when their bright orange pixels match the jacket. Never tint a whole layer.
export function clothAt(sheet,index,x,y) {
  if (sheet==='portrait') {
    return y>.84 && (x<.30 && y>.865 || x>.68 && y>.836);
  }
  if (sheet==='walk') {
    if (y>.645 && y<.784 && (x<.181 || x>.778)) return false;
    if (index>=4) {
      if (y<.562 && (y<.517 || x>.23 && x<.72)) return false;
      return !(y>.664 && y<.742 && x>.15 && x<.79);
    }
    if (y<.60 && (y<.54 || x>.22 && x<.7)) return false;
    return !(x>.16 && x<.78 && y>.696 && y<.769 || x>.38 && x<.59 && y>.658 && y<.793);
  }
  if (sheet==='activities') {
    if (index===7) return y>.604 && (x<.36 || x>.50 || y>.784);
    if (index===5 || index===6) {
      if (x>.64 || y<.515 || x>.432 && y<.695) return false;
      return !(y>.659 && y<.732 && x<.5 || y>.668 && y<.76 && x>.265 && x<.385);
    }
    return (y>.583 || y>.535 && (x<.23 || x>.69)) && !(y>.649 && y<.798 && (x<.187 || x>.743) || y>.699 && y<.784 && x>.16 && x<.73 || y>.65 && y<.81 && x>.334 && x<.526);
  }
  if (sheet==='life') {
    if (index<2) return x>.503 && x<.798 && y>.56 && y>1.53-1.56*x;
    if (index<4) return y>.804 || y>.57 && y<.664 && x<.27;
    if (index<6) return y>.544 && x<.694 &&
      !(y<.58 && x>.21 && x<.574 || y>.64 && y<.803 && (x<.205 || x>.674) || y>.66 && y<.775 && x>.16 && x<.6 || x>.2 && x<.32 && y<.813);
  }
  return false;
}

const channel = hex => [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const clamp = v=>Math.max(0,Math.min(1,v));

export function dyeCloth(pixels, sheet, index, id) {
  const outfit=outfits.get(id);
  if (!outfit || id==='ember') return pixels;
  const {width,height,data}=pixels;
  const target=channel(outfit.color), light=channel(outfit.light);
  for (let y=0;y<height;y++) for (let x=0;x<width;x++) {
    const p=4*(x+y*width);
    if (!data[p+3]) continue;
    const r=data[p],g=data[p+1],b=data[p+2];
    // Chroma gates protect the white gloves and linework. Preserve the
    // highlights of the painted folds independently of the chosen hue.
    if (r-g<10 || r-b<18 || g<b*.65 || b>75 && g>r*.72 || !clothAt(sheet,index,(x+.5)/width,(y+.5)/height)) continue;
    const mask=clamp((r-g-10)/32)*clamp((r-b-18)/54);
    const value=(r*.55+g*.45)/207;
    const shine=clamp((value-.96)*4);
    for (let c=0;c<3;c++) {
      const tone=target[c]*Math.min(1,value)**1.27;
      const dyed=tone+(light[c]-tone)*shine;
      data[p+c]+=mask*(dyed-data[p+c]);
    }
  }
  return pixels;
}

function resolvePortrait(id) {
  if (pending.has(id) || typeof document==='undefined') return;
  pending.add(id);
  if (!artwork) {
    const img=new Image();
    img.src=original;
    artwork=img.decode().then(()=>img);
  }
  artwork.then(img=>{
    const canvas=document.createElement('canvas');
    const w=canvas.width=img.naturalWidth,h=canvas.height=img.naturalHeight;
    const ctx=canvas.getContext('2d');
    ctx.drawImage(img,0,0);
    ctx.putImageData(dyeCloth(ctx.getImageData(0,0,w,h),'portrait',0,id),0,0);
    canvas.toBlob(blob=>{
      if (!blob) return;
      const url=URL.createObjectURL(blob);
      // At most one blob per non-default colour for the life of this page.
      portraits.set(id,url);
      for(const el of document.querySelectorAll(`img[data-pixel-art="portrait-${id}"]`)) el.src=url;
    });
  }).catch(()=>{ pending.delete(id); artwork=null; });
}

export function sparkPortrait(outfit='ember') {
  const id=outfits.has(outfit) ? outfit : 'ember';
  if (!portraits.has(id)) resolvePortrait(id);
  return `<img alt="" draggable="false" class="avatar-art spark-portrait" data-pixel-art="portrait-${id}" src="${portraits.get(id) || original}">`;
}
