import { t, formatNumber, setHTML, setText } from './i18n.js';
import { pixelIcon } from './pixel-art.js';
import { sheet } from './pixel-atlas.js';
import { stageFor } from './campaign.js';
import { skillArt } from './skill-art.js';
export const escapeHTML=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
export const scoreLabels={kills:'Inimigos derrotados',minis:'Minichefes',champions:'Campeões derrotados',routed:'Guardião posto em fuga',boss:'Guardião derrotado',crates:'Caixas destruídas',crystals:'Cristais coletados',levels:'Níveis conquistados',masteries:'Despertares',victory:'Vitória',combo:'Maior combo',speed:'Velocidade contra o chefe',health:'Vida restante',flawless:'Vitória sem perder vida'};
export const scoreRules={kills:'100 por inimigo',minis:'600 por minichefe',champions:'1.800 por campeão',routed:'2.200 por expulsar o guardião',boss:'3.600 por guardião derrotado',crates:'10 por caixa · máximo 500',crystals:'5 por cristal · máximo 500',levels:'80 por nível · máximo 800',masteries:'250 por despertar · máximo 750',victory:'1.000 ao conquistar a fase',combo:'25 × maior combo · máximo 500',speed:'Vitória: 600 − 5 × segundos do chefe · mínimo 0',health:'Vitória: até 300, proporcional à vida restante',flawless:'500 por vencer sem perder vida'};
const number=value=>formatNumber(value||0);
const metric=(icon,name,value)=>`<div class="run-metric">${pixelIcon(icon)}<span>${name}</span><b>${number(value)}</b></div>`;
export function breakdownMarkup(b) {
  if (b.stages) return `<details class="score-breakdown"><summary>${pixelIcon('CircleHelp')} Como ganhei meus pontos?</summary><p>Cada fase soma abates, coleta, chefes, evolução e bônus de vitória. O multiplicador de dificuldade vale sobre a soma final.</p>${b.stages.map(stage=>`<details><summary>FASE ${stage.stage} · ${number(stage.total)} PTS</summary>${breakdownMarkup(stage)}</details>`).join('')}<dl><div><dt>Subtotal das fases</dt><dd>${number(b.subtotal)}</dd></div><div><dt>${b.difficulty.toUpperCase()}</dt><dd>× ${(b.multiplier/100).toFixed(2)}</dd></div><div class="subtotal"><dt>Total</dt><dd>${number(b.total)}</dd></div></dl><p>Vidas extras e cliques no projeto não geram pontos. Você pode tentar novamente para superar seu recorde.</p></details>`;
  return `<details class="score-breakdown"><summary>${pixelIcon('CircleHelp')} Como ganhei meus pontos?</summary><dl>${b.parts.map(p=>`<div><dt>${scoreLabels[p.id]}<small>${scoreRules[p.id]}</small></dt><dd>+${number(p.points)}</dd></div>`).join('')}<div class="subtotal"><dt>Subtotal</dt><dd>${number(b.subtotal)}</dd></div><div><dt>Multiplicador da fase</dt><dd>× ${(b.multiplier/100).toFixed(2)}</dd></div><div class="subtotal"><dt>Total</dt><dd>${number(b.total)}</dd></div></dl><p>Bombas usadas e dano são estatísticas. Não rendem pontos por repetição. Cliques no seu projeto não alteram sua posição.</p><small>${b.version} · Temporada dos fundadores</small></details>`;
}
export function resultMarkup(row,game,legacy='') {
  if(!row?.report)return '';
  const r=row.report,m=r.metrics,s=stageFor(r.stage),b=row.breakdown;
  return `<div class="expedition-result"><header class="result-heading"><span class="eyebrow orange">${r.victory?'CAMPANHA CONCLUÍDA':'GAME OVER'}</span><h2 id="modal-title">${r.victory?'Seu nome ecoa na fenda.':'O fim também conta uma história.'}</h2><p>${r.difficulty?.toUpperCase() || 'EASY'} · FASE ${r.stage} / 18 · ${r.seconds}s</p></header><div class="result-columns"><aside class="result-trophy"><div class="result-art" style="--world-color:${s.world.color}">${sheet('guardian-art',s.worldIndex)}</div><span>${s.world.boss}</span><div class="final-score"><small>PONTUAÇÃO TOTAL</small><strong>${number(b.total)}</strong><span>PTS · ${r.victory?'VITÓRIA':'EXPEDIÇÃO ENCERRADA'}</span></div>${legacy}${breakdownMarkup(b)}</aside><div class="result-feats"><h3>${pixelIcon('Swords')} Seus feitos</h3><div class="run-metrics">${metric('Skull','Inimigos derrotados',m.normalKills)}${metric('Trophy','Minichefes',m.miniKills)}${metric('Bomb','Bombas colocadas',m.bombsPlaced)}${metric('Flame','Bombas detonadas',m.bombsExploded)}${metric('Target','Dano causado',m.damageDealt)}${metric('Heart','Dano recebido',m.damageTaken)}${metric('HeartPulse','Vida recuperada',m.healed)}${metric('Shield','Golpes bloqueados',m.blocked)}${metric('Zap','Esquivas',m.dashes)}${metric('Sparkles','Maior combo',m.maxCombo)}${metric('Gem','Cristais coletados',r.crystals)}${metric('Expand','Caixas destruídas',r.crates)}${metric('RotateCcw','Explosões em cadeia',m.chainExplosions)}${metric('Infinity','Ecos detonados',m.echoExplosions)}${metric('HeartPulse','Renascimentos',m.revives)}${metric('Target','Dano no guardião',m.bossDamage)}</div><h3>${pixelIcon('Sparkles')} Build da última fase</h3><div class="result-build">${Object.entries(r.skills).map(([id,n])=>`<span title="${t('Nível')} ${n}">${skillArt(id)}<b>${n}${r.masteries.includes(id)?' ★':''}</b></span>`).join('')||'<p>Nenhuma habilidade escolhida nesta expedição.</p>'}${r.relics.map(id=>`<span>${skillArt('relic-'+id)}</span>`).join('')}</div><div class="run-metrics">${metric('Sparkles','Despertares',r.awakenings ?? r.masteries.length)}${metric('Plus','Níveis conquistados',r.levels)}</div><div id="result-publication" class="result-publication" aria-live="polite"><p>Preparando sua ficha global…</p></div></div></div><footer class="result-actions"><p>${r.victory ? 'Campanha concluída! Confira o próximo desafio no atlas.' : 'A tentativa acabou. A próxima começa na fase 1, com seus upgrades permanentes.'}</p><button class="primary-button" data-action="${r.victory?'world-map':'start'}">${r.victory?'Voltar ao atlas':'Tentar novamente'} ${pixelIcon('ArrowRight')}</button><button class="secondary-button" data-action="ranking">${pixelIcon('Trophy')} Ver o salão das faíscas</button><button class="secondary-button" data-action="camp">${pixelIcon('ArrowRight')} Voltar ao refúgio</button></footer></div>`;
}

const messages={ranking_unavailable:'O salão está indisponível. Sua expedição continua salva neste navegador.',offline_run:'Esta expedição foi iniciada offline e ficou no ranking local.',rate_limited:'Muitas tentativas. Aguarde um minuto e tente novamente.',invalid_profile:'Confira o nome e o texto: até 24 e 140 caracteres.',invalid_link:'Use um endereço HTTPS válido para seu projeto.',verification_required:'Conclua a verificação para publicar.',verification_failed:'A verificação expirou. Tente novamente.',invalid_duration:'Não foi possível validar a duração desta expedição.',invalid_run:'Não foi possível validar os dados desta expedição.'};
export const errorMessage=e=>messages[e?.code||e?.message]||'Não foi possível publicar agora. Seu resultado local está salvo.';

let turnstileScript;
export async function verification(root,client) {
  let token='',widget;
  if(client.config?.turnstileSiteKey){
    if(!window.turnstile){
      turnstileScript??=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.onload=resolve;script.onerror=()=>{script.remove();turnstileScript=null;reject(new Error('verification_unavailable'));};document.head.append(script);});
      await turnstileScript;
    }
    if(root.isConnected)widget=window.turnstile.render(root,{sitekey:client.config.turnstileSiteKey,action:'publish',callback:value=>token=value,'expired-callback':()=>token=''});
  }
  const observer=new MutationObserver(()=>{if(!root.isConnected)remove();});
  function remove(){observer.disconnect();if(widget!==undefined){window.turnstile.remove(widget);widget=undefined;}}
  if(widget!==undefined)observer.observe(document.body,{childList:true,subtree:true});
  return {get token(){return token;},reset(){token='';if(widget!==undefined)window.turnstile.reset(widget);},remove};
}

export async function mountPublication(root,row,client,onPublished) {
  if(!root || !row?.report || row.report.kind !== 'campaign')return;
  await row.global?.promise;if(!root.isConnected)return;
  if(row.global?.status==='published'){setHTML(root,`<p class="published">${pixelIcon('Check')} Seu resultado está no salão global!</p><button class="secondary-button" data-action="ranking">Ver ranking global →</button>`);return;}
  if(row.global?.status!=='ready'){
    setHTML(root,`<p>${errorMessage({code:row.global?.error||'offline_run'})}</p>${row.global?.error==='ranking_unavailable'?'<button class="secondary-button" data-retry-save>Tentar salvar novamente</button>':''}`);
    root.querySelector('[data-retry-save]')?.addEventListener('click',async e=>{e.target.disabled=true;await row.global.retry();mountPublication(root,row,client);});return;
  }
  const p=client.profile||{};
  setHTML(root,`<h3>${pixelIcon('Trophy')} Divulgue seu projeto</h3><p>Seu recorde vira uma vitrine: apresente seu jogo, produto, rede social ou GitHub. A divulgação é opcional.</p><form class="publish-form"><label>Seu nome<input name="name" maxlength="24" required autocomplete="nickname" value="${escapeHTML(p.name)}" placeholder="Como quer aparecer no salão?"></label><label>Seu projeto ou mensagem <small>OPCIONAL</small><textarea name="tagline" maxlength="140" rows="2" placeholder="${t('Meu jogo, minha loja, meu GitHub…')}" translate="no">${escapeHTML(p.tagline)}</textarea></label><label>Link do projeto <small>OPCIONAL</small><input name="url" type="url" maxlength="512" inputmode="url" placeholder="https://" value="${escapeHTML(p.url)}"></label><div class="publication-preview"><small>PRÉVIA DA SUA FICHA</small><b data-preview-name translate="no"></b><p data-preview-tagline translate="no"></p><span data-preview-domain translate="no"></span></div><div class="turnstile-container"></div><p class="small-note">Nome, mensagem e link serão públicos. A divulgação é opcional. Ranking casual em beta.</p><button class="primary-button" type="submit">${pixelIcon('Trophy')} Publicar no ranking global</button><p class="publish-status" role="status"></p></form>`);
  const form=root.querySelector('form');
  function preview(){root.querySelector('[data-preview-name]').textContent=form.elements.namedItem('name').value||t('Seu nome');root.querySelector('[data-preview-tagline]').textContent=form.elements.namedItem('tagline').value;let domain='';try{domain=new URL(form.elements.namedItem('url').value).hostname;}catch{}root.querySelector('[data-preview-domain]').textContent=domain;}
  form.addEventListener('input',preview);preview();
  let challenge;try{challenge=await verification(root.querySelector('.turnstile-container'),client);}catch{setText(root.querySelector('.publish-status'),'Não foi possível carregar a verificação. Tente novamente.');}
  form.addEventListener('submit',async e=>{
    e.preventDefault();if(!form.reportValidity())return;
    const button=form.querySelector('[type=submit]');button.disabled=true;setText(form.querySelector('.publish-status'),'Publicando…');
    try {await client.publish(row,{name:form.elements.namedItem('name').value,tagline:form.elements.namedItem('tagline').value,url:form.elements.namedItem('url').value,turnstileToken:challenge?.token});challenge?.remove();if (onPublished) onPublished(); else await mountPublication(root,row,client);}
    catch(error){setText(form.querySelector('.publish-status'),errorMessage(error));button.disabled=false;challenge?.reset();}
  });
}
