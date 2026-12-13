import { CHAPTERS, ENDINGS, WORLDS } from './script.js';
import { actorName, glyph, labelFor } from './cinema.js';
import { lang, local as L, still } from './assets.js';

export const artFor=id => ({opening:'duet', crossing:'mirror', cycle:'embers', quiet:'quiet', duet:'dawn', coffee:'dawn'})[id] || id;
const titles=() => ({
  opening:L('Por que há uma cadeira vazia ao lado da fogueira?', 'Why is there an empty chair by the fire?'),
  ruins:L('Um sino toca sobre a ponte deserta.', 'A bell rings over the deserted bridge.'),
  forge:L('Uma canção de ninar para uma casa vazia.', 'A lullaby for an empty house.'),
  abyss:L('A harpista conhece todos os seus erros.', 'The harpist knows every mistake you’ve made.'),
  garden:L('Entre as flores, um único pedaço de terra nua.', 'A single patch of bare earth among the flowers.'),
  storm:L('Antes de o mundo quebrar, alguém tocou duas teclas.', 'Just before the world broke, someone played two keys.'),
  frost:L('Uma voz espera do outro lado do gelo.', 'A voice waits on the other side of the ice.'),
  crossing:L('Seis selos quebrados. O último prisioneiro espera por você.', 'Six broken seals. The last prisoner is waiting for you.'),
  cycle:L('Uma última volta na chave.', 'One last turn of the key.'),
  quiet:L('A ponte está inteira de novo.', 'The bridge is whole again.'),
  duet:L('Duas batidas e uma nota longa.', 'Two taps and one long note.'),
  coffee:L('Uma colher encosta na borda da caneca.', 'A spoon taps the rim of a cup.'),
  third:L('Pela primeira vez, existe um amanhã.', 'For the first time, there is a tomorrow.'),
});
export const voiceName = voice => voice==='lume' ? 'Lume' : L('Faísca','Spark');
export const voiceEffect = voice => voice==='lume'
  ? L('Um escudo a cada 16 batidas contra Zero.', 'One shield every 16 beats against Zero.')
  : L('Dano em dobro após cada solo de Zero.', 'Double damage after each of Zero’s solos.');
const clips=['opening',...WORLDS,'crossing'];
const number=i=>String(i).padStart(2,'0');
export function archive(memory,selected,finals=false) {
  const {state:s,complete,restored}=memory;
  const bonus=restored ? (s.encoreWins?['coffee','third']:['coffee']) : [];
  const all=finals ? [...ENDINGS,...bonus] : clips;
  const unlocked=id=>id==='opening'||s.seals.includes(id)||s.endings.includes(id)||bonus.includes(id)||(id==='crossing' && complete);
  const current=all.includes(selected)&&unlocked(selected) ? selected : all.findLast(unlocked);
  const available=!!current;
  const art=available ? artFor(current) : 'embers';
  const voice=s.voice || 'lume';
  const rows=all.map((id,i)=>{
    const open=unlocked(id);
    const rival=WORLDS.indexOf(id);
    const name=rival>=0?actorName(1+rival*2):labelFor(id);
    const hint=finals ? L('Por descobrir','Undiscovered') : id==='crossing'?L('Reúna as seis vozes','Find all six voices'):L('Vença o duelo da fase ','Win the duel on stage ')+number(3*i);
    return `<button data-song="select" data-value="${id}" aria-pressed="${current===id}"
      ${open?'':'disabled'}><i>${open ? finals ? glyph('spark') : number(i) : glyph('lock')}</i>
      <span><b>${name}</b><em>${open?CHAPTERS[id].title[lang()]:hint}</em></span>
      ${open?glyph('play'):''}</button>`;
  }).join('');
  const rival=WORLDS.indexOf(current);
  const losses=rival>=0?s.rivals[1+rival*2].losses:0;
  const remember=losses ? `<span class="vinyl-loss">${actorName(1+rival*2)} · ${L('Suas derrotas','Your defeats')} ×${losses}</span>`:'';
  const replay=available && (current!=='crossing'||s.crossed);
  return `<div class="vinyl" style="--print:url('${still(art)}')">
    <div class="vinyl-art" aria-hidden="true"></div>
    <header><button class="song-back" data-song="close" aria-label="${L('Voltar','Back')}">${glyph('back')}</button>
    <div><small>${L('Caixa de música','Music box')} · ${s.seals.length}/6</small>
      <h2 id="song-heading">${CHAPTERS.duet.title[lang()]}</h2></div>
    <button data-song="mode" class="song-mode" aria-pressed="${s.arcade}">${glyph('gear')}
      <span>${s.arcade?'Arcade':L('História','Story')}</span></button></header>
    <div class="vinyl-body">
      <div class="vinyl-list"><nav>
        <button data-song="chapters" aria-pressed="${!finals}">${L('Memórias','Memories')}</button>
        <button data-song="endings" aria-pressed="${finals}">${L('Finais','Endings')} · ${s.endings.length}/3</button>
      </nav><div class="vinyl-rows">${rows}</div>
      ${finals && !s.endings.length ? `<p>${L('Vença os seis guardiões para descobrir o primeiro final.','Defeat the six guardians to discover the first ending.')}</p>`:''}
      </div>
      <section class="vinyl-feature">
        ${remember}
        <small>${current ? labelFor(current) : L('Os seis selos','The six seals')}</small>
        <h3>${current?CHAPTERS[current].title[lang()]:L('Ainda há tempo','There’s still time')}</h3>
        <p>${current?titles()[current]:L('Sua história ainda está sendo escrita.', 'Your story is still being written.')}</p>
        <div class="vinyl-actions">
          ${replay ? `<button class="song-gold" data-song="watch" data-value="${current}">${glyph('play')} ${L('Assistir','Watch')}</button>`:''}
          ${complete ? `<button class="${replay?'song-edge':'song-gold'}" data-song="gate">${glyph('spark')} ${L('Atravessar','Cross over')}</button>`:''}
          ${s.victories ? `<button class="song-edge" data-song="cadence">${L('A chave','The key')}</button>`:''}
          ${restored?`<button class="song-edge" data-song="encore">${L('Bis','Encore')} +</button>`:''}
        </div>
      </section>
    </div>
    <footer>
      <span class="vinyl-info">${s.arcade?L('Arcade · Sem cenas automáticas ou provocações extras.','Arcade · No automatic scenes or extra taunts.'):
        L('História · Cenas na primeira vitória e rivais com memória.','Story · First-win scenes and rivals who remember.')}</span>
      <div>
      ${s.seals.includes('abyss')?`<button data-song="tune">${glyph('music')} ${L('Afinar','Tune')} · ${voiceName(voice)}</button>`:''}
      ${restored?`<button data-song="aura" aria-pressed="${s.glow}">${glyph('spark')} ${L('Flor de Lume','Lume’s flower')} · ${s.glow?L('Sim','On'):L('Não','Off')}</button>`:''}
      </div>
    </footer></div>`;
}

const choice=(op,art,title,description,extra='')=>({op,art,title,description,extra});
const decision=(label,title,options)=>({label,title,options});
export function decisions(screen,memory) {
  const {voice,defeats,endings,encoreWins}=memory.state;
  const tune=id=>choice('tune-'+id,id==='spark'?'pulse':'tower',voiceName(id),voiceEffect(id),
    id===voice?L('Afinada','Tuned'):id==='lume'?L('Proteção','Protection'):L('Ataque','Attack'));
  switch(screen) {
    case 'tune':return decision(L('Nyxara · Você pode trocar depois','Nyxara · You can change this later'),
      L('Que voz eu afino?', 'Which voice should I tune?'),[tune('lume'),tune('spark')]);
    case 'gate':return decision(L('Os seis selos · Fora do ranking','The six seals · Unranked'),
      L('A caixa voltou a tocar.', 'The box plays again.'),[
        choice('cycle','embers',L('Dar mais uma volta','Wind it again'),
          L('Volte à fogueira. Seu progresso fica salvo.', 'Return to the fire. You keep your progress.'),
          endings.includes('cycle')?L('Final I · Revisto','Ending I · Seen'):L('Aceitar o ciclo','Accept the cycle')),
        choice('cross','mirror',L('Atravessar a fenda','Cross the rift'),
          L('Enfrente o primeiro sobrevivente com as suas próprias habilidades.', 'Face the first survivor with your own abilities.'),
          L('Duelo secreto','Secret duel')),
      ]);
    case 'cadence':return decision(L('A chave · Você pode voltar a esta escolha','The key · You can revisit this choice'),
      L('O que fica de nós?', 'What do we leave behind?'),[
        choice('quiet','lastnote',L('Quebrar a caixa','Break the box'),
          L('Reconstrua a ponte. As lembranças de vocês dois vão sumir.', 'Restore the bridge. Your memories of each other will fade.'),L('Soltar','Let go')),
        choice('call','tower',L('Chamar Lume','Call Lume'),
          L('Toque só a sua parte da canção. Espere por ela.', 'Play only your half of the song. Wait for her.'),L('Confiar','Trust')),
      ]);
    case 'lost':return decision(L('O Refúgio Invertido · Queda ','The Inverted Refuge · Fall ')+number(defeats),
      L('Desta vez, ele ouviu.', 'This time, he heard you.'),[
        choice('retry','zero',L('Tentar de novo','Try again'),L('Saia das marcas no chão. Ataque quando o solo acabar.', 'Leave the marked tiles. Attack when the solo ends.'),L('Revanche','Rematch')),
        choice('tune','duet',L('Mudar de voz','Change voice'),voiceEffect(voice==='spark'?'lume':'spark'),L('Afinar','Tune')),
      ]);
    case 'encore':return decision(L('Bis · Vitórias ','Encore · Wins ')+number(encoreWins),
      L('Uma oitava acima', 'An octave higher'),[
        choice('hard','zero',L('Aceitar o bis','Play the encore'),L('Zero combina solos. Sem bônus de revanche. Vença para ver a cena extra.', 'Zero combines solos. No rematch bonus. Win to see a bonus scene.'),L('Desafio','Challenge')),
        choice('gate','mirror',L('Duelo original','Original duel'),L('Volte à fenda na dificuldade inicial.', 'Return to the rift at the original difficulty.'),L('Repetir','Replay')),
      ]);
  }
}

export function choiceView(screen,memory) {
  const {label,title,options}=decisions(screen,memory);
  return `<div class="coda coda-${screen}">
    <header><small>${label}</small><h2 id="song-heading">${title}</h2></header>
    <div class="coda-pair">${options.map(({op,art,title,description,extra},i)=>`
      <button data-song="${op}" style="--print:url('${still(art)}');--tone:${i?'#78f9f6':'#ffd376'}">
        <span class="coda-paint" aria-hidden="true"></span>
        <span class="coda-copy"><small>${glyph(i?'spark':'music')}${extra}</small><b>${title}</b><span>${description}</span></span>
      </button>`).join('')}</div>
    <footer><button data-song="back">${glyph('back')} ${L('Voltar','Back')}</button>
    ${screen==='gate'?`<button data-song="tune">${glyph('music')} ${voiceName(memory.state.voice||'lume')} · ${L('Afinar','Tune')}</button>`:''}
    <span>${L('Todas as escolhas ficam disponíveis na caixa de música.','Every choice stays available in the music box.')}</span></footer>
    </div>`;
}
export function epilogue(memory,id) {
  return `<section class="song-end" style="--print:url('${still(artFor(id))}')">
   <small>${labelFor(id)} · ${memory.state.endings.length}/3</small>
   <h2 id="song-heading">${CHAPTERS[id].title[lang()]}</h2>
   <p>${id==='third'?L('O bis acabou. O café é por conta do Zero.', 'The encore’s over. Coffee is on Zero.'):
     id==='duet'? L('Flor de Lume e dificuldade Bis liberadas na caixa de música.', 'Lume’s flower and the Encore difficulty are now in the music box.'):
     id==='cycle'?L('Na próxima volta, você pode atravessar.','On your next turn, you can cross the rift.'):
     L('Ainda dá pra voltar àquele instante na caixa de música.', 'You can still return to that moment in the music box.')}</p>
   <div><button class="song-gold" data-song="close">${L('Continuar','Continue')} ${glyph('play')}</button>
   <button class="song-edge" data-song="endings">${glyph('music')} ${L('Caixa de música','Music box')}</button></div>
  </section>`;
}
