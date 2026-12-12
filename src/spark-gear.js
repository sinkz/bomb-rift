import { Group } from 'three';
import { OUTFITS } from './legacy.js';
import { crestFor } from './crests.js';

const dyes = new Map(OUTFITS.map(o=>[o.id,o.color]));
const original=Object.freeze({});

// Every attachment is a rigid part of a moving joint. Keep its paint separate
// from the jacket. Changing equipment toggles meshes without rebuilding a rig.
export function makeGear(body,boots,mesh,mat,merge) {
  const gear={};
  const iron=mat(0x383049),leather=mat(0x58251c),brass=mat(0xed932b),gold=mat(0xffca5a);
  const blue=mat(0x159bef,0x24dbff,.57),teal=mat(0x55f8d1,0x2effff,.46);
  const mauve=mat(0x9f4ee2,0xb330ff,.52),scarlet=mat(0xd83030),pearl=mat(0xfff8d8);
  const attach=(slot,id,parent,x,y,z)=>{
    const g=new Group();
    g.position.set(x,y,z);
    g.name=id;
    parent.add(g);
    (gear[slot]??=[]).push(g);
    return g;
  };
  // A single pilot light, a large blue lens or twin violet pressure cells.
  for (const id of ['pulse','azure-core','twin-core']) {
    const pack=attach('core',id,body,0,.461,-.266);
    const twin=id==='twin-core', starter=id==='pulse';
    const w=twin?.454:starter?.285:.38;
    mesh(pack,'round',leather,0,0,0,w,.318,.154);
    if (twin) {
      for (const side of [-.11,.11]) {
        mesh(pack,'cylinder',iron,side,0,-.071,.095,.38,.095);
        mesh(pack,'cylinder',mauve,side,.025,-.071,.099,.197,.099);
        mesh(pack,'cylinder',brass,side,-.098,-.071,.101,.035,.101);
        mesh(pack,'cylinder',gold,side,.132,-.071,.101,.031,.101);
        mesh(pack,'sphere',mauve,side,.179,-.072,.077);
        mesh(pack,'round',pearl,side,.026,-.168,.025,.134,.015);
      }
    } else {
      const r=starter?.109:.169;
      mesh(pack,'cylinder',brass,0,0,-.081,r,.115,r).rotation.x=Math.PI/2;
      mesh(pack,'cylinder',iron,0,0,-.135,r*.84,.054,r*.84).rotation.x=Math.PI/2;
      mesh(pack,'crystal',starter?gold:blue,0,0,-.16,r*.79,r*.84,r*.5);
      if (!starter) {
        mesh(pack,'crystal',teal,0,0,-.218,.052,.069,.03);
        for (const side of [-1,1]) {
          mesh(pack,'round',iron,side*.182,0,-.06,.073,.367,.145);
          mesh(pack,'cone',blue,side*.185,.181,-.06,.068,.162,.055).rotation.z=side*-.3;
        }
      }
    }
    merge(pack);
  }
  for (const [i,boot] of boots.entries()) {
    const sign=i?1:-1;
    const road=attach('boots','traveler',boot,0,0,0);
    mesh(road,'round',leather,0,.046,.088,.26,.05,.126);
    mesh(road,'round',brass,sign*.126,.042,.086,.024,.065,.069);
    merge(road);
    const wind=attach('boots','wind-boots',boot,sign*.117,.031,0);
    mesh(wind,'round',gold,0,0,.013,.077,.115,.159);
    for (let k=0;k<3;k++) {
      mesh(wind,'shell',k%2?teal:pearl,sign*(.044+k*.012),.084-k*.05,-.10+k*.013,.058,.069,.282-k*.031)
        .rotation.set(.64-k*.15,-sign*.28,0);
    }
    mesh(wind,'crystal',teal,sign*.066,.012,.035,.051,.086,.076);
    merge(wind);
    const bastion=attach('boots','bastion-boots',boot,0,0,0);
    mesh(bastion,'round',iron,0,-.085,0,.305,.107,.423);
    mesh(bastion,'shell',brass,0,-.018,.138,.288,.186,.178);
    mesh(bastion,'round',gold,0,.023,.194,.236,.034,.068);
    mesh(bastion,'cylinder',brass,0,.058,-.045,.163,.081,.162);
    mesh(bastion,'crystal',scarlet,sign*.145,.052,.011,.047,.081,.069);
    merge(bastion);
  }
  // The belt ornament is worn on the buckle, below the red scarf.
  for (const id of ['compass','salvager','guardian-charm']) {
    const pin=attach('charm',id,body,0,.343,.294);
    if (id==='compass') {
      mesh(pin,'cylinder',gold,0,0,0,.075,.041,.075).rotation.x=Math.PI/2;
      mesh(pin,'cylinder',iron,0,0,.022,.054,.016,.054).rotation.x=Math.PI/2;
      mesh(pin,'crystal',pearl,0,0,.039,.024,.059,.015).rotation.z=-.58;
    } else if (id==='salvager') {
      mesh(pin,'round',scarlet,0,-.056,0,.172,.068,.076);
      for (const x of [-.062,.062]) {
        mesh(pin,'round',scarlet,x,0,0,.056,.14,.076);
        mesh(pin,'round',pearl,x,.066,0,.059,.054,.078);
      }
    } else {
      mesh(pin,'round',gold,0,0,0,.152,.152,.057).rotation.z=.785;
      mesh(pin,'crystal',blue,0,0,.038,.086,.118,.058);
      mesh(pin,'crystal',pearl,0,0,.088,.031,.062,.021);
    }
    merge(pin);
  }
  return gear;
}

export function equipSpark(root, player) {
  const {pose}=root.userData;
  const equipment=player.equipment || original;
  if (root.userData.outfit !== player.outfit) {
    pose.suit.color.set(dyes.get(player.outfit) || dyes.get('ember'));
    root.userData.outfit=player.outfit;
  }
  const changeBadge=pose.crests && pose.crest!==player.crest;
  if (changeBadge) {
    pose.crest=player.crest;
    const index=crestFor(player.crest)?.index || 0;
    for(const [i,bone] of pose.crests.entries()) bone.scale.setScalar(i+1===index ? 1 : 0);
  }
  if (pose.loadout===equipment) {
    if (changeBadge) pose.dress();
    return;
  }
  pose.loadout=equipment;
  for (const [slot,parts] of Object.entries(pose.gear)) {
    const id=equipment[slot] || parts[0].name;
    for (const part of parts) {
      part.visible=part.name===id;
      if(part.joints) for(const joint of part.joints) joint.scale.setScalar(part.visible?1:0);
    }
  }
  pose.dress?.();
}
