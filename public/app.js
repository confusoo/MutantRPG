import { MapView } from './map.js';
import { initSectors } from './sectors-ui.js';
import { initCampaign } from './campaign.js';
import { ATTRS, SKILLS, ROLES, CONDITIONS } from '/shared/sheet.js';

const socket = io();
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

let S = null; // latest state from server
let code = null;
const pool = { base: 0, skill: 0, gear: 0, attr: null };

// ---------- saved seats (one per game code) ----------
const seats = {
  all: () => JSON.parse(localStorage.getItem('zt:seats') || '{}'),
  get: (c) => seats.all()[c],
  set: (c, v) => localStorage.setItem('zt:seats', JSON.stringify({ ...seats.all(), [c]: v })),
  drop: (c) => { const a = seats.all(); delete a[c]; localStorage.setItem('zt:seats', JSON.stringify(a)); },
};

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.add('hidden'), 2500);
}
const send = (event, payload) =>
  new Promise((resolve) => socket.emit(event, payload, (res) => { if (res?.error) toast(res.error); resolve(res); }));

// ---------- join screen ----------
const params = new URLSearchParams(location.search);
$('#j-code').value = params.get('room') || '';
$('#j-name').value = localStorage.getItem('zt:name') || '';

function renderRecent() {
  const all = seats.all();
  $('#j-recent').innerHTML = Object.entries(all)
    .slice(-4)
    .map(([c, s]) => `<button class="btn" data-rejoin="${esc(c)}">Back to ${esc(c)} as ${esc(s.name)}${s.gm ? ' (GM)' : ''}</button>`)
    .join('');
}
renderRecent();
$('#j-recent').addEventListener('click', (e) => {
  const c = e.target.closest('[data-rejoin]')?.dataset.rejoin;
  if (c) enter(c);
});

$('#j-create').onclick = async () => {
  const name = $('#j-name').value.trim();
  if (!name) return ($('#j-error').textContent = 'Pick a name first.');
  localStorage.setItem('zt:name', name);
  const res = await send('room:create', { name });
  if (res?.code) {
    seats.set(res.code, { playerId: res.playerId, key: res.key, name, gm: true });
    enter(res.code);
  }
};
$('#j-join').onclick = () => {
  const name = $('#j-name').value.trim();
  const c = $('#j-code').value.trim().toUpperCase();
  if (!c) return ($('#j-error').textContent = 'Type the game code your GM gave you.');
  if (!name && !seats.get(c)) return ($('#j-error').textContent = 'Pick a name first.');
  localStorage.setItem('zt:name', name);
  enter(c, name);
};

async function enter(c, name) {
  const seat = seats.get(c) || {};
  const res = await new Promise((r) => socket.emit('room:join', { code: c, name: name || seat.name, playerId: seat.playerId, key: seat.key }, r));
  if (res?.error) {
    $('#j-error').textContent = res.error;
    if (res.error.startsWith('No game')) seats.drop(c);
    renderRecent();
    return;
  }
  code = res.code;
  seats.set(code, { playerId: res.playerId, key: res.key, name: name || seat.name, gm: seat.gm });
  history.replaceState(null, '', `?room=${code}`);
  $('#join').classList.add('hidden');
  $('#game').classList.remove('hidden');
  $('#room-code').textContent = code;
  socket.emit('handout:get', {});
}

socket.on('connect', () => { if (code) enter(code); });

// ---------- map ----------
const mapView = new MapView($('#map'), {
  moveToken: (id, x, y) => send('token:move', { id, x, y }),
  ping: (x, y) => send('ping', { x, y }),
  paintFog: (cells, reveal) => send('fog:set', { cells, reveal }),
});
socket.on('map:bg', ({ dataUrl }) => mapView.setBg(dataUrl));
socket.on('ping', ({ x, y, color }) => mapView.addPing(x, y, color));
function setTool(tool) {
  $$('[data-tool]').forEach((x) => x.classList.toggle('on', x.dataset.tool === tool));
  mapView.setTool(tool);
}
$$('[data-tool]').forEach((b) => (b.onclick = () => setTool(b.dataset.tool)));
const sectors = initSectors({ $, $$, esc, send, toast, mapView, getState: () => S, setTool });
$('#fit').onclick = () => mapView.fit();

// ---------- state ----------
socket.on('state', (state) => {
  const first = !S;
  S = state;
  document.body.classList.toggle('gm', S.isGM);
  mapView.setState(S);
  renderWho();
  renderLog();
  renderSheetPicker(first);
  fillSheet();
  renderTable();
  campaign.render();
  sectors.render();
});

const playerById = (id) => S.players.find((p) => p.id === id);

function renderWho() {
  $('#who').innerHTML = S.players
    .map((p) => `<span class="${p.online ? '' : 'off'}" style="background:${p.color}" title="${esc(p.name)}${p.isGM ? ' (GM)' : ''}">${esc(p.name.slice(0, 2).toUpperCase())}</span>`)
    .join('');
}

// ---------- log ----------
const seen = new Set();
function diceHtml(vals, cls, fresh) {
  return vals
    .map((v) => `<span class="die ${cls} ${v === 6 ? 'six' : ''} ${v === 1 && cls !== 'skill' && cls !== 'neg' ? 'one' : ''} ${fresh ? 'new' : ''}">${v === 6 ? '☢' : v}</span>`)
    .join('');
}
function entryHtml(e) {
  const fresh = !seen.has(e.id + (e.pushed ? 'p' : ''));
  seen.add(e.id + (e.pushed ? 'p' : ''));
  const style = `style="--c:${e.color || 'var(--line)'}"`;
  const secret = e.secret ? ' secret' : '';
  if (e.type === 'system') return `<div class="entry system">${esc(e.text)}</div>`;
  if (e.type === 'chat') return `<div class="entry" ${style}><span class="by">${esc(e.name)}:</span> ${esc(e.text)}</div>`;
  if (e.type === 'quick')
    return `<div class="entry${secret}" ${style}><div class="roll-head"><span class="by">${esc(e.name)}</span><span class="roll-label">${esc(e.label || e.kind.toUpperCase())}${e.secret ? ' · secret' : ''}</span></div><div class="big-quick">${esc(e.value)}${e.label === 'Threat type' ? `<small>${['', 'Humanoid', 'Humanoid', 'Monster', 'Monster', 'Monster', 'Phenomenon'][Number(e.value)]}</small>` : ''}</div></div>`;
  if (e.type === 'ones') {
    const res = e.rot ? (e.ones ? `${e.ones} Strength damage` : 'No damage') : `${e.ones} × 1`;
    return `<div class="entry${secret}" ${style}><div class="roll-head"><span class="by">${esc(e.name)}</span><span class="roll-label">${esc(e.label)}</span></div><div class="dice">${diceHtml(e.vals, 'base', fresh)}</div><div class="roll-foot"><span>${res}</span></div></div>`;
  }
  if (e.type === 'threat') {
    const res = [e.ones ? `Threat! (${e.ones} × 1, the more the worse)` : 'No threat', e.artifacts ? (e.sixes ? `${e.sixes} artifact${e.sixes > 1 ? 's' : ''}` : 'no artifacts') : null].filter(Boolean).join(' · ');
    return `<div class="entry${secret}" ${style}><div class="roll-head"><span class="by">Threat roll</span><span class="roll-label">${e.vals.length} dice${e.night ? ' · night' : ''}${e.secret ? ' · secret' : ''}</span></div><div class="dice">${diceHtml(e.vals, 'base', fresh)}</div><div class="roll-foot"><span>${res}</span></div></div>`;
  }
  const mine = e.by === S.me || S.isGM;
  const attrName = ATTRS.find(([k]) => k === e.attr)?.[1];
  let foot = '';
  if (e.pushed) {
    const bits = ['Pushed'];
    if (e.trauma) bits.push(`${e.trauma} damage${attrName ? ' to ' + attrName : ''}, +${e.trauma} MP`);
    if (e.gearDamage) bits.push(`gear bonus −${e.gearDamage}`);
    foot = `<span>${bits.join(' · ')}</span>`;
  } else if (mine) foot = `<span></span><button class="btn push" data-push="${e.id}">Push</button>`;
  return `<div class="entry${secret}" ${style}>
    <div class="roll-head"><span class="by">${esc(e.name)}</span><span class="roll-label">${esc(e.label || 'Roll')}${e.secret ? ' · secret' : ''}</span><span class="succ ${e.successes ? '' : 'zero'}">${e.successes}</span></div>
    <div class="dice">${diceHtml(e.base, 'base', fresh)}${diceHtml(e.skill, e.negative ? 'neg' : 'skill', fresh)}${diceHtml(e.gear, 'gear', fresh)}</div>
    ${foot ? `<div class="roll-foot">${foot}</div>` : ''}
  </div>`;
}
function renderLog() {
  const el = $('#log');
  const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
  el.innerHTML = S.log.map(entryHtml).join('');
  if (atBottom) el.scrollTop = el.scrollHeight;
}
$('#log').addEventListener('click', (e) => {
  const id = e.target.closest('[data-push]')?.dataset.push;
  if (id) send('roll:push', { id });
});

// ---------- dice pool ----------
function renderPool() {
  $('#n-base').textContent = pool.base;
  $('#n-skill').textContent = pool.skill;
  $('#n-gear').textContent = pool.gear;
  $('.pool-col.skill').classList.toggle('negative', pool.skill < 0);
}
$$('.step button').forEach((b) => (b.onclick = () => {
  const d = b.dataset.d;
  const min = d === 'skill' ? -12 : 0;
  pool[d] = Math.max(min, Math.min(12, pool[d] + Number(b.dataset.v)));
  renderPool();
}));
$('#r-clear').onclick = () => {
  Object.assign(pool, { base: 0, skill: 0, gear: 0, attr: null });
  $('#r-label').value = '';
  renderPool();
};
$('#r-roll').onclick = async () => {
  const res = await send('roll', { ...pool, label: $('#r-label').value, secret: $('#r-secret').checked });
  if (res?.ok) $('#log').scrollTop = 1e9;
};
$$('[data-quick]').forEach((b) => (b.onclick = () => send('quick', { kind: b.dataset.quick, secret: $('#r-secret').checked })));
$('#chat').onsubmit = (e) => {
  e.preventDefault();
  const text = $('#chat-in').value.trim();
  if (!text) return;
  send('chat', { text });
  $('#chat-in').value = '';
};

// ---------- sheet ----------
let sheetId = null;
function sheetTemplate() {
  const attrs = ATTRS.map(([k, n]) => `
    <div class="attr" data-attr="${k}">
      <h4>${n} <span class="cur" data-cur="${k}"></span></h4>
      <div class="pair">
        <label>Rating<input type="number" min="0" max="10" data-f="attrs.${k}" /></label>
        <label>Damage<input type="number" min="0" max="10" data-f="dmg.${k}" /></label>
      </div>
    </div>`).join('');
  const skills = SKILLS.map(([k, n, a]) => `
    <div class="skill-row"><span>${n} <small>${a.toUpperCase()}</small></span>
      <input type="number" min="-5" max="10" data-f="skills.${k}" />
      <button type="button" class="rollbtn" data-rollskill="${k}" title="Load into dice pool">🎲</button></div>`).join('');
  return `
    <fieldset><legend>Mutant</legend>
      <div class="grid2">
        <label>Name<input data-f="name" maxlength="40" /></label>
        <label>Role<select data-f="role">${ROLES.map((r) => `<option>${r}</option>`).join('')}</select></label>
      </div>
      <label>Big dream<input data-f="dream" maxlength="200" /></label>
    </fieldset>
    <fieldset><legend>Attributes</legend><div class="attrs">${attrs}</div></fieldset>
    <fieldset><legend>Skills</legend>${skills}
      <div class="skill-row"><input data-f="roleSkill.name" placeholder="Role skill" maxlength="30" />
        <input type="number" min="-5" max="10" data-f="roleSkill.value" />
        <button type="button" class="rollbtn" data-rollskill="@role">🎲</button></div>
      <label>Role skill uses<select data-f="roleSkill.attr">${ATTRS.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label>
    </fieldset>
    <fieldset><legend>Points</legend>
      <div class="nums">
        <label>Mutation<input type="number" min="0" data-f="mp" /></label>
        <label>Rot<input type="number" min="0" data-f="rot" /></label>
        <label>Perm. rot<input type="number" min="0" data-f="rotPerm" /></label>
        <label>XP<input type="number" min="0" data-f="xp" /></label>
      </div>
      <div class="conds">${CONDITIONS.map(([k, n]) => `<label class="check"><input type="checkbox" data-f="cond.${k}" /> ${n}</label>`).join('')}</div>
    </fieldset>
    <fieldset><legend>Mutations</legend><textarea data-f="mutations"></textarea></fieldset>
    <fieldset><legend>Talents</legend><textarea data-f="talents"></textarea></fieldset>
    <fieldset><legend>Gear &amp; grub</legend><textarea data-f="gear" placeholder="Weapons (bonus, damage), armor, grub, water, bullets…"></textarea></fieldset>
    <fieldset><legend>Relationships</legend><textarea data-f="relationships"></textarea></fieldset>
    <fieldset><legend>Notes</legend><textarea data-f="notes"></textarea></fieldset>`;
}
$('#sheet').innerHTML = sheetTemplate();

const getPath = (o, p) => p.split('.').reduce((a, k) => a?.[k], o);
const setPath = (o, p, v) => { const ks = p.split('.'); const last = ks.pop(); ks.reduce((a, k) => a[k], o)[last] = v; };

function renderSheetPicker(first) {
  const pcs = S.players.filter((p) => !p.isGM && S.sheets[p.id]);
  if (!sheetId || !S.sheets[sheetId] || first) sheetId = S.sheets[S.me] ? S.me : pcs[0]?.id || null;
  $('#sheet-who').innerHTML = pcs.map((p) => `<option value="${p.id}" ${p.id === sheetId ? 'selected' : ''}>${esc(S.sheets[p.id].name || p.name)}${p.id === S.me ? ' (you)' : ''}</option>`).join('');
}
$('#sheet-who').onchange = (e) => { sheetId = e.target.value; fillSheet(true); };

let pending = null; // local edits not yet echoed back
function fillSheet(force) {
  const sheet = pending && pending.id === sheetId ? pending.sheet : S.sheets[sheetId];
  const form = $('#sheet');
  if (!sheet) { form.classList.add('hidden'); $('#sheet-ro').textContent = S.isGM ? 'No players yet.' : ''; return; }
  form.classList.remove('hidden');
  const ro = !(S.isGM || sheetId === S.me);
  form.dataset.ro = ro ? '1' : '0';
  $('#sheet-ro').textContent = ro ? 'read only' : '';
  for (const el of $$('[data-f]', form)) {
    if (!force && el === document.activeElement) continue;
    const v = getPath(sheet, el.dataset.f);
    if (el.type === 'checkbox') el.checked = !!v;
    else el.value = v ?? '';
  }
  for (const [k] of ATTRS) {
    const cur = sheet.attrs[k] - sheet.dmg[k];
    $(`[data-cur="${k}"]`).textContent = `${cur}/${sheet.attrs[k]}`;
    $(`[data-attr="${k}"]`).classList.toggle('broken', sheet.attrs[k] > 0 && cur <= 0);
  }
}

let sheetTimer = null;
$('#sheet').addEventListener('input', (e) => {
  const f = e.target.dataset.f;
  if (!f || $('#sheet').dataset.ro === '1') return;
  const base = pending && pending.id === sheetId ? pending.sheet : structuredClone(S.sheets[sheetId]);
  const v = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'number' ? Number(e.target.value) : e.target.value;
  setPath(base, f, v);
  pending = { id: sheetId, sheet: base };
  clearTimeout(sheetTimer);
  sheetTimer = setTimeout(async () => {
    const p = pending;
    pending = null;
    await send('sheet:update', { playerId: p.id, sheet: p.sheet });
  }, 350);
});

$('#sheet').addEventListener('click', (e) => {
  const k = e.target.closest('[data-rollskill]')?.dataset.rollskill;
  if (!k) return;
  const sheet = S.sheets[sheetId];
  let attr, value, label;
  if (k === '@role') {
    ({ attr, value, name: label } = sheet.roleSkill);
  } else {
    [, label, attr] = SKILLS.find(([s]) => s === k);
    value = sheet.skills[k];
  }
  Object.assign(pool, { base: Math.max(0, sheet.attrs[attr] - sheet.dmg[attr]), skill: value, gear: 0, attr });
  $('#r-label').value = label || 'Role skill';
  renderPool();
  showTab('log');
  toast('Dice loaded. Add gear dice, then Roll.');
});

// ---------- table tab ----------
function renderTable() {
  $('#players').innerHTML = S.players
    .map((p) => `<li class="${p.online ? '' : 'off'}"><span class="dot" style="background:${p.color}"></span>${esc(p.name)}${p.isGM ? ' · GM' : ''}${p.id === S.me ? ' · you' : ''}${S.isGM && !p.isGM ? ` <button class="btn" data-kick="${p.id}" style="margin-left:auto;padding:2px 8px">Remove</button>` : ''}</li>`)
    .join('');
  const ownerSel = $('#tok-form [name=owner]');
  const cur = ownerSel.value;
  ownerSel.innerHTML = '<option value="">No owner</option>' + S.players.filter((p) => !p.isGM).map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join('');
  ownerSel.value = cur;
  $('#tok-list').innerHTML = S.tokens
    .filter((t) => S.isGM || t.owner === S.me)
    .map((t) => `<li><span class="dot" style="background:${t.color}"></span><span>${esc(t.label)}${t.hidden ? ' (hidden)' : ''}</span>
      ${S.isGM ? `<button class="btn" data-tok-hide="${t.id}">${t.hidden ? 'Show' : 'Hide'}</button>` : ''}
      <button class="btn" data-tok-del="${t.id}">✕</button></li>`)
    .join('');
  $('#my-token').disabled = S.tokens.some((t) => t.owner === S.me);
  if (S.isGM) {
    for (const [id, k] of [['#m-grid', 'grid'], ['#m-cols', 'cols'], ['#m-rows', 'rows']]) if (document.activeElement !== $(id)) $(id).value = S.map[k];
    $('#m-fog').checked = S.map.fog;
  }
}

function viewCenterCell() {
  const c = $('#map');
  const w = { x: (c.clientWidth / 2 - mapView.cam.x) / mapView.cam.z, y: (c.clientHeight / 2 - mapView.cam.y) / mapView.cam.z };
  return { x: Math.floor(w.x / S.map.grid), y: Math.floor(w.y / S.map.grid) };
}
$('#my-token').onclick = () => send('token:add', { ...viewCenterCell() });
$('#tok-form').onsubmit = (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  send('token:add', { label: f.get('label'), color: f.get('color'), owner: f.get('owner') || null, size: Number(f.get('size')), hidden: !!f.get('hidden'), ...viewCenterCell() });
  e.target.label.value = '';
};
$('#tok-list').addEventListener('click', (e) => {
  const hide = e.target.dataset.tokHide, del = e.target.dataset.tokDel;
  if (hide) send('token:update', { id: hide, hidden: !S.tokens.find((t) => t.id === hide).hidden });
  if (del) send('token:remove', { id: del });
});
$('#players').addEventListener('click', (e) => {
  const id = e.target.dataset.kick;
  if (id && confirm(`Remove ${playerById(id)?.name} and their sheet?`)) send('player:remove', { playerId: id });
});

async function imageToDataUrl(file, max = 2400) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const cv = document.createElement('canvas');
  cv.width = Math.round(bmp.width * k);
  cv.height = Math.round(bmp.height * k);
  cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
  return { dataUrl: cv.toDataURL('image/jpeg', 0.85), width: cv.width, height: cv.height };
}
$('#map-file').onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  toast('Uploading map…');
  await send('map:bg', await imageToDataUrl(file));
  e.target.value = '';
};
$('#map-clear').onclick = () => send('map:bg', { dataUrl: null });
for (const [id, k] of [['#m-grid', 'grid'], ['#m-cols', 'cols'], ['#m-rows', 'rows']])
  $(id).onchange = (e) => send('map:settings', { [k]: Number(e.target.value) });
$('#m-fog').onchange = (e) => send('map:settings', { fog: e.target.checked });
$('#fog-reveal').onclick = () => send('fog:all', { reveal: true });
$('#fog-cover').onclick = () => send('fog:all', { reveal: false });
$('#h-file').onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const { dataUrl } = await imageToDataUrl(file, 1800);
  await send('handout', { title: $('#h-title').value, dataUrl });
  e.target.value = '';
};
$('#h-hide').onclick = () => send('handout', { dataUrl: null });
$('#log-clear').onclick = () => confirm('Clear the whole roll log?') && send('log:clear', {});
$('#leave').onclick = () => {
  if (!confirm('Leave this game on this device? You can rejoin with the code.')) return;
  seats.drop(code);
  location.href = '/';
};
$('#logout').onclick = async () => { await fetch('/logout', { method: 'POST' }); location.href = '/login.html'; };
$('#copy-link').onclick = async () => {
  const url = `${location.origin}/?room=${code}`;
  try { await navigator.clipboard.writeText(url); toast('Invite link copied'); } catch { prompt('Invite link:', url); }
};

// ---------- handout ----------
socket.on('handout', (h) => {
  if (!h) return $('#handout').classList.add('hidden');
  $('#handout-title').textContent = h.title || '';
  $('#handout-img').src = h.dataUrl;
  $('#handout').classList.remove('hidden');
});
$('#handout-close').onclick = () => $('#handout').classList.add('hidden');

// ---------- tabs ----------
function showTab(name) {
  $$('.tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === name));
  $$('.tab').forEach((t) => t.classList.toggle('hidden', t.id !== 'tab-' + name));
  $$('.mobile-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.mtab === name));
  $('#panel').classList.add('open');
  if (name === 'log') $('#log').scrollTop = 1e9;
}
$$('.tabs button').forEach((b) => (b.onclick = () => showTab(b.dataset.tab)));
$$('.mobile-tabs button').forEach((b) => (b.onclick = () => {
  if (b.dataset.mtab === 'map') {
    $('#panel').classList.remove('open');
    $$('.mobile-tabs button').forEach((x) => x.classList.toggle('on', x === b));
    mapView.resize();
  } else showTab(b.dataset.mtab);
}));
renderPool();

const campaign = initCampaign({ $, $$, esc, send, toast, showTab, getState: () => S, getSeat: () => seats.get(code), getCode: () => code });

// auto-join from link if we already hold a seat for it
if (params.get('room') && seats.get(params.get('room').toUpperCase())) enter(params.get('room').toUpperCase());
