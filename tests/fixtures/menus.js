// Run with Vite at /tests/fixtures/menus.html. Keep writes and example scores in this page only.
import { sampleBoard } from './expeditions.js';
import { CRESTS } from '../../src/crests.js';
import { scoreReport } from '../../shared/scoring.js';
import { GlobalRanking } from '../../src/global-ranking.js';

const params = new URLSearchParams(location.search);
const board = sampleBoard();
const me = { name:'Faísca', tagline:'', url:'', id:'me-fixture',
  runs:board.slice(3,13).map((row,i)=>({...row,id:'own-'+i,playerId:'me-fixture',published:i%3===1})) };

const ice=CRESTS.at(-1);
const kit={core:'twin-core',boots:'bastion-boots',charm:'guardian-charm'};
const visual=params.get('visual')==='ice' ? {
  gear:Object.values(kit), loadout:kit, outfits:['rose'], outfit:'rose', bestStage:ice.stage, crest:ice.id,
} : {};
const storage = new Map([
  ['bomb-rift-v1',JSON.stringify({legacyXp:328,shards:460,scrap:92,cores:13,...visual})],
  ['bomb-rift-language',params.get('lang')==='en' ? 'en' : 'pt-BR'],
  ['bomb-rift-ranking-v2',JSON.stringify(me.runs)],
]);
Object.defineProperty(window,'localStorage',{ value:{
  getItem:key=>storage.get(key) ?? null, setItem:(key,value)=>storage.set(key,String(value)),
  removeItem:key=>storage.delete(key),
}});

function updateProfile({name,tagline,url}) {
  Object.assign(me,{name,tagline,url});
  const entry = board.find(row=>row.playerId===me.id);
  if (entry) Object.assign(entry,{name,tagline,link:url ? {id:'sample',url,clicks:0} : null});
}

GlobalRanking.prototype.click = () => {};
GlobalRanking.prototype.request = async function (path,body) {
  const {pathname,searchParams} = new URL(path, location.origin);
  if (pathname === '/config') return {available:true};
  if (pathname === '/me') return structuredClone(me);
  if (pathname === '/profile/update') updateProfile(body);
  if (pathname === '/runs/finish') {
    const {id,report}=body, breakdown=scoreReport(report);
    const row = {id,report,breakdown,score:breakdown.total,stage:report.stage,seconds:report.seconds,
      victory:report.victory,date:Date.now(),published:false};
    me.runs = [row,...me.runs].slice(0,10);
    return row;
  }
  if (pathname === '/runs/publish') {
    const entry=me.runs.find(run=>run.id===body.id);
    entry.published=true;
    const i=board.findIndex(row=>row.playerId===me.id);
    if (i<0 || board[i].score<entry.score) {
      if (i>=0) board.splice(i,1);
      board.push({...entry,playerId:me.id});
      board.sort((a,b)=>b.score-a.score);
    }
    updateProfile(body);
  }
  if (pathname === '/leaderboard') {
    if (params.has('offline')) throw new Error('ranking_unavailable');
    const stage=Number(searchParams.get('stage')), start=20*Number(searchParams.get('page'));
    const matches=params.has('empty') ? [] : board.filter(row=>!stage || row.stage===stage);
    const preview=searchParams.has('preview');
    if (preview) {
      const rows=matches.slice(0,5).map(({playerId,name,score,link},i)=>({
        playerId,name,score,position:i+1,link:link && {id:link.id,url:link.url},
      }));
      return {rows,hasMore:false};
    }
    return {rows:matches.slice(start,start+20).map((row,i)=>({...row,position:start+i+1})),hasMore:start+20<matches.length};
  }
  return {ok:true};
};

await import('../../src/main.js');
const { actions }=window.bombRiftDev;
if (params.get('menu')!=='title') {
  actions.refuge();
  if (params.get('menu')!=='refuge') actions.ranking();
  const pose=params.get('pose');
  if (['water','birds','sleep','read','cheer'].includes(pose)) window.bombRiftDev.launch.life.invite(pose);
}
