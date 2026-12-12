import test from 'node:test';
import assert from 'node:assert/strict';
import { CaptionLanes, hordeCaption } from '../src/combat-captions.js';
import { rewardPerfectDash } from '../src/frenzy.js';

test('a hit avoids the player, the previous hit and the top strip even in a narrow arena',()=>{
  const lanes=new CaptionLanes(320,640,118,110);
  lanes.reserve(160,335,72,86);
  const a=lanes.hit(160,301,66,52);
  const b=lanes.hit(160,301,66,52);
  assert.ok(a && b);
  for (const p of [a,b]) {
    assert.ok(p.x>=36 && p.x<=284 && p.y>=170 && p.y<=530);
    assert.ok(Math.abs(p.x-160)>=72 || p.y<=246 || p.y>=390);
  }
  assert.ok(Math.abs(a.x-b.x)>=69 || Math.abs(a.y-b.y)>=55);
  assert.equal(lanes.hit(-40,275,60,22),null);
  assert.equal(lanes.hit(390,275,60,22),null);
  assert.ok(lanes.hit(-40,275,60,22,null,true));
  assert.equal(lanes.hit(5,5,50,22).y,140);
});

test('compact badges remain anchored and large crowds never displace extra numbers over the player',()=>{
  const lanes=new CaptionLanes(390,844,132,120);
  assert.deepEqual(lanes.status(18,292,114,22),{x:18,y:292,compact:true});
  assert.equal(lanes.status(2,292,130,22),null);
  lanes.reserve(195,724,390,592);
  assert.equal(lanes.status(120,292,88,22),null);
  assert.equal(lanes.hit(195,386,32,24),null);
  assert.ok(lanes.hit(195,386,132,24,null,true));
});

test('captions follow active telegraphs and distinguish the end of a freeze from the slow',()=>{
  const e={type:'spore',id:47,intent:'cast',maxHp:6,hp:6};
  assert.equal(hordeCaption(e,[{caster:9}]),undefined);
  assert.deepEqual(hordeCaption(e,[{caster:47}]),['✦ ESPOROS','✦','spell']);
  assert.equal(hordeCaption({...e,hp:5},[])[2],'wounded');
  assert.equal(hordeCaption({...e,slow:1,frozen:.2},[])[2],'frozen');
  assert.equal(hordeCaption({...e,slow:.1},[])[2],'cold');
  assert.equal(hordeCaption({...e,type:'mimic',intent:'ambush'},[])[2],'rush');
  assert.equal(hordeCaption({...e,type:'oracle',mending:.3},[])[2],'aid');
});

test('the echo badge belongs only to the dash that actually crossed the response',()=>{
  const path=[{x:0,z:0},{x:1,z:0}], events=[];
  const g={player:path[1],warnings:[{response:true,timer:.38,cells:path}],emit:(type,event)=>events.push(event)};
  assert.ok(rewardPerfectDash(g,path));
  g.warnings.push({timer:.3,cells:path});
  assert.ok(rewardPerfectDash(g,path));
  assert.deepEqual(events.map(e=>e.echo),[true,false]);
});
