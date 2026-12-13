import { setHTML, setText } from './i18n.js';
import { errorMessage, escapeHTML, mountPublication, verification } from './ranking-view.js';
import { hallFrame, pageSize, entryMarkup, detailMarkup, ledgerMarkup, stageMarkup, noticeMarkup, backToEntry, glyph, ruleMarkup, tailMarkup } from './hall-view.js';

async function editProfile(slot, client) {
  const p = client.profile;
  setHTML(slot, `<section class="hall-editor"><button class="hall-back" data-entry-back>${glyph('left')}Cancelar</button>
    <div class="hall-scroll"><h3>Seu perfil na fenda</h3>
    <p>Salvo neste navegador. Apagar seus dados locais remove o acesso a este perfil.</p>
    <form class="publish-form"><label>Seu nome<input name="name" maxlength="24" required value="${escapeHTML(p.name)}" autocomplete="nickname"></label>
      <label>Seu projeto ou mensagem<textarea name="tagline" maxlength="140" rows="2" translate="no">${escapeHTML(p.tagline)}</textarea></label>
      <label>Link do projeto<input name="url" type="url" maxlength="512" value="${escapeHTML(p.url)}" placeholder="https://"></label>
      <small>Deixe mensagem e link vazios para retirar sua divulgação.</small>
      <div class="turnstile-container"></div><button type="submit" class="primary-button" disabled>Salvar perfil</button>
      <p class="publish-status" role="status"></p>
    </form></div></section>`);
  const form = slot.querySelector('form'), button = form.querySelector('button'), status = form.querySelector('[role=status]');
  let challenge;
  try {
    challenge = await verification(form.querySelector('.turnstile-container'),client);
  } catch {
    setText(status,'Não foi possível carregar a verificação. Tente novamente.');
    return;
  }
  button.disabled = false;
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (button.disabled) return;
    const values = Object.fromEntries(['name','tagline','url'].map(key=>[key, form.elements.namedItem(key).value.trim()]));
    button.disabled = true;
    try {
      await client.updateProfile(values,challenge.token);
      setText(status,'Perfil atualizado.');
    } catch (error) { setText(status,errorMessage(error)); }
    finally {
      button.disabled = false;
      if (form.isConnected) {
        challenge.reset();
        if (document.activeElement === document.body) button.focus({preventScroll:true});
        status.scrollIntoView({block:'nearest'});
      }
    }
  });
}

export function mountBoard(root, client, records, playerId) {
  const get = selector => root.querySelector(selector);
  let scope = client.config?.available === false ? 'local' : 'global';
  setHTML(root, hallFrame(scope, client.config?.localOnly));
  const list = get('[data-board-body]'), side = get('.hall-detail'), filter = get('[data-board-stage]');
  const prev = get('[data-board-prev]'), next = get('[data-board-next]'), refresh = get('[data-board-refresh]');
  let rows = [], more = false, status, request = 0, batch = 0, selected = 0, size = 5, view = 'entry';
  const current = () => rows[selected];
  const isCompact = () => getComputedStyle(root).getPropertyValue('--compact').trim() === '1';
  const focus = el => el?.focus({preventScroll:true});
  const selectedButton = () => get('[data-entry][aria-pressed=true]');
  const focusList = () => focus(selectedButton() || get('[data-board-scope][aria-pressed=true]'));
  const hideDetail = () => { root.dataset.show = 'list'; };
  const showDetail = () => { root.dataset.show = 'detail'; };
  const first = () => Math.floor(selected / size) * size;
  function showEntry() {
    view = 'entry';
    root.dataset.view = view;
    if (current()) setHTML(side, detailMarkup(current(),scope,selected));
    else setHTML(side,'');
  }

  function drawPage() {
    const start = first(), end = Math.min(start+size,rows.length);
    const offset = scope === 'global' ? batch*20 : 0;
    prev.disabled = !start && !batch;
    next.disabled = end === rows.length && !more;
    const range = rows.length ? `${offset+start+1} – ${offset+end}` : '';
    setText(get('[data-board-page]'),range);
    if (status !== 'ready') return;
    const free = size - (end-start);
    const best = records.find(row => !Number(filter.value) || row.stage === Number(filter.value));
    list.style.setProperty('--rows', free===1 && size>2 ? size-1 : size);
    setHTML(list,`<ol start="${offset+start+1}">${rows.slice(start,end).map((r,i)=>
      entryMarkup(r,start+i,start+i===selected,scope,offset)).join('')}</ol>${tailMarkup(scope,free,size,rows[start],best)}`);
  }

  function setStatus(value) {
    status = root.dataset.status = value;
    const loading = value === 'loading';
    root.setAttribute('aria-busy', String(loading));
    refresh.disabled = loading;
    get('[data-edit-profile]').disabled = loading || value === 'failed';
    if (value !== 'ready') setHTML(list,noticeMarkup(value,scope,scope !== 'profile' && Number(filter.value)));
    drawPage();
    showEntry();
  }

  async function load(page=0, pickLast=false, moveFocus=false, target=null) {
    const turn = ++request;
    const valid = () => turn === request && root.isConnected;
    hideDetail();
    root.dataset.scope = scope;
    for (const tab of root.querySelectorAll('[data-board-scope]')) tab.setAttribute('aria-pressed',String(tab.dataset.boardScope === scope));
    setText(get('[data-hall-name]'),scope === 'global'?'Jogador':'Expedição');
    setText(get('[data-hall-mode]'),scope === 'global'?'Dificuldade':'Data');
    rows=[]; selected=0; batch=0; more=false;
    setStatus('loading');
    try {
      const stage = Number(filter.value);
      if (scope === 'global') {
        const result = await client.leaderboard(stage,page);
        if (!valid()) return;
        // A score may have been removed since the previous request.
        if (page && !result.rows.length) return load(page-1,true,moveFocus);
        batch = page;
        more = page < 4 && result.hasMore;
        rows = result.rows;
      } else if (scope === 'local') {
        rows = records.filter(row=>!stage || row.stage === stage);
      } else {
        const existing = !!client.profile;
        const initial = await client.ensureProfile();
        if (!valid()) return;
        const profile = existing ? await client.request('me') : initial;
        if (!valid()) return;
        client.profile = profile;
        rows = profile.runs.filter(row=>row.report?.kind === 'campaign');
      }
      if (pickLast) selected=Math.max(0,rows.length-1);
      const index=target ? rows.findIndex(r=>r.playerId===target) : -1;
      if (index>=0) selected=index;
      setStatus(rows.length?'ready':'empty');
      if (index>=0) {
        if (isCompact()) { showDetail(); focus(get('[data-board-list]')); }
        else focusList();
      }
    } catch {
      if (!valid()) return;
      setStatus('failed');
    }
    if (moveFocus && (document.activeElement === document.body || root.contains(document.activeElement))) focusList();
  }

  function select(index, open=false) {
    if (!rows[index]) return;
    const previous = first();
    selected = index;
    if (previous !== first()) drawPage();
    else {
      for (const b of list.querySelectorAll('[data-entry]')) {
        const active = Number(b.dataset.entry) === selected;
        b.setAttribute('aria-pressed',String(active));
        b.tabIndex = active ? 0 : -1;
      }
    }
    showEntry();
    if (open && isCompact()) {
      showDetail();
      focus(get('[data-board-list]'));
    } else {hideDetail(); focusList();}
  }
  function turnPage(direction) {
    if (direction<0 && !prev.disabled) {
      if (!first()) load(batch-1,true,true);
      else select(first()-size);
    } else if (direction>0 && !next.disabled) {
      if (first()+size>=rows.length) load(batch+1,false,true);
      else select(first()+size);
    }
  }
  function closeSubView() {
    const previous = view;
    showEntry();
    if (previous==='edit') {hideDetail(); focus(get('[data-edit-profile]'));}
    else focus(get(previous==='publish'?'[data-publish-run]':'[data-score-open]') || selectedButton());
  }

  root.addEventListener('change',event=>{
    if (event.target === filter) load();
    if (event.target.matches('[data-ledger-stage]')) {
      const details = current().breakdown;
      const body = get('[data-ledger-body]');
      setHTML(body,stageMarkup((details.stages || [details])[Number(event.target.value)]));
      body.querySelector('.hall-ledger').scrollTop = 0;
    }
  });
  root.addEventListener('click',async event=>{
    const b = event.target.closest('button,a');
    if (!b || b.disabled) return;
    const data = b.dataset;
    if (data.boardScope) {
      if (scope === data.boardScope) {
        if (root.dataset.show==='detail') {hideDetail(); showEntry(); focusList();}
        return;
      }
      scope = data.boardScope; load();
    } else if ('boardNext' in data) turnPage(1);
    else if ('boardPrev' in data) turnPage(-1);
    else if ('boardRefresh' in data || 'boardRetry' in data) load(batch,false,true);
    else if ('allStages' in data) {filter.value='0';load(0,false,true);}
    else if ('showLocal' in data) {scope='local';load(0,false,true);}
    else if ('entry' in data) select(Number(data.entry),true);
    else if ('boardList' in data) {hideDetail(); showEntry(); focusList();}
    else if ('entryBack' in data) closeSubView();
    else if (data.reason) {
      for (const part of side.querySelectorAll('[data-reason]')) part.setAttribute('aria-pressed',String(part===b));
      setHTML(get('.hall-rule'),ruleMarkup(data.reason));
    } else if ('scoreOpen' in data) {
      root.dataset.view = view = 'points';
      showDetail();
      setHTML(side,ledgerMarkup(current().breakdown));
      focus(get('[data-ledger-stage]'));
    } else if ('editProfile' in data) {
      root.dataset.view = view = 'edit';
      showDetail();
      editProfile(side,client);
      focus(get('[data-entry-back]'));
    } else if ('publishRun' in data) {
      const row = current();
      root.dataset.view = view = 'publish';
      showDetail();
      setHTML(side,`<section class="hall-editor">${backToEntry}<div class="hall-scroll result-publication" data-personal-publish></div></section>`);
      const slot = get('[data-personal-publish]');
      focus(get('[data-entry-back]'));
      await mountPublication(slot,{report:row.report,global:{status:'ready',promise:Promise.resolve(row)}},client,()=>{
        row.published=true;
        if (!root.isConnected || !rows.includes(row)) return;
        drawPage();
        if (slot.isConnected) {showEntry(); focus(get('[data-score-open]'));}
      });
    } else if (data.reportPlayer) {
      const area = b.closest('.hall-actions');
      let feedback = area.querySelector('[role=status]');
      if (!feedback) {
        setHTML(area,`<button data-cancel-report>${glyph('left')}Cancelar</button><button data-report-player="${escapeHTML(data.reportPlayer)}">Confirmar denúncia</button><span role="status"></span>`);
        focus(area.querySelector('[data-cancel-report]'));
        return;
      }
      b.disabled=true;
      try {
        await client.request('reports',{profileId:data.reportPlayer,reason:'spam'});
        setText(b,'Denúncia recebida');
        if (area.isConnected && document.activeElement === document.body) focus(area.querySelector('[data-cancel-report]'));
      } catch {
        b.disabled=false;
        setText(feedback,'Tente novamente.');
      }
    } else if ('cancelReport' in data) {showEntry();focus(get('[data-report-player]'));}
  });

  // A busy submit button can lose focus. Escape still belongs to the top view.
  function onKey(event) {
    const key = event.key, el = event.target;
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    if (key==='Escape') {
      if (get('[data-cancel-report]')) get('[data-cancel-report]').click();
      else if (view!=='entry') closeSubView();
      else if (isCompact() && root.dataset.show==='detail') {hideDetail(); focusList();}
      else return;
    } else if (el.matches('input,textarea,select')) return;
    else if (el.dataset.boardScope && ['ArrowLeft','ArrowRight'].includes(key)) {
      const tabs = [...root.querySelectorAll('[data-board-scope]')];
      const tab = tabs[(tabs.indexOf(el)+(key==='ArrowRight'?1:-1)+tabs.length)%tabs.length];
      focus(tab);tab.click();
    } else if (key==='ArrowDown' && el.dataset.boardScope && rows.length && (!isCompact() || root.dataset.show==='list')) focusList();
    else if (el.hasAttribute('data-entry')) {
      if (key==='Home') select(first());
      else if (key==='End') select(Math.min(rows.length,first()+size)-1);
      else if (key==='ArrowDown' || key==='ArrowUp') {
        const dir = key==='ArrowDown'?1:-1;
        if (rows[selected+dir]) select(selected+dir);
        else turnPage(dir);
      } else if (['PageUp','PageDown','ArrowLeft','ArrowRight'].includes(key)) turnPage(key==='ArrowLeft'||key==='PageUp'?-1:1);
      else if (key==='Enter' && !isCompact()) focus(get('.project-featured, [data-score-open], [data-entry-back]'));
      else return;
    } else return;
    event.preventDefault();
    event.stopPropagation();
  }
  document.addEventListener('keydown',onKey,true);

  const observer = new ResizeObserver(()=>{
    const count = pageSize(list.clientHeight);
    if (count!==size && status==='ready' && list.clientHeight) {
      const focused = list.contains(document.activeElement);
      size=count;
      drawPage();
      if (focused) focusList();
    }
    if (root.contains(document.activeElement) && !document.activeElement.getClientRects().length) {
      if (isCompact() && root.dataset.show==='detail') focus(get(view==='entry'?'[data-board-list]':'[data-entry-back]'));
      else focusList();
    }
  });
  observer.observe(list);
  observer.observe(root);
  focusList();
  load(0,false,false,playerId);
  return () => {
    request++;
    observer.disconnect();
    document.removeEventListener('keydown',onKey,true);
  };
}
