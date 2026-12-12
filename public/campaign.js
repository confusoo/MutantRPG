// Zone tab (phase, sector, initiative, Ark) and GM tab (rulebook, bookmarks, session guide).
import { PHASES, GUIDE } from './guide.js';
import { t } from './i18n.js';

const DEFAULT_PAGES = Object.fromEntries(GUIDE.flatMap((g) => g.steps.map(([id, , , pt]) => [id, pt])));

// Some PDFs (including some printings of the Brazilian edition) store their text in a
// shifted font encoding, so extracted words look like 'Ê±½6' instead of 'Você'.
// Decode a word when doing so gives clearly more plain letters than leaving it.
const letters = (w) => (w.match(/[a-zA-Z]/g) || []).length;
function fixWord(w) {
  if (!/[\u00a0-\u00ff\u2030]/.test(w)) return w;
  const d = [...w].map((ch) => (ch === '\u2030' ? '—' : ch.charCodeAt(0) >= 0x21 && ch.charCodeAt(0) <= 0xff ? String.fromCharCode(0x120 - ch.charCodeAt(0)) : ch)).join('');
  return letters(d) > letters(w) ? d : w;
}
let decodedWords = 0;
const fixText = (t) => t.replace(/\S+/g, (w) => { const d = fixWord(w); if (d !== w) decodedWords++; return d; });
const fold = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function initCampaign({ $, $$, esc, send, toast, getState, getSeat, getCode, showTab }) {
  const S = () => getState();
  const C = () => S().campaign;
  const keepFocus = (el) => el === document.activeElement;

  // ---------- phase ----------
  const buildPhases = () => ($('#phases').innerHTML = PHASES.map(([k, n]) => `<button class="btn" data-phase="${k}">${t(n)}</button>`).join(''));
  buildPhases();
  $('#phases').onclick = (e) => {
    const k = e.target.dataset.phase;
    if (k && S().isGM) send('camp:phase', { phase: k });
  };

  // ---------- sector ----------
  const pushSector = () => send('camp:sector', { name: $('#sec-name').value, rot: Number($('#sec-rot').value), notes: $('#sec-notes').value });
  $('#sec-name').onchange = pushSector;
  $('#sec-rot').onchange = pushSector;
  $('#sec-notes').onchange = pushSector;
  $('#rot-gain').onclick = () => {
    const playerId = S().isGM ? $('#rot-who').value : S().me;
    if (!playerId) return toast('No mutant picked.');
    send('rot:gain', { playerId });
  };
  $('#thr-roll').onclick = () => send('threat', { level: Number($('#thr-level').value), night: $('#thr-night').checked, artifacts: $('#thr-art').checked });
  $('#thr-type').onclick = () => send('quick', { kind: 'd6', secret: true, label: 'Threat type' });

  // ---------- initiative ----------
  const initList = () => C().init.list.map((x) => ({ ...x }));
  $('#init-fill').onclick = () => {
    const list = initList();
    for (const t of S().tokens) if (!list.some((x) => x.id === t.id)) list.push({ id: t.id, name: t.label, value: 0, color: t.color });
    send('init:set', { list });
  };
  $('#init-draw').onclick = () => (C().init.list.length ? send('init:draw', {}) : toast('Add fighters first.'));
  $('#init-next').onclick = () => send('init:next', { dir: 1 });
  $('#init-prev').onclick = () => send('init:next', { dir: -1 });
  $('#init-clear').onclick = () => send('init:set', { list: [], round: 0, turn: 0 });
  $('#init-list').addEventListener('change', (e) => {
    const id = e.target.dataset.initv;
    if (!id) return;
    send('init:set', { list: initList().map((x) => (x.id === id ? { ...x, value: Number(e.target.value) } : x)) });
  });
  $('#init-list').addEventListener('click', (e) => {
    const id = e.target.dataset.initdel;
    if (id) send('init:set', { list: initList().filter((x) => x.id !== id) });
  });

  // ---------- Ark ----------
  const arkPayload = (patch = {}) => ({ ...C().ark, projects: C().ark.projects.map((p) => ({ ...p })), ...patch });
  $$('[data-ark]').forEach((el) => (el.onchange = () => send('camp:ark', arkPayload({ [el.dataset.ark]: Number(el.value) }))));
  $('#proj-form').onsubmit = (e) => {
    e.preventDefault();
    const name = e.target.name.value.trim();
    if (!name) return;
    const a = arkPayload();
    a.projects.push({ name, progress: 0, needed: Number(e.target.needed.value) || 5 });
    send('camp:ark', a);
    e.target.name.value = '';
  };
  $('#projects').addEventListener('click', (e) => {
    const { pj, act } = e.target.dataset;
    if (!pj) return;
    const a = arkPayload();
    const p = a.projects.find((x) => x.id === pj);
    if (act === 'plus') { p.progress = Math.min(p.needed, p.progress + 1); p.done = p.progress >= p.needed; }
    if (act === 'minus') { p.progress = Math.max(0, p.progress - 1); p.done = false; }
    if (act === 'del') a.projects = a.projects.filter((x) => x.id !== pj);
    send('camp:ark', a);
  });

  // ---------- rulebook (GM's own PDF, loaded only in the GM's browser) ----------
  let pdf = null, pdfFor = null, pageNo = 1, zoom = 1.3, pagesText = null, rendering = null;
  const bookUrl = () => {
    const seat = getSeat();
    return `/api/rooms/${getCode()}/book?pid=${encodeURIComponent(seat.playerId)}&key=${encodeURIComponent(seat.key)}`;
  };
  async function loadPdf() {
    if (pdf && pdfFor === getCode()) return pdf;
    const lib = await import('/vendor/pdfjs/pdf.min.mjs');
    lib.GlobalWorkerOptions.workerSrc = '/vendor/pdfjs/pdf.worker.min.mjs';
    toast('Opening your book…');
    pdf = await lib.getDocument({ url: bookUrl() }).promise;
    pdfFor = getCode();
    pagesText = null;
    $('#bk-total').textContent = `/ ${pdf.numPages}`;
    return pdf;
  }
  async function renderPage() {
    const doc = await loadPdf();
    pageNo = Math.max(1, Math.min(doc.numPages, pageNo));
    $('#bk-page').value = pageNo;
    if (rendering) await rendering.promise.catch(() => {});
    const page = await doc.getPage(pageNo);
    const fitW = Math.min(1060, window.innerWidth - 30);
    const base = page.getViewport({ scale: 1 });
    const scale = (fitW / base.width) * zoom * (window.devicePixelRatio || 1);
    const vp = page.getViewport({ scale });
    const cv = $('#bk-canvas');
    cv.width = vp.width;
    cv.height = vp.height;
    cv.style.width = `${vp.width / (window.devicePixelRatio || 1)}px`;
    rendering = page.render({ canvasContext: cv.getContext('2d'), viewport: vp, canvas: cv });
    await rendering.promise.catch(() => {});
  }
  async function openBook(page) {
    if (!C().hasBook) return toast('Upload your PDF first.');
    if (page) pageNo = page;
    $('#book').classList.remove('hidden');
    try { await renderPage(); } catch (err) { console.error(err); toast('Could not open the book.'); }
  }
  $('#book-open').onclick = () => openBook();
  $('#bk-close').onclick = () => $('#book').classList.add('hidden');
  $('#bk-prev').onclick = () => { pageNo--; renderPage(); };
  $('#bk-next').onclick = () => { pageNo++; renderPage(); };
  $('#bk-page').onchange = (e) => { pageNo = Number(e.target.value) || 1; renderPage(); };
  $('#bk-zoom-in').onclick = () => { zoom = Math.min(3, zoom * 1.2); renderPage(); };
  $('#bk-zoom-out').onclick = () => { zoom = Math.max(0.4, zoom / 1.2); renderPage(); };
  $('#bk-mark').onclick = () => {
    const label = prompt(t('Bookmark page {n} as:', { n: pageNo }), '');
    if (label !== null) send('bookmark:add', { label, page: pageNo });
  };
  document.addEventListener('keydown', (e) => {
    if ($('#book').classList.contains('hidden') || e.target.tagName === 'INPUT') return;
    if (e.key === 'ArrowRight') $('#bk-next').click();
    if (e.key === 'ArrowLeft') $('#bk-prev').click();
    if (e.key === 'Escape') $('#bk-close').click();
  });

  $('#book-file').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const seat = getSeat();
    toast('Uploading {n} MB…', { n: Math.round(file.size / 1e6) });
    const res = await fetch(`/api/rooms/${getCode()}/book`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/pdf', 'x-player-id': seat.playerId, 'x-key': seat.key },
      body: file,
    }).then((r) => r.json()).catch(() => ({ error: 'Upload failed.' }));
    e.target.value = '';
    if (res.error) return toast(res.error);
    pdf = null;
    toast('Book uploaded.');
  };
  $('#book-remove').onclick = async () => {
    if (!confirm(t('Remove the rulebook from the server?'))) return;
    const seat = getSeat();
    await fetch(`/api/rooms/${getCode()}/book`, { method: 'DELETE', headers: { 'x-player-id': seat.playerId, 'x-key': seat.key } });
    pdf = null;
  };

  async function extractText() {
    if (pagesText) return pagesText;
    const doc = await loadPdf();
    const out = [];
    for (let i = 1; i <= doc.numPages; i++) {
      if (i % 25 === 1) $('#book-results').innerHTML = `<li><small>${t('Reading page {i} of {n}…', { i, n: doc.numPages })}</small></li>`;
      const tc = await (await doc.getPage(i)).getTextContent();
      out.push(fixText(tc.items.map((it) => it.str).join(' ')).replace(/\s+/g, ' '));
    }
    return (pagesText = out);
  }
  $('#book-search').onsubmit = async (e) => {
    e.preventDefault();
    const q = fold($('#book-q').value.trim());
    if (!q) return;
    if (!C().hasBook) return toast('Upload your PDF first.');
    const texts = await extractText();
    const hits = [];
    // In shifted-font PDFs the letter "s" is lost on extraction, so match without it there.
    const lossy = decodedWords > 500;
    const key = (str) => (lossy ? str.replace(/s/g, '') : str);
    const qk = key(q);
    texts.forEach((t, i) => {
      t = t.normalize('NFC');
      const folded = fold(t); // NFC accented letters fold to one letter, so positions line up with t
      const pos = [];
      let low = '';
      for (let j = 0; j < folded.length; j++) if (!lossy || folded[j] !== 's') { low += folded[j]; pos.push(j); }
      pos.push(folded.length);
      let at = low.indexOf(qk), n = 0;
      while (qk && at >= 0 && n < 2 && hits.length < 60) {
        const a = pos[at], z = pos[at + qk.length - 1] + 1, from = Math.max(0, a - 50);
        hits.push({ page: i + 1, html: `${esc(t.slice(from, a))}<mark>${esc(t.slice(a, z))}</mark>${esc(t.slice(z, z + 70))}` });
        at = low.indexOf(qk, at + qk.length);
        n++;
      }
    });
    $('#book-results').innerHTML = hits.length
      ? hits.map((h) => `<li data-page="${h.page}"><b>p.${h.page}</b><small>…${h.html}…</small></li>`).join('')
      : `<li><small>${t('Nothing found.')}</small></li>`;
  };
  $('#book-results').onclick = (e) => { const p = e.target.closest('[data-page]')?.dataset.page; if (p) openBook(Number(p)); };

  // ---------- bookmarks ----------
  $('#bm-form').onsubmit = (e) => {
    e.preventDefault();
    const page = Number(e.target.page.value);
    if (!page) return toast('Which page?');
    send('bookmark:add', { label: e.target.label.value, page });
    e.target.reset();
  };
  $('#bookmarks').onclick = (e) => {
    const del = e.target.dataset.bmdel;
    if (del) return send('bookmark:remove', { id: del });
    const p = e.target.closest('[data-page]')?.dataset.page;
    if (p) openBook(Number(p));
  };

  // ---------- guide ----------
  const buildGuide = () => ($('#guide').innerHTML = GUIDE.map((g) => `
    <div class="guide-phase" data-gphase="${g.phase}">${esc(t(g.title))}</div>
    ${g.steps.map(([id, title, text, pt]) => `
      <div class="guide-step" data-step="${id}">
        <input type="checkbox" data-gdone="${id}" />
        <p><b>${esc(t(title))}</b>${esc(t(text))}</p>
        <input type="number" min="1" placeholder="${pt || t('page')}" data-gpage="${id}" title="${t('PDF page in your book')}" />
        <button class="btn" data-gopen="${id}" title="${t('Open that page')}">📖</button>
      </div>`).join('')}`).join(''));
  buildGuide();
  $('#guide').addEventListener('change', (e) => {
    const { gdone, gpage } = e.target.dataset;
    if (gdone) send('guide:set', { step: gdone, done: e.target.checked });
    if (gpage) send('guide:set', { step: gpage, page: Number(e.target.value) || 0 });
  });
  $('#guide').addEventListener('click', (e) => {
    const id = e.target.dataset.gopen;
    if (!id) return;
    const page = C().guidePages[id] || DEFAULT_PAGES[id];
    if (!page) return toast('Type the page number from your book first.');
    openBook(page);
  });
  $('#guide-reset').onclick = () => confirm(t('Untick every step for a new session?')) && send('guide:reset', {});

  // ---------- render ----------
  function render() {
    const s = S(), c = C();
    const phaseName = PHASES.find(([k]) => k === c.phase)?.[1] || '';
    $('#phase-banner').textContent = t(phaseName) + (c.sector.name ? ` · ${c.sector.name}` : '') + (c.phase !== 'ark' && c.phase !== 'home' ? ` · Rot ${c.sector.rot}` : '');
    $$('#phases button').forEach((b) => b.classList.toggle('on', b.dataset.phase === c.phase));
    if (!keepFocus($('#sec-name'))) $('#sec-name').value = c.sector.name;
    $('#sec-rot').value = c.sector.rot;
    if (s.isGM && !keepFocus($('#sec-notes'))) $('#sec-notes').value = c.sector.notes || '';

    const i = c.init;
    $('#init-round').textContent = i.list.length && i.round ? t('· round {n}', { n: i.round }) : '';
    const ROT_HINT = ['Rot oasis: no Rot here.', 'Weak Rot: one Rot point per day.', 'Strong Rot: one Rot point per hour.', 'Rot hotspot: one Rot point per minute.'];
    $('#rot-hint').textContent = `${t(ROT_HINT[c.sector.rot] || '')} ${t('Taking a Rot point rolls one die per Rot point you carry; each 1 is Strength damage.')}`;
    if (s.isGM) {
      const sel = $('#rot-who'), cur = sel.value;
      sel.innerHTML = s.players.filter((p) => !p.isGM && s.sheets[p.id]).map((p) => `<option value="${p.id}">${esc(s.sheets[p.id].name || p.name)}</option>`).join('');
      if (cur) sel.value = cur;
    }
    $('#init-list').innerHTML = i.list.length
      ? i.list.map((x, n) => `<li class="${i.round && n === i.turn ? 'now' : ''}"><span class="dot" style="background:${x.color}"></span><span class="n">${esc(x.name)}</span>${
          s.isGM ? `<input type="number" min="0" max="99" value="${x.value}" data-initv="${x.id}" /><button class="btn" data-initdel="${x.id}" style="padding:2px 8px">✕</button>` : `<span class="card-v">${x.value || '–'}</span>`
        }</li>`).join('')
      : `<li><span class="muted">${t('No fight going on.')}</span></li>`;

    for (const el of $$('[data-ark]')) if (!keepFocus(el)) el.value = c.ark[el.dataset.ark];
    $('#projects').innerHTML = c.ark.projects.map((p) => `<li class="${p.done ? 'done' : ''}"><span>${esc(p.name)}</span><div class="bar"><i style="width:${(100 * p.progress) / p.needed}%"></i></div><small>${p.progress}/${p.needed}</small>${
      s.isGM ? `<button class="btn" data-pj="${p.id}" data-act="minus">−</button><button class="btn" data-pj="${p.id}" data-act="plus">+</button><button class="btn" data-pj="${p.id}" data-act="del">✕</button>` : ''
    }</li>`).join('');

    if (!s.isGM) return;
    $('#book-status').textContent = t(c.hasBook
      ? 'Your book is uploaded. Only you can open it. Search, bookmark pages, and link guide steps to pages.'
      : 'Upload the PDF you own. It stays on this server, only you can open it, and it is never shared with players.');
    $('#bookmarks').innerHTML = c.bookmarks.length
      ? c.bookmarks.map((b) => `<li data-page="${b.page}"><b>p.${b.page}</b><small>${esc(b.label)}</small><button class="btn" data-bmdel="${b.id}">✕</button></li>`).join('')
      : `<li><small>${t('No bookmarks yet. Use ★ while reading.')}</small></li>`;
    for (const el of $$('[data-gdone]')) el.checked = !!c.guideDone[el.dataset.gdone];
    for (const el of $$('[data-gpage]')) if (!keepFocus(el)) el.value = c.guidePages[el.dataset.gpage] || '';
    for (const el of $$('.guide-step')) el.classList.toggle('done', !!c.guideDone[el.dataset.step]);
    for (const el of $$('.guide-phase')) el.style.textDecoration = el.dataset.gphase === c.phase ? 'underline' : '';
  }

  return { render, openBook, rebuild: () => { buildPhases(); buildGuide(); } };
}
