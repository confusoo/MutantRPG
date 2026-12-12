// GM-only rules reference: a "field manual" overlay with the rules summary in
// rules.js. Each entry can open its page in the GM's own book, and jump to the
// button or panel in the game that handles that rule.
import { TOPICS, LINKS, RULES } from './rules.js';
import { getLang, onLang, addPT } from './i18n.js';

addPT({
  '📕 Rules reference': '📕 Referência de regras',
  'The rules in short, with book pages and shortcuts to the buttons on the table.': 'As regras em resumo, com as páginas do livro e atalhos para os botões da mesa.',
});

const fold = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const UI = {
  title: ['Field manual', 'Manual de campo'],
  sub: ['The rules in short, our own words. Page numbers point to your PDF.', 'As regras em resumo, com nossas palavras. As páginas apontam para o seu PDF.'],
  search: ['Search the rules (e.g. push, Rot, initiative)', 'Buscar nas regras (ex.: forçar, Podridão, iniciativa)'],
  all: ['All', 'Tudo'],
  atTable: ['At the table:', 'Na mesa:'],
  page: ['Open page {p} of your book', 'Abrir a página {p} do seu livro'],
  none: ['Nothing found. Try another word, or search the book itself in the GM tab.', 'Nada encontrado. Tente outra palavra, ou busque no próprio livro na aba Mestre.'],
  back: ['📕 Back to the rules', '📕 Voltar às regras'],
  missing: ['That control is not on screen right now.', 'Esse controle não está na tela agora.'],
  close: ['Close', 'Fechar'],
};

// Session guide step -> rule entry.
const GUIDE_RULE = {
  mpgain: 'mpgain', assembly: 'assembly', arkwork: 'work', arkdev: 'dev', arkthreat: 'arkthreat', arkevents: 'bosses',
  expedition: 'supplies', travel: 'travel', rot: 'rotgain', makesector: 'build', threatroll: 'threat', threattype: 'threattype',
  artifact: 'finds', atmos: 'atmos', meet: 'social', social: 'social', init: 'init', actions: 'turn', range: 'range',
  melee: 'melee', ranged: 'shoot', broken: 'broken', crits: 'crit', recover: 'recover', upkeep: 'conds', decon: 'decon',
  xp: 'xp', relations: 'rels',
};

export function initRules({ $, $$, esc, toast, showTab, openBook, getState }) {
  const L = () => (getLang() === 'en' ? 0 : 1);
  const u = (k, vars) => UI[k][L()].replace(/\{(\w+)\}/g, (m, v) => vars?.[v] ?? m);
  const text = (r) => (L() ? r.pt : r.en);
  const haystack = new Map(RULES.map((r) => [r.id, fold([...r.en, ...r.pt, `p${r.page}`].join(' '))]));

  const el = document.createElement('div');
  el.id = 'rules';
  el.className = 'overlay rules hidden';
  el.dataset.noi18n = '';
  el.innerHTML = `
    <div class="rules-win" role="dialog" aria-modal="true" aria-labelledby="rules-title">
      <header class="rules-top">
        <div class="rules-head"><h2 id="rules-title" class="stencil"></h2><p class="muted" id="rules-sub"></p></div>
        <button id="rules-close" class="btn" type="button">✕</button>
        <input id="rules-q" type="search" autocomplete="off" class="rules-q" />
      </header>
      <nav id="rules-topics" class="rules-topics"></nav>
      <div id="rules-body" class="rules-body"></div>
    </div>`;
  document.body.appendChild(el);
  const back = document.createElement('button');
  back.id = 'rules-back';
  back.type = 'button';
  back.className = 'btn rules-back hidden';
  back.dataset.noi18n = '';
  document.body.appendChild(back);

  let topic = 'dice', query = '', lastEntry = null, backTimer = null;

  function bodyHtml(lines) {
    let html = '', list = [];
    const flush = () => { if (list.length) html += `<ul>${list.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`; list = []; };
    for (const line of lines) {
      if (line.startsWith('• ')) list.push(line.slice(2));
      else { flush(); html += `<p>${esc(line)}</p>`; }
    }
    flush();
    return html;
  }
  function cardHtml(r) {
    const [title, ...lines] = text(r);
    const icon = TOPICS.find(([k]) => k === r.topic)?.[1] || '';
    const links = r.go.map((g) => `<button type="button" class="chip rule-go" data-go="${g}">${esc(L() ? LINKS[g].pt : LINKS[g].en)} ➜</button>`).join('');
    return `<article class="rule-card" id="rule-${r.id}">
      <header><h4><span class="rule-ico">${icon}</span>${esc(title)}</h4>
        <button type="button" class="rule-page" data-page="${r.page}" title="${esc(u('page', { p: r.page }))}">📖 p.${r.page}</button></header>
      <div class="rule-text">${bodyHtml(lines)}</div>
      ${links ? `<footer><span class="muted">${u('atTable')}</span>${links}</footer>` : ''}
    </article>`;
  }

  function render() {
    $('#rules-title', el).textContent = `📕 ${u('title')}`;
    $('#rules-sub', el).textContent = u('sub');
    $('#rules-q', el).placeholder = u('search');
    $('#rules-close', el).title = u('close');
    back.textContent = u('back');
    const q = fold(query.trim());
    $('#rules-topics', el).innerHTML = TOPICS.map(([k, ico, en, pt]) =>
      `<button type="button" class="rules-topic${!q && k === topic ? ' on' : ''}" data-topic="${k}"><i>${ico}</i><span>${esc(L() ? pt : en)}</span></button>`).join('');
    const words = q.split(/\s+/).filter(Boolean);
    const list = words.length ? RULES.filter((r) => words.every((w) => haystack.get(r.id).includes(w))) : RULES.filter((r) => r.topic === topic);
    const head = words.length ? '' : (() => { const tp = TOPICS.find(([k]) => k === topic); return `<h3 class="rules-h"><i>${tp[1]}</i> ${esc(L() ? tp[3] : tp[2])}</h3>`; })();
    $('#rules-body', el).innerHTML = head + (list.length ? list.map(cardHtml).join('') : `<p class="muted rules-none">${u('none')}</p>`);
  }

  function open(target) {
    if (target) {
      const r = RULES.find((x) => x.id === target);
      if (r) { topic = r.topic; query = ''; $('#rules-q', el).value = ''; }
      else if (TOPICS.some(([k]) => k === target)) { topic = target; query = ''; $('#rules-q', el).value = ''; }
    }
    hideBack();
    el.classList.remove('hidden');
    render();
    const focus = target && $(`#rule-${CSS.escape(target)}`, el);
    if (focus) { focus.scrollIntoView({ block: 'start' }); flash(focus); }
    else if (lastEntry && !target) $(`#rule-${CSS.escape(lastEntry)}`, el)?.scrollIntoView({ block: 'center' });
    else $('#rules-body', el).scrollTop = 0;
  }
  const close = () => el.classList.add('hidden');
  const isOpen = () => !el.classList.contains('hidden');

  function flash(node) {
    node.classList.remove('rule-flash');
    void node.offsetWidth; // restart the animation
    node.classList.add('rule-flash');
    setTimeout(() => node.classList.remove('rule-flash'), 2600);
  }
  function hideBack() { back.classList.add('hidden'); clearTimeout(backTimer); }
  function showBack() {
    back.classList.remove('hidden');
    clearTimeout(backTimer);
    backTimer = setTimeout(hideBack, 20000);
  }

  // Jump to a control in the game: open its tab, scroll to it, light it up.
  function go(key) {
    const link = LINKS[key];
    if (!link) return;
    close();
    if (link.tab) showTab(link.tab);
    else if (window.matchMedia('(max-width: 800px)').matches) document.querySelector('.mobile-tabs [data-mtab="map"]')?.click();
    requestAnimationFrame(() => {
      const node = [...document.querySelectorAll(link.sel)].find((n) => n.offsetParent !== null);
      if (!node) { toast(u('missing')); showBack(); return; }
      node.scrollIntoView({ behavior: 'smooth', block: 'center' });
      flash(node);
      showBack();
    });
  }

  el.addEventListener('click', (e) => {
    if (e.target === el) return close();
    const tp = e.target.closest('[data-topic]')?.dataset.topic;
    if (tp) {
      topic = tp; query = ''; $('#rules-q', el).value = ''; lastEntry = null;
      render();
      $('#rules-body', el).scrollTop = 0;
      return;
    }
    const card = e.target.closest('.rule-card');
    if (card) lastEntry = card.id.slice(5);
    const page = e.target.closest('[data-page]')?.dataset.page;
    if (page) return openBook(Number(page));
    const g = e.target.closest('[data-go]')?.dataset.go;
    if (g) go(g);
  });
  $('#rules-close', el).onclick = close;
  $('#rules-q', el).addEventListener('input', (e) => { query = e.target.value; render(); });
  back.onclick = () => open();
  document.addEventListener('keydown', (e) => {
    if (!getState()?.isGM) return;
    if (e.key === 'Escape' && isOpen() && document.getElementById('book')?.classList.contains('hidden')) return close();
    if (e.target.closest('input, textarea, select, [contenteditable]')) return;
    if ((e.key === 'r' || e.key === 'R') && !e.ctrlKey && !e.metaKey && !e.altKey) isOpen() ? close() : open();
  }, true); // capture: decide before the book's own Escape handler closes it

  // Session guide: tapping a step's text opens the matching rule.
  document.getElementById('guide')?.addEventListener('click', (e) => {
    if (e.target.closest('input, button')) return;
    const step = e.target.closest('.guide-step')?.dataset.step;
    if (GUIDE_RULE[step]) open(GUIDE_RULE[step]);
  });
  onLang(() => { if (isOpen()) render(); else back.textContent = u('back'); });

  return { open, close };
}
