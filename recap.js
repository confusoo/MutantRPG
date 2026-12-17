// The return to the Ark as a decision (🏠 Retorno).
// When the group leaves the Ark we take a snapshot; when it comes back we turn
// the difference into a recap: discoveries, what was spent, injuries, promises
// and open danger (the GM also gets a private column). Then the assembly
// decides what happens to each artifact that came home, each player answers a
// journal question, and the GM keeps the XP award.
// Rules kept on purpose: decisions only MOVE items (no DEV points here, any
// bonus still goes through the project and artifact rules), every decision,
// answer, award and reveal happens once, and reading a recap changes nothing.
import { sectorHooks } from './sectors.js';
import { ensureTrail, nameOf, CLOCKS, THREATS } from './trail.js';
import { ensureTable, text, id, fail } from './mesa-core.js';
import { questions } from './public/livro.js';
import { RES } from './items.js';

const MAX_RECAPS = 12;
const isArk = (s) => s?.env === 'arca';
const envOf = (s) => s?.templateId || s?.env;
const sum = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0);

function snapshot(room) {
  const c = ensureTrail(room);
  return {
    day: ensureTable(room).day,
    explored: Object.values(c.zone.cells).filter((v) => v.env && v.known === 2).map((v) => v.env),
    found: Object.entries(c.trail).filter(([, v]) => v.status === 'found').map(([k]) => k),
    sheets: Object.fromEntries(
      Object.entries(room.sheets).map(([pid, s]) => [
        pid,
        {
          res: { ...s.res },
          rot: s.rot || 0,
          wounds: (s.wounds || []).map((w) => w.id),
          items: s.items.map((i) => i.id),
          hurt: Object.values(s.dmg || {}).reduce((a, b) => a + b, 0),
        },
      ]),
    ),
    places: [],
    promises: [],
  };
}

export const startOuting = (room) => {
  const c = ensureTrail(room);
  return (c.outing ||= snapshot(room));
};

// who needs which journal question, tied to what the sheet says
export function journalQuestion(s, hurtSomeone, hasPromises) {
  const protect = /Protejo:\s*(.+)/.exec(s.relationships || '')?.[1]?.split('\n')[0]?.trim();
  if (hurtSomeone) return 'Quem você pôs em risco para proteger a Arca?';
  if (hasPromises && s.dream) return `Qual promessa agora está entre você e o seu sonho (“${s.dream}”)?`;
  if (protect) return `O que esta viagem mudou entre você e ${protect}?`;
  return 'O que você traz na pele e na memória desta viagem?';
}

export function buildRecap(room, o) {
  const c = ensureTrail(room),
    m = ensureTable(room);
  const places = o.places;
  const receipts = {},
    journal = {},
    items = [],
    discoveries = [];
  const newPlaces = places.filter((p, i) => !o.explored.includes(p.env) && places.findIndex((x) => x.env === p.env) === i);
  for (const p of newPlaces) discoveries.push({ icon: '🗺', text: `Setor novo: ${p.name}` });
  for (const [k, v] of Object.entries(c.trail))
    if (v.status === 'found' && !o.found.includes(k)) discoveries.push({ icon: '✦', text: `Trilha do Éden: ${nameOf(v.where) || k}` });
  for (const [pid, s] of Object.entries(room.sheets)) {
    const before = o.sheets[pid];
    if (!before) continue;
    const spent = {},
      gained = {};
    for (const k of RES) {
      const d = (s.res[k] || 0) - (before.res[k] || 0);
      if (d < 0) spent[k] = -d;
      if (d > 0) gained[k] = d;
    }
    const wounds = (s.wounds || []).filter((w) => !before.wounds.includes(w.id)).map((w) => w.name);
    const rot = Math.max(0, (s.rot || 0) - before.rot);
    const hurtNow = Object.values(s.dmg || {}).reduce((a, b) => a + b, 0) > before.hurt;
    receipts[pid] = { name: s.name, spent, gained, wounds, rot, hurt: hurtNow };
    for (const i of s.items)
      if (i.src === 'artifact' && !before.items.includes(i.id)) {
        items.push({ id: i.id, holder: pid, name: i.pt || i.name, understood: !!i.understood });
        discoveries.push({ icon: '🏺', text: `${s.name} trouxe um artefato`, item: i.id });
      }
    journal[pid] = { q: journalQuestion(s, wounds.length > 0 || hurtNow, o.promises.length > 0), a: null };
  }
  const clocks = Object.entries(c.clocks).map(([env, k]) => ({
    env,
    name: nameOf(env),
    label: CLOCKS[env]?.label || '',
    left: k.left,
    done: !!k.done,
    seen: places.some((p) => p.env === env) || o.explored.includes(env),
  }));
  const threat = THREATS.find((t) => t.id === c.threats?.current);
  const recap = {
    id: id(),
    n: (c.recaps?.length || 0) + 1,
    session: m.session,
    dayFrom: o.day,
    dayTo: m.day,
    places: newPlaces.length ? newPlaces : places.slice(0, 1),
    visited: places.map((p) => p.name),
    discoveries,
    receipts,
    items,
    promises: o.promises,
    danger: {
      threat: threat ? { name: threat.name, text: threat.text } : null,
      clocks: clocks.filter((k) => k.seen && !k.done).map(({ name, label, left }) => ({ name, label, left })),
    },
    journal,
    decisions: {},
    xp: {},
    // private to the GM until revealed
    gm: {
      note: '',
      consequence: suggestConsequence(items.length, o.promises.length),
      revealed: false,
      worse: threat?.worse || '',
      hidden: clocks.filter((k) => k.done || !k.seen).map(({ name, label, left, done }) => ({ name, label, left, done })),
    },
  };
  return recap;
}

// one physical thing the next session can show
export const suggestConsequence = (items, promises) =>
  promises ? 'Um credor espera do lado de fora do portão.' : items ? 'Um mecânico da oficina estuda a peça trazida.' : 'Um bueiro seco que antes era só um cano.';

// XP questions the facts support; the GM keeps the award
export function xpHints(recap, pid) {
  const r = recap.receipts[pid];
  if (!r) return [];
  const out = [questions[0]];
  if (recap.discoveries.some((d) => d.icon === '🗺')) out.push(questions[2]);
  if (Object.values(recap.decisions).some((d) => d.kind === 'project')) out.push(questions[1]);
  if (r.hurt || r.wounds.length) out.push(questions[3]);
  return out;
}

export function recapView(room, recap, p) {
  const gm = p.isGM;
  const items = recap.items
    .map((i) => {
      const d = recap.decisions[i.id];
      return { id: i.id, name: gm || i.understood ? i.name : 'Artefato misterioso', mine: i.holder === p.id, holder: room.sheets[i.holder]?.name || '', decision: d || null };
    })
    .filter((i) => gm || i.mine || i.decision);
  const out = {
    id: recap.id,
    n: recap.n,
    session: recap.session,
    dayFrom: recap.dayFrom,
    dayTo: recap.dayTo,
    places: recap.places,
    visited: recap.visited,
    discoveries: recap.discoveries.map(({ icon, text: t }) => ({ icon, text: t })),
    spent: sumKeys(Object.values(recap.receipts).map((r) => r.spent)),
    mine: recap.receipts[p.id] || null,
    injuries: Object.values(recap.receipts).filter((r) => r.wounds.length || r.rot || r.hurt).map((r) => ({ name: r.name, wounds: r.wounds, rot: r.rot, hurt: r.hurt })),
    promises: recap.promises,
    danger: recap.danger,
    items,
    projects: (room.campaign.ark?.projects || []).filter((x) => !x.done).map((x) => ({ id: x.id, name: x.name })),
    journal: gm ? recap.journal : recap.journal[p.id] ? { [p.id]: recap.journal[p.id] } : {},
    hints: gm ? Object.fromEntries(Object.keys(recap.receipts).map((k) => [k, xpHints(recap, k)])) : { [p.id]: xpHints(recap, p.id) },
    xp: gm ? recap.xp : recap.xp[p.id] !== undefined ? { [p.id]: recap.xp[p.id] } : {},
    who: Object.fromEntries(Object.entries(recap.receipts).map(([k, v]) => [k, v.name])),
    revealed: recap.gm.revealed ? recap.gm.consequence : null,
  };
  if (gm) out.gm = recap.gm;
  return out;
}
const sumKeys = (list) => {
  const out = {};
  for (const o of list) for (const [k, v] of Object.entries(o)) out[k] = (out[k] || 0) + v;
  return out;
};

const holderOf = (room, itemId) => Object.entries(room.sheets).find(([, s]) => s.items.some((i) => i.id === itemId));

// the assembly's decision for one artifact; moves it, never adds DEV
export function decide(room, recap, { item, kind, project, creditor }, who) {
  const e = recap.items.find((x) => x.id === item);
  if (!e) return 'Artefato desconhecido neste retorno.';
  if (recap.decisions[item]) return 'A assembleia já decidiu sobre este artefato.';
  const hit = holderOf(room, item);
  if (!hit) return 'O artefato já não está com o grupo.';
  const [pid, sheet] = hit;
  const c = room.campaign,
    m = ensureTable(room);
  let label;
  if (kind === 'project') {
    const pr = c.ark?.projects?.find((x) => x.id === project && !x.done);
    if (!pr) return 'Escolha um projeto da Arca em andamento.';
    label = `reservado para ${pr.name}`;
  } else if (kind === 'debt') {
    creditor = text(creditor, 60);
    if (!creditor) return 'Diga a quem se deve.';
    label = `entregue a ${creditor} (dívida paga)`;
  } else if (kind === 'storage') label = 'guardado no depósito da Arca';
  else return 'Decisão desconhecida.';
  const i = sheet.items.splice(sheet.items.findIndex((x) => x.id === item), 1)[0];
  i.slot = '';
  if (kind === 'debt') (c.debts ||= []).push({ id: id(), to: creditor, item: i.pt || i.name, recap: recap.id, day: m.day });
  else {
    if (kind === 'project') i.reservedFor = label.replace('reservado para ', '');
    (m.lockers.shared ??= { res: { grub: 0, water: 0, booze: 0, bullets: 0 }, items: [] }).items.push(i);
  }
  recap.decisions[item] = { kind, label, by: who, project: kind === 'project' ? project : undefined, creditor: kind === 'debt' ? creditor : undefined };
  return '';
}

export function registerRecap(on, { broadcast, addLog, emitRoom }) {
  const log = (room, t) => addLog(room, { type: 'system', text: '{text}', args: { text: t } });
  const find = (room, rid) => room.campaign?.recaps?.find((r) => r.id === rid);
  const changed = (room) => {
    emitRoom(room, 'recap:changed', {});
    broadcast(room);
  };
  if (!registerRecap.hooked) {
    registerRecap.hooked = true;
    sectorHooks.afterSwitch.push((room, from, to) => {
      if (!to) return;
      const c = ensureTrail(room);
      if (isArk(to)) {
        if (!c.outing) return;
        const o = c.outing;
        delete c.outing;
        const recap = buildRecap(room, o);
        (c.recaps ||= []).push(recap);
        if (c.recaps.length > MAX_RECAPS) c.recaps.shift();
        log(room, `🏠 A caravana voltou à Arca. Retorno ${recap.n}: abra 🏠 para decidir o que fazer com o que veio.`);
        emitRoom(room, 'recap:new', { id: recap.id });
      } else if (isArk(from)) {
        c.outing = snapshot(room);
        trackPlace(c, to);
      } else if (c.outing) trackPlace(c, to);
    });
  }

  on('recap:get', {}, (room, p) => {
    const list = room.campaign?.recaps || [];
    return { recaps: list.slice(-5).reverse().map((r) => recapView(room, r, p)), outing: !!room.campaign?.outing };
  });

  // anyone may add a promise made on the road (kept on the outing, or on an open recap)
  on('recap:promise', {}, (room, p, o = {}) => {
    const t = text(o.text, 100);
    if (!t) return { error: 'Escreva a promessa.' };
    const c = ensureTrail(room);
    const target = o.id ? find(room, o.id) : null;
    const list = target ? target.promises : c.outing?.promises;
    if (!list) return { error: 'Nenhuma viagem em andamento.' };
    if (list.length >= 8) return { error: 'Promessas demais por viagem.' };
    list.push({ id: id(), by: room.sheets[p.id]?.name || p.name, text: t });
    changed(room);
    return { ok: true };
  });

  on('recap:answer', {}, (room, p, o = {}) => {
    const r = find(room, o.id),
      j = r?.journal[p.id],
      s = room.sheets[p.id];
    if (!j || !s) return { error: 'Sem pergunta para você neste retorno.' };
    if (j.a !== null) return { error: 'Você já respondeu.' };
    const a = text(o.text, 280);
    if (!a) return { error: 'Escreva uma resposta curta.' };
    j.a = a;
    s.notes = [s.notes, `📓 Retorno ${r.n} · ${j.q} ${a}`].filter(Boolean).join('\n').slice(-4000);
    changed(room);
    return { ok: true };
  });

  on('recap:decide', { gm: true }, (room, p, o = {}) => {
    const r = find(room, o.id);
    if (!r) return { error: 'Retorno desconhecido.' };
    if (o.approved !== true) return { error: 'Registre a aprovação da assembleia.' };
    const err = decide(room, r, o, p.id);
    if (err) return { error: err };
    log(room, `🗳 Assembleia: ${r.items.find((x) => x.id === o.item).name} • ${r.decisions[o.item].label}`);
    changed(room);
    return { ok: true };
  });

  // XP stays with the GM; it shares the once-per-session flag of the XP op
  on('recap:xp', { gm: true }, (room, _p, o = {}) => {
    const r = find(room, o.id),
      s = room.sheets[o.who];
    if (!r || !s || !r.receipts[o.who]) return { error: 'Jogador desconhecido.' };
    const n = Number(o.n);
    if (!Number.isInteger(n) || n < 0 || n > questions.length) return { error: 'XP inválido.' };
    if (r.xp[o.who] !== undefined) return { error: 'XP deste retorno já foi entregue.' };
    const u = (ensureTable(room).used[o.who] ??= {});
    if (u.xp) return { error: 'XP desta sessão já foi entregue.' };
    u.xp = true;
    r.xp[o.who] = n;
    s.xp += n;
    log(room, `${s.name} recebeu ${n} XP`);
    changed(room);
    return { ok: true };
  });

  on('recap:note', { gm: true }, (room, _p, o = {}) => {
    const r = find(room, o.id);
    if (!r) return { error: 'Retorno desconhecido.' };
    if (o.note !== undefined) r.gm.note = text(o.note, 400);
    if (o.consequence !== undefined && !r.gm.revealed) r.gm.consequence = text(o.consequence, 160);
    changed(room);
    return { ok: true };
  });

  on('recap:reveal', { gm: true }, (room, _p, o = {}) => {
    const r = find(room, o.id);
    if (!r) return { error: 'Retorno desconhecido.' };
    if (r.gm.revealed) return { error: 'Esta consequência já foi mostrada.' };
    if (!r.gm.consequence) return { error: 'Escreva a consequência.' };
    r.gm.revealed = true;
    log(room, `👁 No portão da Arca: ${r.gm.consequence}`);
    changed(room);
    return { ok: true };
  });
}

function trackPlace(c, to) {
  const env = envOf(to);
  if (!c.outing || to.journey || !env) return;
  if (!c.outing.places.some((p) => p.env === env)) c.outing.places.push({ env, name: nameOf(env) });
}
