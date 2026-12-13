import test from 'node:test';
import assert from 'node:assert/strict';
import { sampleBoard, sampleExpedition } from './fixtures/expeditions.js';
import { GlobalRanking } from '../src/global-ranking.js';
import { leadersMarkup } from '../src/podium.js';
import { setLocale, t } from '../src/i18n.js';
import { hallFrame, entryMarkup, detailMarkup, ledgerMarkup, stageMarkup, tailMarkup, projectMarkup, pageSize, noticeMarkup } from '../src/hall-view.js';

test('screen-sized pages traverse every server batch once, including short and rotated screens', () => {
  const board=sampleBoard();
  assert.equal(board.length,43);
  assert.equal(pageSize(495),10);
  assert.equal(pageSize(208),4);
  for (const height of [65,98,176,212,400,439,440,480,695,2100]) {
    const size=pageSize(height);
    assert.equal(20 % size,0);
    assert.ok(size*44 <= height);
    const positions=[];
    for (let offset=0; offset<board.length; offset+=20) {
      const batch=board.slice(offset,offset+20);
      for (let i=0;i<batch.length;i+=size) {
        const entries=batch.slice(i,i+size).map((row,k)=>entryMarkup(row,i+k,k===0,'global',offset));
        assert.equal(entries.filter(html=>html.includes('tabindex="0"')).length,1);
        positions.push(...entries.map(html=>Number(html.match(/data-place="(\d+)"/)[1])));
      }
    }
    assert.deepEqual(positions,Array.from({length:43},(_,i)=>i+1));
  }
});

test('global rows link to the project separately from the detailed score sheet', () => {
  const row={...sampleExpedition(2,18),position:1};
  const line=entryMarkup(row,0,true,'global',0);
  assert.match(line,/part-medal-first/);
  assert.doesNotMatch(line,/hall-feats|data-reason|hall-spotlight|<details/);
  assert.match(line,/<\/button><a class="project-shortcut"[\s\S]+data-project-link/);
  assert.doesNotMatch(entryMarkup({...row, link:null},0,true,'global',0),/data-project-link/);
  const card=detailMarkup(row,'global',0);
  assert.match(card,/hall-celebration/);
  assert.match(card,/data-score-open/);
  assert.match(card,/data-project-link/);
  assert.ok(card.indexOf('project-featured')<card.indexOf('hall-feats'));
  assert.match(card,/data-report-player/);
  assert.doesNotMatch(card,/data-ledger-body/);
  const other=detailMarkup({...row,position:4},'global',3);
  assert.match(other,/guardian-art/);
  assert.doesNotMatch(other,/hall-celebration/);
  const ledger=ledgerMarkup(row.breakdown);
  assert.equal((ledger.match(/<option /g)||[]).length,18);
  assert.equal((ledger.match(/data-reason=/g)||[]).length,row.breakdown.stages[0].parts.length);
  assert.equal((stageMarkup(row.breakdown.stages[17]).match(/aria-pressed="true"/g)||[]).length,1);
  assert.match(stageMarkup(row.breakdown.stages[17]),/data-reason="boss" aria-pressed="true"/);
});

test('private and local entries stay distinct and the short page can compare a local best', () => {
  const row={...sampleExpedition(1),published:false};
  assert.doesNotMatch(detailMarkup(row,'local',0),/data-report-player|data-project-link|data-publish-run/);
  assert.match(detailMarkup(row,'profile',0),/data-publish-run/);
  assert.doesNotMatch(detailMarkup({...row,published:true},'profile',0),/data-publish-run/);
  assert.match(tailMarkup('global',7,10,row,row),/Seu recorde local/);
  assert.doesNotMatch(tailMarkup('global',7,10,row),/Seu recorde local/);
  assert.equal(tailMarkup('global',1,10,row,row),'');
  assert.match(noticeMarkup('empty','global',4),/data-all-stages/);
  assert.match(noticeMarkup('failed','global',0),/data-show-local/);
  assert.match(noticeMarkup('failed','profile',0),/data-board-retry/);
  assert.equal((hallFrame('local').match(/<option /g)||[]).length,19);
});

test('names and taglines are literal text and only secure public links are clickable', () => {
  const row={...sampleExpedition(1),position:1,name:'<b>A & B</b>',tagline:'"Fase" <img onerror="x">',playerId:'abc"xyz'};
  for (const html of [entryMarkup(row,0,true,'global',0),detailMarkup(row,'global',0)]) {
    assert.match(html,/translate="no">&lt;b&gt;A &amp; B&lt;\/b&gt;/);
    assert.doesNotMatch(html,/<img onerror|<b>A & B<\/b>/);
  }
  for(const url of ['javascript:alert(1)','http://example.org','//example.org','https://abc@example.org/','']) {
    assert.equal(projectMarkup({url}),'');
  }
  const markup=projectMarkup({url:'https://example.org/show?a=1&b=2',id:'x"y',clicks:6});
  assert.match(markup,/rel="noopener noreferrer nofollow ugc"/);
  assert.match(markup,/a=1&amp;b=2/);
  assert.match(markup,/data-project-link="x&quot;y"/);
});

test('publishing the current run through the profile updates its pending end screen only on success', async () => {
  const client=new GlobalRanking(), current=sampleExpedition(3);
  client.current={id:current.id,promise:Promise.resolve(true)};
  client.request=async path=> {
    if (path==='runs/finish') return {id:current.id};
    throw new Error('offline');
  };
  client.finish(current);
  await current.global.promise;
  const publish=id=>client.publish({global:{promise:Promise.resolve({id})}},{name:'Luz'});
  await assert.rejects(publish(current.id),/offline/);
  assert.equal(current.global.status,'ready');
  client.request=async()=>({ok:true});
  await publish('earlier-run');
  assert.equal(current.global.status,'ready');
  await publish(current.id);
  assert.equal(current.global.status,'published');
});

test('new refuge and leaderboard controls use the selected language', () => {
  setLocale('en');
  for (const [source,target] of [
    ['Refúgio','Refuge'],['Mapa','Map'],['Personalizar Faísca','Customize Spark'],['Ver pontuação','Score breakdown'],
    ['Voltar à ficha','Back to entry'],['Dificuldade','Difficulty'],['Data','Date'],['Difícil','Hard'],
    ['Inimigos','Enemies'],['Cristais','Crystals'],['Seus recordes locais continuam disponíveis.','Your local high scores are still available.'],
    ['Melhor expedição por jogador','Best run per player'],['Publicar ficha','Publish entry'],['Não publicada','Unpublished'],
  ]) assert.equal(t(source),target);
  setLocale('pt-BR');
  assert.equal(t('Personalizar Faísca'),'Personalizar Faísca');
});

test('the Top 5 keeps player cards separate from safe project links in both languages',()=>{
  const rows=sampleBoard();
  rows[0].name='Piloto & "Lua" <script>';
  rows[1].link={id:'bad',url:'http://example.org'};
  rows[2].link=null;
  rows[3].link={id:'bad',url:'javascript:alert(1)'};
  rows[4].link={id:'safe',url:'https://example.org/news?a=1&b=2'};
  assert.equal(leadersMarkup([]),'');
  for (const locale of ['pt-BR','en']) {
    setLocale(locale);
    const html=leadersMarkup(rows);
    assert.equal(html.match(/data-leader=/g).length,5);
    assert.equal(html.match(/data-project-link=/g).length,2);
    assert.ok(html.includes('Piloto &amp; &quot;Lua&quot; &lt;script&gt;'));
    assert.match(html,/<\/button>\s*<a class="project-podium" href="https:\/\/example\.org\/news\?a=1&amp;b=2"/);
    assert.ok(html.includes(locale==='en' ? 'Visit project' : 'Visitar projeto'));
    assert.doesNotMatch(html,/javascript:|<script>|data-project-link="bad"|data-leader="undefined"/);
    assert.ok(!html.includes(rows[5].playerId));
  }
  setLocale('pt-BR');
});

test('the title and camp share one preview and a late response cannot replace a newer full ranking',async()=>{
  const client=new GlobalRanking(), rows=sampleBoard(), calls=[];
  const preview=Promise.withResolvers();
  client.request=path=>{
    calls.push(path);
    return path.endsWith('preview=1') ? preview.promise : Promise.resolve({rows});
  };
  assert.deepEqual(await client.topFive(),[]);
  assert.deepEqual(calls,[]);
  client.config={available:true};
  const title=client.topFive(), camp=client.topFive();
  assert.equal(calls.length,1);
  await client.leaderboard();
  preview.resolve({rows:[]});
  assert.deepEqual(await title,rows.slice(0,5));
  assert.deepEqual(await camp,rows.slice(0,5));
  await client.leaderboard(2,0);
  await client.leaderboard(0,1);
  assert.deepEqual(await client.topFive(),rows.slice(0,5));
  assert.equal(calls.length,4);
});

test('previews expire, retry offline failures and refresh only after successful edits',async()=>{
  const client=new GlobalRanking();
  client.profile={name:'Pilot'};
  client.config={available:true};
  let reads=0, fail=true;
  client.request=async path=>{
    if (path==='profile/update') {
      if (fail) throw new Error('invalid_url');
      return {saved:true};
    }
    if (++reads===1) throw new Error('unavailable');
    return {rows:[{name:client.profile.name}]};
  };
  assert.deepEqual(await client.topFive(),[]);
  assert.deepEqual(await client.topFive(),[{name:'Pilot'}]);
  await assert.rejects(()=>client.updateProfile({name:'Edited'}));
  assert.deepEqual(await client.topFive(),[{name:'Pilot'}]);
  assert.equal(reads,2);
  fail=false;
  await client.updateProfile({name:'Edited'});
  assert.deepEqual(await client.topFive(),[{name:'Edited'}]);
  assert.equal(reads,3);
  client.podium.expires=Date.now()-1;
  await client.topFive();
  assert.equal(reads,4);
});

test('long names retain their full text and frequent links keep the exact click total in the accessible label',()=>{
  const row={...sampleExpedition(2),name:'M'.repeat(24),position:1};
  row.link.clicks=12345678;
  const markup=detailMarkup(row,'global',0);
  assert.ok(markup.includes('data-long-name'));
  assert.ok(markup.includes(row.name));
  assert.match(markup,/aria-label="Visitar projeto · M{24} · example\.org · 12\.345\.678 cliques de saída/);
  assert.doesNotMatch(projectMarkup(row.link,'shortcut',row.name),/cliques de saída/);
});
