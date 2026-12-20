import { adjustBackground } from './background.js';
import { quickActions } from './quick-actions.js';
import { dieFace } from './die-face.js';
import { initNews } from './news.js';
import { MapView } from './map.js';
import { initSectors } from './sectors-ui.js';
import { initCampaign } from './campaign.js';
import { initRules } from './rules-ui.js';
import { initBag } from './bag-ui.js';
import { avatarHtml } from './portraits.js';
import { initItems } from './items-ui.js';
import { initSounds } from './sounds.js';
import { initBlackjack } from './blackjack-ui.js';
import { initTalk } from './talk-ui.js';
import { initCall } from './call.js';
import { initVoice } from './voice-ui.js';
import { initCharMenu } from './charmenu.js';
import { watchRolls } from './roll-watch.js';
import { ICONS, ROLE_ICON, iconSvg, iconById } from './tokens.js';
import { ATTRS, SKILLS, ROLES, CONDITIONS } from '/shared/sheet.js';
import { t, setLang, getLang, onLang, translateDom, langSwitchHtml } from './i18n.js';

const socket = io();
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

let S = null; // latest state from server
let code = null;
const pool = { base: 0, skill: 0, gear: 0, attr: null, itemId: null, job: null, tag: '' };

// ---------- saved seats (one per game code) ----------
const seats = {
  all: () => JSON.parse(localStorage.getItem('zt:seats') || '{}'),
  get: (c) => seats.all()[c],
  set: (c, v) => localStorage.setItem('zt:seats', JSON.stringify({ ...seats.all(), [c]: v })),
  drop: (c) => { const a = seats.all(); delete a[c]; localStorage.setItem('zt:seats', JSON.stringify(a)); },
};

function toast(msg, vars) {
  const el = $('#toast');
  el.textContent = t(msg, vars);
  el.classList.remove('hidden');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.add('hidden'), 2500);
}
async function move(payload) {
  const request = data => new Promise(resolve => socket.emit('token:move', data, resolve));
  const result = await request(payload);
  if (result?.prompt === undefined) return result;
  if (!confirm('Quer fugir?')) return { stop: true };
  const outcome = await request({ ...payload, confirmSeq: result.prompt });
  if (outcome?.message) toast(outcome.message);
  return outcome;
}
const send = (event, payload) => event === 'token:move'
  ? move(payload).then(res => { if (res?.error) toast(res.error, res.args); return res; })
  : new Promise((resolve) => socket.emit(event, payload, (res) => { if (res?.error) toast(res.error, res.args); resolve(res); }));

// ---------- join screen ----------
const params = new URLSearchParams(location.search);
$('#j-code').value = params.get('room') || '';
$('#j-name').value = localStorage.getItem('zt:name') || '';

function renderRecent() {
  const all = seats.all();
  $('#j-recent').innerHTML = Object.entries(all)
    .slice(-4)
    .map(([c, s]) => `<button class="btn" data-rejoin="${esc(c)}">${esc(t('Back to {code} as {name}', { code: c, name: s.name }))}${s.gm ? t(' (GM)') : ''}</button>`)
    .join('');
}
renderRecent();
$('#j-recent').addEventListener('click', (e) => {
  const c = e.target.closest('[data-rejoin]')?.dataset.rejoin;
  if (c) enter(c);
});

$('#j-create').onclick = async () => {
  const name = $('#j-name').value.trim();
  if (!name) return ($('#j-error').textContent = t('Pick a name first.'));
  localStorage.setItem('zt:name', name);
  const res = await send('room:create', { name, book: true });
  if (res?.code) {
    seats.set(res.code, { playerId: res.playerId, key: res.key, name, gm: true });
    enter(res.code);
  }
};
$('#j-join').onclick = () => {
  const name = $('#j-name').value.trim();
  const c = $('#j-code').value.trim().toUpperCase();
  if (!c) return ($('#j-error').textContent = t('Type the game code your GM gave you.'));
  if (!name && !seats.get(c)) return ($('#j-error').textContent = t('Pick a name first.'));
  localStorage.setItem('zt:name', name);
  enter(c, name);
};

async function enter(c, name) {
  const seat = seats.get(c) || {};
  const res = await new Promise((r) => socket.emit('room:join', { code: c, name: name || seat.name, playerId: seat.playerId, key: seat.key }, r));
  if (res?.error) {
    $('#j-error').textContent = t(res.error);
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

socket.on('connect', () => { socket.emit('atlas:cache'); if (code) enter(code); });
// the admin deleted this game
socket.on('room:closed', () => {
  seats.drop(code);
  code = null;
  alert(t('This game was closed by the admin.'));
  location.href = '/';
});

// ---------- map ----------
const mapView = new MapView($('#map'), {
  moveToken: (id, x, y) => send('token:move', { id, x, y }),
  // a keyboard/joystick step: the walker shows its own message if it is refused
  walk: (step) => move(step),
  ping: (x, y) => send('ping', { x, y }),
  paintFog: (cells, reveal) => send('fog:set', { cells, reveal }),
  notice: (msg, vars) => toast(msg, vars),
});
window.__mv = mapView; // for browser checks (scripts/*-review.cjs)
socket.on('map:bg', ({ dataUrl }) => mapView.setBg(dataUrl));
// screenshot scripts (scripts/menu-review.cjs) steer the camera through this
if (params.has('review')) window.__zt = { mapView };
socket.on('talk:depart', event => mapView.depart(event));
mapView.shareCombat = data => { if (socket.connected) socket.emit('combat:preview',data); };
socket.on('combat:preview', data => mapView.tactics?.observe(data));
socket.on('ping', ({ x, y, color }) => mapView.addPing(x, y, color));
function setTool(tool) {
  $$('[data-tool]').forEach((x) => x.classList.toggle('on', x.dataset.tool === tool));
  mapView.setTool(tool);
}
$$('[data-tool]').forEach((b) => (b.onclick = () => setTool(b.dataset.tool)));
const sectors = initSectors({ $, $$, esc, send, toast, mapView, getState: () => S, setTool });
const blackjack = initBlackjack({ $, send, toast, getState: () => S });
const talk = initTalk({ $, esc, send, toast, getState: () => S, mapView });
const lockCallMic = initCall(socket);
const voice = initVoice({ lockCallMic, $, esc, socket, toast, getState: () => S });
$('#fit').onclick = () => mapView.fit();
// buildings standing up (perspective.js) or flat roofs, kept on this device
const persp = $('#persp');
const perspShow = () => persp?.classList.toggle('on', mapView.perspective?.on !== false);
if (persp) persp.onclick = () => { mapView.perspective?.toggle(); mapView.dirty = true; perspShow(); };
setTimeout(perspShow);
// the GM's quick switch for night on the map (the same as Mesa > Noite no mapa)
const nightBtn = $('#night');
if (nightBtn) nightBtn.onclick = () => send('map:settings', { arkNight: !S?.map?.arkNight });

// ---------- state ----------
socket.on('state', (state) => {
  if(state.sector?.cachedTerrain){
    if(!S?.sector || S.sector.id!==state.sector.id || S.sector.floor!==state.sector.floor){socket.emit('atlas:cache');return;}
    for(const key of ['tiles','below','details','buildings','volumes'])state.sector[key]=S.sector[key];
  }
  const first = !S;
  S = state;
  // Older saves and untyped tokens get a sprite without rewriting the saved token.
  for (const token of S.tokens) {
    if (!token.img && !iconById[token.icon]) token.icon = ROLE_ICON[S.sheets[token.owner]?.role] || 'arkmutant';
  }
  document.body.classList.toggle('gm', S.isGM);
  mapView.setState(S);
  renderWho();
  renderLog();
  renderSheetPicker(first);
  fillSheet();
  renderTable();
  campaign.render();
  sectors.render();
  if (first) itemsUI.setCatalog(S.isGM);
  itemsUI.render();
  bag.render();
  sounds.render();
  blackjack.update(S);
  talk.update();
  voice.update();
  mesa.render(S);
  charMenu.render();
  renderFab();
  watchRolls(S);
  shop?.render();
  interact?.update();
  scene?.render();
  lore?.update();
  trail?.update();
  vehicles?.render();
  translateDom();
});

onLang(() => {
  $('#sheet').innerHTML = sheetTemplate();
  if (S) { renderLog(); fillSheet(true); renderSheetPicker(); renderTable(); campaign.rebuild(); campaign.render(); itemsUI.rebuild(); itemsUI.render(); }
  renderPool();
  renderRecent();
  translateDom();
});

const playerById = (id) => S.players.find((p) => p.id === id);

function renderWho() {
  $('#who').innerHTML = S.players
    .map((p) => {
      const inv = S.isGM && !p.isGM && S.sheets?.[p.id];
      return `<span class="${p.online ? '' : 'off'}${inv ? ' inv' : ''}" style="background:${p.color}" ${inv ? `data-inv="${p.id}" ` : ''}title="${esc(p.name)}${p.isGM ? ' (GM)' : ''}${inv ? ' · ' + esc(t('Click to see the inventory')) : ''}">${esc(p.name.slice(0, 2).toUpperCase())}</span>`;
    })
    .join('');
}

// ---------- log ----------
const seen = new Set();
function diceHtml(vals, cls, fresh) {
  return vals
    .map((v) => `<span class="die ${cls} ${v === 6 ? 'six' : ''} ${v === 1 && cls !== 'skill' && cls !== 'neg' ? 'one' : ''} ${fresh ? 'new' : ''}">${dieFace(v, cls)}</span>`)
    .join('');
}
function entryHtml(e) {
  const fresh = !seen.has(e.id + (e.pushed ? 'p' : ''));
  seen.add(e.id + (e.pushed ? 'p' : ''));
  const style = `style="--c:${e.color || 'var(--line)'}"`;
  const secret = e.secret ? ' secret' : '';
  if (e.type === 'system') {
    const args = { ...(e.args || {}) };
    for (const k of e.tr || []) args[k] = t(args[k]);
    return `<div class="entry system">${esc(t(e.text, args))}</div>`;
  }
  const special = itemsUI.logEntry(e, diceHtml, fresh);
  if (special) return special;
  if (e.type === 'chat') return `<div class="entry" ${style}><span class="by">${esc(e.name)}:</span> ${esc(e.text)}</div>`;
  if (e.type === 'quick')
    return `<div class="entry${secret}" ${style}><div class="roll-head"><span class="by">${esc(e.name)}</span><span class="roll-label">${esc(t(e.label) || e.kind.toUpperCase())}${e.secret ? t(' · secret') : ''}</span></div><div class="big-quick">${esc(e.value)}${e.label === 'Threat type' ? `<small>${t(['', 'Humanoid', 'Humanoid', 'Monster', 'Monster', 'Monster', 'Phenomenon'][Number(e.value)])}</small>` : ''}</div></div>`;
  if (e.type === 'ones') {
    const res = e.rot ? (e.ones ? t('{n} Strength damage', { n: e.ones }) : t('No damage')) : `${e.ones} × 1`;
    return `<div class="entry${secret}" ${style}><div class="roll-head"><span class="by">${esc(e.name)}</span><span class="roll-label">${esc(t(e.label))}</span></div><div class="dice">${diceHtml(e.vals, 'base', fresh)}</div><div class="roll-foot"><span>${res}</span></div></div>`;
  }
  if (e.type === 'threat') {
    const res = [e.ones ? t('Threat! ({n} × 1, the more the worse)', { n: e.ones }) : t('No threat'), e.artifacts ? (e.sixes ? t('{n} artifact(s)', { n: e.sixes }) : t('no artifacts')) : null].filter(Boolean).join(' · ');
    return `<div class="entry${secret}" ${style}><div class="roll-head"><span class="by">${t('Threat roll')}</span><span class="roll-label">${t('{n} dice', { n: e.vals.length })}${e.night ? t(' · night') : ''}${e.secret ? t(' · secret') : ''}</span></div><div class="dice">${diceHtml(e.vals, 'base', fresh)}</div><div class="roll-foot"><span>${res}</span></div></div>`;
  }
  const mine = e.by === S.me || S.isGM;
  const attrName = t(ATTRS.find(([k]) => k === e.attr)?.[1] || '');
  let foot = '';
  if (e.pushed) {
    const bits = [t('Pushed')];
    if (e.trauma) bits.push(attrName ? t('{n} damage to {attr}, +{n} MP', { n: e.trauma, attr: attrName }) : t('{n} damage, +{n} MP', { n: e.trauma }));
    if (e.gearDamage) bits.push(e.itemName ? t('{item} bonus −{n}', { item: e.itemName, n: e.gearDamage }) : t('gear bonus −{n}', { n: e.gearDamage }));
    foot = `<span>${bits.join(' · ')}</span>`;
  } else if (mine && !e.job?.done) foot = `<span></span><button class="btn push" data-push="${e.id}">${t('Push')}</button>`;
  return `<div class="entry${secret}" ${style}>
    <div class="roll-head"><span class="by">${esc(e.name)}</span><span class="roll-label">${esc(e.label || t('Roll'))}${e.secret ? t(' · secret') : ''}</span><span class="succ ${e.successes ? '' : 'zero'}">${e.successes}</span></div>
    <div class="dice">${diceHtml(e.base, 'base', fresh)}${diceHtml(e.skill, e.negative ? 'neg' : 'skill', fresh)}${diceHtml(e.gear, 'gear', fresh)}</div>
    ${foot ? `<div class="roll-foot">${foot}</div>` : ''}${itemsUI.jobFoot(e)}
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
  $('#pool-tag').classList.toggle('hidden', !pool.tag);
  $('#pool-tag').innerHTML = pool.tag ? `${esc(pool.tag)} <button type="button" id="pool-untag" title="✕">✕</button>` : '';
}
$('#pool-tag').addEventListener('click', (e) => { if (e.target.id === 'pool-untag') { Object.assign(pool, { itemId: null, job: null, tag: '' }); renderPool(); } });
function loadPool({ base, skill, gear, attr, label, itemId, job, tag }) {
  Object.assign(pool, { base, skill, gear, attr, itemId: itemId || null, job: job || null, tag: tag || '' });
  $('#r-label').value = label || '';
  renderPool();
  showTab('log');
  toast(job ? 'Dice loaded. Roll when ready.' : 'Dice loaded. Add gear dice, then Roll.');
}
$$('.step button').forEach((b) => (b.onclick = () => {
  const d = b.dataset.d;
  const min = d === 'skill' ? -12 : 0;
  pool[d] = Math.max(min, Math.min(12, pool[d] + Number(b.dataset.v)));
  renderPool();
}));
$('#r-clear').onclick = () => {
  Object.assign(pool, { base: 0, skill: 0, gear: 0, attr: null, itemId: null, job: null, tag: '' });
  $('#r-label').value = '';
  renderPool();
};
$('#r-roll').onclick = async () => {
  const { tag, ...dice } = pool;
  const res = await send('roll', { ...dice, label: $('#r-label').value, secret: $('#r-secret').checked });
  if (res?.ok) {
    $('#log').scrollTop = 1e9;
    if (pool.job || pool.itemId) { Object.assign(pool, { itemId: null, job: null, tag: '' }); $('#r-label').value = ''; renderPool(); }
  }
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
        <label>Role<select data-f="role">${ROLES.map((r) => `<option value="${r}">${r}</option>`).join('')}</select></label>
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
  $('#sheet-who').innerHTML = pcs.map((p) => `<option value="${p.id}" ${p.id === sheetId ? 'selected' : ''}>${esc(S.sheets[p.id].name || p.name)}${p.id === S.me ? ' ' + t('(you)') : ''}</option>`).join('');
}
$('#sheet-who').onchange = (e) => { sheetId = e.target.value; fillSheet(true); };

let pending = null; // local edits not yet echoed back
function fillSheet(force) {
  const sheet = pending && pending.id === sheetId ? pending.sheet : S.sheets[sheetId];
  const form = $('#sheet');
  if (!sheet) { form.classList.add('hidden'); $('#sheet-ro').textContent = S.isGM ? t('No players yet.') : ''; return; }
  form.classList.remove('hidden');
  const ro = !(S.isGM || sheetId === S.me);
  const locked = !S.isGM && S.table?.book && (S.table.started || S.table.ended || S.table.fight);
  form.dataset.ro = ro ? '1' : '0';
  $('#sheet-ro').textContent = ro ? t('read only') : locked ? 'Sessão em andamento. Use Ações ou peça um ajuste ao Mestre.' : '';
  for (const el of $$('[data-f]', form)) {
    el.disabled = ro || (locked && (S.table.fight || !['name', 'dream', 'relationships', 'notes', 'gear'].includes(el.dataset.f)));
    if (!force && el === document.activeElement) continue;
    const v = getPath(sheet, el.dataset.f);
    if (el.type === 'checkbox') el.checked = !!v;
    else el.value = v ?? '';
  }
  renderAvatar(sheet, ro);
  for (const [k] of ATTRS) {
    const cur = sheet.attrs[k] - sheet.dmg[k];
    $(`[data-cur="${k}"]`).textContent = `${cur}/${sheet.attrs[k]}`;
    $(`[data-attr="${k}"]`).classList.toggle('broken', sheet.attrs[k] > 0 && cur <= 0);
  }
}

// the sheet's picture: the role's drawing, or one the player uploads
function renderAvatar(sheet, ro) {
  $('#sheet-avatar').innerHTML = `${avatarHtml(sheet, 'av-md')}<div class="av-actions">${ro ? '' : `
    <label class="btn file">📷 ${t('Upload your picture')}<input type="file" id="av-file" accept="image/*" hidden></label>
    ${sheet.avatar ? `<button type="button" class="btn ghost" id="av-clear">${t('Use the role drawing')}</button>` : ''}
    ${sheet.avatar && tokenOf(sheetId) ? `<button type="button" class="btn ghost" id="av-token">${t('Use it on my token')}</button>` : ''}`}
    <small class="muted">${esc(sheet.avatar ? t('Your own picture') : t('Drawing for the {role} role', { role: t(sheet.role) }))}</small></div>`;
}
const tokenOf = (pid) => (S.tokens || []).find((tk) => tk.owner === pid);
$('#sheet-avatar').addEventListener('change', async (e) => {
  if (e.target.id !== 'av-file' || !e.target.files[0]) return;
  const img = await squareImage(e.target.files[0], 256, 4 / 5);
  const r = await send('avatar:set', { playerId: sheetId, img });
  if (r?.ok) toast(t('Picture saved.'));
});
$('#sheet-avatar').addEventListener('click', (e) => {
  if (e.target.id === 'av-clear') send('avatar:set', { playerId: sheetId, img: null });
  if (e.target.id === 'av-token') { const tk = tokenOf(sheetId); if (tk) send('token:update', { id: tk.id, img: S.sheets[sheetId].avatar }); }
});

let sheetTimer = null;
$('#sheet').addEventListener('input', (e) => {
  const f = e.target.dataset.f;
  if (!f || $('#sheet').dataset.ro === '1') return;
  const base = pending && pending.id === sheetId ? pending.sheet : structuredClone(S.sheets[sheetId]);
  const v = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'number' ? Number(e.target.value) : e.target.value;
  setPath(base, f, v);
  pending = { id: sheetId, sheet: base, seq: pending?.seq ?? S.table.seq };
  if (f === 'role') renderAvatar(base, false);
  clearTimeout(sheetTimer);
  sheetTimer = setTimeout(async () => {
    const p = pending;
    pending = null;
    await send('sheet:update', { playerId: p.id, sheet: p.sheet, seq: p.seq });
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
    .map((p) => `<li class="${p.online ? '' : 'off'}"><span class="dot" style="background:${p.color}"></span>${esc(p.name)}${p.isGM ? t(' · GM') : ''}${p.id === S.me ? t(' · you') : ''}${S.isGM && !p.isGM && S.sheets?.[p.id] ? ` <button class="btn" data-inv="${p.id}" style="margin-left:auto;padding:2px 8px" title="${esc(t('See inventory'))}">🎒</button>` : ''}${S.isGM && !p.isGM ? ` <button class="btn" data-kick="${p.id}" style="${S.sheets?.[p.id] ? '' : 'margin-left:auto;'}padding:2px 8px">${t('Remove')}</button>` : ''}</li>`)
    .join('');
  const ownerSel = $('#tok-form [name=owner]');
  const cur = ownerSel.value;
  ownerSel.innerHTML = `<option value="">${t('No owner')}</option>` + S.players.filter((p) => !p.isGM).map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join('');
  ownerSel.value = cur;
  $('#tok-list').innerHTML = S.tokens
    .filter((t) => S.isGM || t.owner === S.me || t.handler === S.me)
    .map((tk) => `<li><span class="tok-ic" style="--c:${tk.color}">${tk.img ? `<img src="${tk.img}" alt="">` : tk.icon ? iconSvg(tk.icon, 28) : ''}</span><span class="grow">${esc(tk.label)}${tk.hidden ? ' ' + t('(hidden)') : ''}</span>
      ${tk.handler ? '' : `<button class="btn" data-tok-look="${tk.id}">${t('Look')}</button>`}
      ${S.isGM && tk.icon === 'dealer' ? `<button class="btn" data-tok-tiger="${tk.id}">${t('Prize & hands')}</button>` : ''}
      ${S.isGM && !tk.veh && !tk.owner && !tk.handler && tk.icon !== 'dealer' ? `<button class="btn" data-tok-talk="${tk.id}" title="${esc(t('Dialogue'))}">💬${tk.talk ? '✓' : ''}</button>` : ''}
      ${S.isGM ? `<button class="btn" data-tok-hide="${tk.id}">${tk.hidden ? t('Show') : t('Hide')}</button>` : ''}
      <button class="btn" data-tok-del="${tk.id}">✕</button></li>`)
    .join('');
  if (S.isGM && !$('#tok-icons').childElementCount) $('#tok-icons').innerHTML = iconGrid(null, true);
  $('#my-dog').hidden = S.sheets[S.me]?.role !== 'Dog Handler' || S.hasDog;
  $('#my-token').disabled = S.tokens.some((t) => t.owner === S.me);
  if (S.isGM) {
    for (const [id, k] of [['#m-grid', 'grid'], ['#m-cols', 'cols'], ['#m-rows', 'rows']]) if (document.activeElement !== $(id)) $(id).value = S.map[k];
    for (const field of $$('#m-cols,#m-rows,#m-lines,#map-adjust')) field.disabled = !!S.sector;
    $('#map-adjust').disabled = !!S.sector || !S.map.hasBg;
    $('#m-lines').checked = S.map.showGrid !== false;
    $('#m-fog').checked = S.map.fog;
    const lit = !!S.map.dynamicLight;
    $('#m-light').checked = lit;
    $('#m-night').checked = !!S.map.arkNight;
    $('#night')?.classList.toggle('on', !!S.map.arkNight);
    if (document.activeElement !== $('#m-radius')) $('#m-radius').value = S.map.lightRadius ?? 5;
    for (const control of $$('#fog-reveal,#fog-cover,[data-tool="reveal"],[data-tool="hide"]'))
      control.disabled = lit;
    if (lit && ['reveal','hide'].includes(mapView.tool)) setTool('move');
  }
}

function viewCenterCell() {
  const c = $('#map');
  const w = { x: (c.clientWidth / 2 - mapView.cam.x) / mapView.cam.z, y: (c.clientHeight / 2 - mapView.cam.y) / mapView.cam.z };
  return { x: Math.floor(w.x / S.map.grid), y: Math.floor(w.y / S.map.grid) };
}
function iconGrid(sel, draggable = false) {
  const groups = { role: 'Roles', threat: 'Zone threats', monster: 'Monstros', boss: 'Chefes', saurian: 'Sáurios', arc: 'Compêndio I', people: 'People', phenomenon: 'Phenomena', marker: 'Markers' };
  return Object.entries(groups).map(([g, label]) => `<div class="ig-group"><span class="muted">${t(label)}</span><div class="ig-row">${ICONS.filter((i) => i.group === g && (S.isGM || i.id !== 'companion'))
    .map((i) => `<button type="button" ${draggable ? 'draggable="true" data-map-drag' : ''} class="ig ${i.id === sel ? 'on' : ''}" data-icon="${i.id}" title="${esc(t(i.name))}" style="--c:${i.color}">${iconSvg(i.id, 34)}</button>`).join('')}</div></div>`).join('');
}
$('#my-dog').onclick = () => {
  const { x, y } = S.tokens.find(t => t.owner === S.me) || viewCenterCell();
  send('token:add', { icon: 'companion', x, y });
};
$('#my-token').onclick = async () => {
  const result = await send('token:add', { icon: ROLE_ICON[S.sheets[S.me]?.role] || 'arkmutant', ...viewCenterCell() });
  if (result?.ok && S.sector?.env === 'arca') mapView.focusOwn();
};
$('#tok-icons').addEventListener('click', (e) => {
  const id = e.target.closest('[data-icon]')?.dataset.icon;
  if (!id) return;
  const f = $('#tok-form');
  const same = f.icon.value === id;
  f.icon.value = same ? '' : id;
  $$('.ig', $('#tok-icons')).forEach((b) => b.classList.toggle('on', !same && b.dataset.icon === id));
  if (!same) {
    const ic = iconById[id];
    if (!f.label.value || f.label.dataset.auto === '1') { f.label.value = t(ic.name); f.label.dataset.auto = '1'; }
    f.color.value = ic.color;
  }
});
$('#tok-form [name=label]').addEventListener('input', (e) => (e.target.dataset.auto = '0'));

// token look: pick an icon or upload a picture
let lookId = null;
function openLook(id) {
  lookId = id;
  const tk = S.tokens.find((x) => x.id === id);
  $('#look-grid').innerHTML = iconGrid(tk?.icon);
  $('#look-nophoto').classList.toggle('hidden', !tk?.img);
  $('#look').classList.remove('hidden');
  translateDom($('#look'));
}
$('#look-grid').addEventListener('click', (e) => {
  const id = e.target.closest('[data-icon]')?.dataset.icon;
  if (!id) return;
  send('token:update', { id: lookId, icon: id, img: null, color: iconById[id].color });
  $('#look').classList.add('hidden');
});
$('#look-file').onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  e.target.value = '';
  const dataUrl = await squareImage(file, 256);
  await send('token:update', { id: lookId, img: dataUrl });
  $('#look').classList.add('hidden');
};
$('#look-nophoto').onclick = () => { send('token:update', { id: lookId, img: null }); $('#look').classList.add('hidden'); };
$('#look-close').onclick = () => $('#look').classList.add('hidden');
// crop the middle square and shrink it, so a phone photo fits in a token
async function squareImage(file, size, ratio = 1) {
  const bmp = await createImageBitmap(file);
  // crop the middle to width/height = ratio
  let w = bmp.width, h = w / ratio;
  if (h > bmp.height) { h = bmp.height; w = h * ratio; }
  const cv = document.createElement('canvas');
  cv.width = size; cv.height = Math.round(size / ratio);
  cv.getContext('2d').drawImage(bmp, (bmp.width - w) / 2, (bmp.height - h) / 2, w, h, 0, 0, cv.width, cv.height);
  for (const q of [0.85, 0.7, 0.55, 0.4]) {
    const url = cv.toDataURL('image/jpeg', q);
    if (url.length < 140000) return url;
  }
  return cv.toDataURL('image/jpeg', 0.3);
}
import { initMapDrop } from './map-drop.js';
function tokenData(icon) {
  const form = $('#tok-form'), f = new FormData(form);
  const preset = icon && iconById[icon];
  const useDefault = preset && (!f.get('label') || form.label.dataset.auto === '1');
  return {
    label: useDefault ? t(preset.name) : f.get('label'),
    color: preset && icon !== f.get('icon') ? preset.color : f.get('color'),
    owner: f.get('owner') || null, size: Number(f.get('size')), hidden: !!f.get('hidden'),
    icon: icon || f.get('icon') || null,
  };
}
initMapDrop(mapView, () => S, send, tokenData);
$('#tok-form').onsubmit = (e) => {
  e.preventDefault();
  send('token:add', { ...tokenData(), ...viewCenterCell() });
  e.target.label.value = '';
  e.target.label.dataset.auto = '1';
};
$('#tok-list').addEventListener('click', (e) => {
  const hide = e.target.dataset.tokHide, del = e.target.dataset.tokDel, look = e.target.dataset.tokLook;
  if (look) openLook(look);
  if (hide) send('token:update', { id: hide, hidden: !S.tokens.find((t) => t.id === hide).hidden });
  if (del) send('token:remove', { id: del });
  if (e.target.dataset.tokTiger) blackjack.configure(e.target.dataset.tokTiger);
  if (e.target.dataset.tokTalk) talk.edit(e.target.dataset.tokTalk);
});
$('#players').addEventListener('click', (e) => {
  if (e.target.dataset.inv) return bag.showFor(e.target.dataset.inv);
  const id = e.target.dataset.kick;
  if (id && confirm(t('Remove {name} and their sheet?', { name: playerById(id)?.name }))) send('player:remove', { playerId: id });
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
$('#map-adjust').onclick = () => mapView.bg ? adjustBackground(mapView, send, translateDom) : toast('Upload map image');
$('#m-lines').onchange = e => send('map:settings', { showGrid: e.target.checked });
$('#map-clear').onclick = () => send('map:bg', { dataUrl: null });
for (const [id, k] of [['#m-grid', 'grid'], ['#m-cols', 'cols'], ['#m-rows', 'rows']])
  $(id).onchange = async (e) => {
    const result = await send('map:settings', { [k]: Number(e.target.value) });
    if (result?.error) e.target.value = S.map[k];
  };
$('#m-night').onchange = e => send('map:settings', { arkNight: e.target.checked });
$('#m-light').onchange = e => send('map:settings', { dynamicLight: e.target.checked });
$('#m-radius').onchange = e => {
  const radius = Math.max(1, Math.min(30, Math.round(Number.isFinite(e.target.valueAsNumber) ? e.target.valueAsNumber : S.map.lightRadius || 5)));
  e.target.value = radius;
  send('map:settings', { lightRadius: radius });
};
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
$('#log-clear').onclick = () => confirm(t('Clear the whole roll log?')) && send('log:clear', {});
$('#leave').onclick = () => {
  if (!confirm(t('Leave this game on this device? You can rejoin with the code.'))) return;
  seats.drop(code);
  location.href = '/';
};
$('#logout').onclick = async () => { await fetch('/logout', { method: 'POST' }); location.href = '/login.html'; };
$('#copy-link').onclick = async () => {
  const url = `${location.origin}/?room=${code}`;
  try { await navigator.clipboard.writeText(url); toast('Invite link copied'); } catch { prompt(t('Invite link:'), url); }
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
function showTab(name, raw = false) {
  // players manage their mutant in the centre window instead of the side sheet
  if (name === 'sheet' && !raw && S && !S.isGM && S.sheets[S.me]) return charMenu.open('tree');
  charMenu.close();
  mesa.close();
  $$('.tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === name));
  $$('.tab').forEach((t) => t.classList.toggle('hidden', t.id !== 'tab-' + name));
  $$('.mobile-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.mtab === name));
  $('#panel').classList.add('open');
  if (name === 'log') $('#log').scrollTop = 1e9;
}
$$('.tabs button').forEach((b) => (b.onclick = () => showTab(b.dataset.tab)));
$$('.mobile-tabs button').forEach((b) => (b.onclick = () => {
  if (b.dataset.mtab === 'map') {
    mesa.close();
    $('#panel').classList.remove('open');
    $$('.mobile-tabs button').forEach((x) => x.classList.toggle('on', x === b));
    mapView.resize();
  } else showTab(b.dataset.mtab);
}));
renderPool();
$('#lang-top').innerHTML = langSwitchHtml();
$('#lang-join').innerHTML = langSwitchHtml();
setLang(getLang());

const itemsUI = initItems({ $, $$, esc, send, toast, showTab, getState: () => S, socket, loadPool });
const bag = initBag({ $, esc, send, toast, getState: () => S, items: itemsUI });
const charMenu = initCharMenu({ $, esc, send, toast, getState: () => S, items: itemsUI, showTab, sheetTab: () => showTab('sheet', true) });
// phones and tablets: a portrait button over the map opens the character window
const fab = document.createElement('button');
fab.id = 'cm-fab';
fab.type = 'button';
fab.title = 'Personagem (C)';
fab.hidden = true;
$('#mapwrap').append(fab);
fab.onclick = () => charMenu.open('inv');
function renderFab() {
  const s = S && !S.isGM && S.sheets[S.me];
  fab.hidden = !s;
  if (!s) return;
  const key = (s.avatar || '') + s.role + s.name;
  if (fab.dataset.key !== key) {
    fab.dataset.key = key;
    fab.innerHTML = avatarHtml(s, 'av-sm') + '<span>Mutante</span>';
  }
}
// phones: the side panel starts right under the top bar, whatever its real height (notch, wrapping)
new ResizeObserver(([e]) => document.documentElement.style.setProperty('--top-h', e.target.getBoundingClientRect().height + 'px')).observe($('.topbar'), { box: 'border-box' });
$('#bag-open').onclick = () => bag.open();
$('#who').addEventListener('click', (e) => { const c = e.target.closest('[data-inv]'); if (c) bag.showFor(c.dataset.inv); });
const sounds = initSounds({ $, esc, send, toast, getState: () => S, getSeat: () => seats.get(code), getCode: () => code, socket });
const campaign = initCampaign({ $, $$, esc, send, toast, showTab, getState: () => S, getSeat: () => seats.get(code), getCode: () => code });
const rules = initRules({ $, $$, esc, toast, showTab, openBook: (p) => campaign.openBook(p), getState: () => S });
$('#rules-open').onclick = () => rules.open();

import { initMesa } from './mesa-ui.js';
import { initShop } from './shop-ui.js';
import { initInteract } from './interact-ui.js';
import { initScene } from './scene-ui.js';
import { initLore } from './lore-ui.js';
import { initTrail } from './trail-ui.js';
import { initRecap } from './recap-ui.js';
import { initVehicles } from './vehicles-ui.js';
const mesa = initMesa({ $, esc, send, toast, showTab, mapView, viewCenterCell });
// the GM's scene: enemies from presets, effects, events on the map, weather
const scene = initScene({ $, esc, send, toast, getState: () => S, mapView, viewCenterCell, setTool, socket });
// vehicles: the dock to get in, drive, refuel and run people down; the GM brings them in
const vehicles = initVehicles({ $, esc, send, toast, getState: () => S, mapView, viewCenterCell });
// the GM taps El Tigre on the map: set his prize and how many hands he deals.
// Any other NPC: the GM opens its dialogue; a player standing next to it talks to it.
{
  const inspect = mapView.api.inspect;
  mapView.api.inspect = (tk) => {
    if (!S.isGM && S.table?.npc?.[tk.id]?.defeated) return;
    if (S.isGM && tk?.icon === 'dealer') return blackjack.configure(tk.id);
    if (!S.isGM && !tk.owner && !tk.handler && !tk.talks && ['scribe','archivist','chronicler'].includes(tk.icon)) return trail.open();
    if (talk.tap(tk, inspect)) return;
    inspect?.(tk);
  };
  mapView.api.inspect = quickActions(mapView, () => S, charMenu, send, mapView.api.inspect);
}
$('#mv-bench').onclick = () => mesa.show('bench');
// interactive objects on the map and the shop counters
const shop = initShop({ $, esc, send, toast, getState: () => S });
const interact = initInteract({ $, esc, send, toast, getState: () => S, mapView, shop });
document.addEventListener('shop:open', (ev) => shop.open(ev.detail));
// the place's story: arrival card, 📜 journal, GM moments and ambient sound
const lore = initLore({ $, esc, send, toast, getState: () => S, socket, getCode: () => code });
const trail = initTrail({ $, esc, send, toast, getState: () => S, socket });
const recap = initRecap({ $, esc, send, toast, getState: () => S, socket });

// Returning players see the current release before the creation dialog.
initNews().finally(() => {
  const room = params.get('room')?.toUpperCase();
  if (!code && room && seats.get(room)) enter(room);
});
