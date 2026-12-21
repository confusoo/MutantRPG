import { vehicleOp } from './vehicles.js';
import { arkCommand } from './ark-rules.js';
import { ROLE_ICON } from './public/tokens.js';
import {
  ensureTable, fightActor,
  id,
  fail,
  num,
  text,
  d6,
  give,
  down,
  hurt,
  change,
  rot,
  tick,
  getItem,
} from './mesa-core.js';
import { check } from './checks.js';
import { commerce } from './trading.js';
import { conflict, settleFight, aimAt } from './conflict.js';
import { isCovil } from './public/saurian-height.js';
import {
  origins,
  startingBuild,
  creationError,
  canCreate,
  completed,
  projects,
  missing,
  mutations, traumaByPower, defensivePowers, manualPowers, names,
  split,
  mishaps,
  talentList,
  questions,
  specialist,
  skillLabels,
  has,
  foodRate,
} from './public/livro.js';
import { gap } from './public/tactics.js';
import { activeSector, tokenVisible } from './sectors.js';
import { rollArtifact, itemFrom, RES } from './items.js';
import { salvage } from './salvage.js';
import { rollD666 } from './items.js';
const conflictOps = [
  'guard',
  'escapeNPC',
  'release',
  'begin',
  'end',
  'attack',
  'maneuver',
  'respond',
  'press',
  'resolve',
  'next',
  'npc',
];
function mutant(s, others = []) {
  const cards = split(s.mutations);
  const pool = mutations.filter(([name]) => !cards.includes(name) && !others.includes(name));
  fail(cards.length < 4 && pool.length, 'Limite de quatro mutações.');
  const name = pool[Math.floor(pool.length * Math.random())][0];
  s.mutations = [...cards, name].join('\n');
  return name;
}
// powers that leave a visible state on the token until it lands or the fight ends
const AURA = { Voar: 'fly', 'A Voo em conflito': 'fly', Camuflagem: 'camo', Iluminar: 'glow', Ocultar: 'camo' };
function cast(r, p, z) {
  const m = r.table,
    s = r.sheets[p.id],
    f = m.fight;
  const card = mutations.find(([k]) => k === z.key);
  fail(card && split(s.mutations).includes(z.key));
  const effect = card[2].split('|')[num(z.index, 0, 9)],
    cost = num(z.cost, 1, 10);
  const used = (m.used[p.id] ??= {});
  fail(effect && s.mp >= cost && !used[z.key] && !used.blocked, 'Poder bloqueado ou PM insuficientes.');
  fail(!down(s) || effect === 'R Reerguer', 'Personagem acabado.');
  const trauma = traumaByPower.get(effect);
  const defense = defensivePowers.has(effect);
  const targeted = trauma || ['Curar dúvida', 'Emitir podridão', 'Transferir trauma', 'Absorver atributo'].includes(effect);
  const target = defense ? s : Object.hasOwn(r.sheets, z.to) ? r.sheets[z.to] : Object.hasOwn(m.npc, z.to) ? m.npc[z.to] : targeted ? null : s;
  if (targeted) fail(target && target !== s, 'Selecione outro alvo válido.');
  const actor = Object.values(r.tokens).find((t) => t.owner === p.id);
  const b = f?.turn[actor?.id];
  if (f) fail(b, 'Você não participa deste conflito.');
  if (f && targeted) {
    const t = Object.values(r.tokens).find(t => t.owner ? t.owner === z.to : t.id === z.to);
    fail(t && f.turn[t.id] && tokenVisible(r, t, p), 'Selecione um participante visível.');
    const touch = ['Mordida', 'Garras', 'Espinhos', 'Transferir trauma', 'Absorver atributo'].includes(effect);
    if (touch) fail(gap(actor, t) <= 1, 'Aproxime-se do alvo.');
    if (isCovil(activeSector(r)) && (touch || trauma || effect === 'Emitir podridão'))
      aimAt(r, p, actor, t, touch ? 'fight' : 'shoot');
  }
  let result = manualPowers.has(effect) ? ' • Resolver com o Mestre (p. ' + card[1] + ')' : '';
  if (defense) {
    const q = f?.pending;
    fail(q && q.to === actor?.id, 'Aguarde um ataque contra você.');
    q.absorb = (q.absorb || 0) + cost;
    result = ' • Proteção contra este ataque: ' + q.absorb;
  }
  if (f && !effect.startsWith('R ')) {
    fail(f.active === actor?.id && !f.pending && b);
    if (!effect.startsWith('A ')) {
      fail(b.action);
      b.action = false;
    }
    if (effect === 'A Iniciativa') {
      fail(b.moves);
      b.moves--;
      b.next = (b.next || 0) + cost * 2;
    }
    if (['A Salto em conflito', 'A Voo em conflito'].includes(effect))
      b.stride = (b.stride || 0) + 2 * cost;
    if (effect === 'A Corrida') b.fast = true;
    if (effect === 'A Defesa extra') b.defended = false;
    if (effect === 'A Ação extra') {
      fail(b.moves && !b.action);
      b.moves--;
      b.action = true;
    }
  }
  s.mp -= cost;
  const dice = Array.from({ length: cost }, d6),
    mis = dice.includes(1) ? d6() : 0;
  if (effect === 'R Reerguer') {
    fail(s.prone || s.dmg.str >= s.attrs.str, 'Você já está de pé.');
    s.prone = false;
    hurt(s, 'str', -cost);
  }
  if (effect === 'Curar dano') hurt(s, 'str', -cost);
  if (effect === 'Curar dúvida') {
    fail(target !== s);
    hurt(target, 'emp', -cost);
  }
  if (effect === 'Nutrição') s.fed = true;
  if (effect === 'Consumir podridão') {
    fail(s.rot >= cost);
    s.rot -= cost;
    hurt(s, 'str', -cost);
  }
  if (effect === 'Farejar grude') s.tainted = (s.tainted || 0) + d6();
  if (trauma) {
    const before = target.dmg[trauma];
    const injury = hurt(target, trauma, cost, true);
    result = ' • −' + (target.dmg[trauma] - before) + ' ' + names[trauma] + injury;
  }
  if (effect === 'Transferir trauma' || effect === 'Absorver atributo') {
    const k = z.attribute || z.attr;
    fail(Object.hasOwn(names, k));
    const heal = effect === 'Transferir trauma' ? target : s;
    const harmed = heal === s ? target : s;
    fail(heal.dmg[k] >= cost && harmed.attrs[k] - harmed.dmg[k] >= cost, 'Trauma ou atributo insuficiente.');
    hurt(heal, k, -cost);
    result = ' • ' + names[k] + ' +' + cost + ' para ' + heal.name + ' e −' + cost + ' para ' + harmed.name
      + hurt(harmed, k, cost, true);
  }
  if (effect === 'Emitir podridão') {
    fail(s.rot >= cost);
    s.rot -= cost;
    for (let i = 0; i < cost; i++) rot(target);
  }
  if (mis === 1) {
    const k = z.attr;
    fail(Object.hasOwn(s.attrs, k) && s.attrs[k] > 0, 'Escolha o atributo para risco permanente.');
    s.attrs[k]--;
    s.dmg[k] = Math.min(s.attrs[k], s.dmg[k]);
    if (split(s.mutations).length < 4) mutant(s);
  }
  if (mis === 2) used.blocked = true;
  if (mis === 3) s.mp = Math.max(0, s.mp - cost);
  if (mis === 4) used[z.key] = true;
  if (mis === 6) s.mp += cost;
  // what the table animates: who used which power, on whom, and any state it leaves
  const tokenOf = (k) => Object.values(r.tokens).find((t) => t.owner === k)?.id || (r.tokens[k] ? k : null);
  m.fx = { id: id(), token: actor?.id || null, to: defense ? actor?.id : tokenOf(z.to), key: z.key, effect, cost, mis };
  const aura = AURA[effect];
  if (aura && actor) m.aura[actor.id] = aura;
  return (
    z.key +
    ' • ' +
    effect +
    ' → ' +
    target.name + result +
    ' • ' +
    cost +
    ' PM [' +
    dice.join(' ') +
    '] ' +
    (mis ? 'Revés ' + mis + ' • ' + mishaps[mis] : '')
  );
}
function command(r, p, z) {
  const m = r.table,
    c = r.campaign,
    a = c.ark,
    who = p.id,
    s = r.sheets[who],
    f = m.fight;
  const gm = () => fail(p.isGM, 'Só o Mestre.');
  const dest = Object.hasOwn(r.sheets, z.who) ? r.sheets[z.who] : null,
    home = ['ark', 'home'].includes(c.phase);
  if (z.op === 'vehicle') return vehicleOp(r, p, z);
  const used = (m.used[who] ??= {});
  if (z.who !== undefined) fail(dest, 'Personagem não encontrado.');
  if (z.op === 'settings') {
    gm();
    fail(!f && !Object.keys(m.jobs).length, 'Conclua o conflito ou os testes.');
    for (const k of ['book', 'customScrap', 'autoLoot', 'tiger', 'legacyUpgrade'])
      if (typeof z[k] === 'boolean') m[k] = z[k];
    return 'Opções da mesa atualizadas';
  }
  fail(m.book || z.op === 'rest', 'Ative o modo Livro.');
  if (
    [
      'arenaStart',
      'arenaEnd',
      'clinic',
      'expedition',
      'returnParty',
      'siege',
      'siegePush',
      'siegeEnd',
      'ruinProject',
    ].includes(z.op)
  )
    return arkCommand(r, p, z);
  if (m.siege) fail(!['begin', 'endSession', 'clock'].includes(z.op), 'Conclua a defesa da Arca.');
  if (conflictOps.includes(z.op)) {
    const msg = conflict(r, p, z);
    return msg;
  }
  if (['check', 'push', 'finish'].includes(z.op)) return check(r, p, z);
  if (['trade', 'offer', 'store', 'price', 'order', 'answer', 'reforge', 'commission'].includes(z.op)) return commerce(r, p, z);
  switch (z.op) {
    case 'drawOrigin':
    case 'create': {
      fail(canCreate(s, m), 'A criação requer uma ficha nova antes da sessão.');
      const taken = Object.values(r.sheets).flatMap((x) => [...split(x.mutations), x.birthCard]);
      if (z.op === 'drawOrigin') {
        fail(!s.birthCard, 'Sua primeira mutação já foi sorteada.');
        s.birthCard = mutant({ mutations: '' }, taken);
        return 'Primeira mutação sorteada • ' + s.birthCard;
      }
      fail(Object.hasOwn(origins, z.role));
      const [title, bullets, grub, water, keys] = origins[z.role];
      const guided = z.guided === true;
      const build = guided ? z : startingBuild(z.role);
      for (const group of ['attrs', 'skills']) {
        const error = creationError(z.role, group, build[group]);
        fail(!error, error);
      }
      const [name, attr] = specialist[z.role];
      fail(talentList[z.role].includes(z.talent));
      if (guided) {
        fail(s.birthCard && s.birthCard === z.card, 'Confira a primeira mutação.');
        fail(
          text(z.name) &&
            text(z.look) &&
            text(z.dream) &&
            text(z.den) &&
            text(z.partner) &&
            text(z.rival) &&
            text(z.protect),
          'Complete a história do personagem.',
        );
        s.name = text(z.name, 40);
        s.relationships = [
          'Parceiro: ' + text(z.partner, 100),
          text(z.bonds, 1500),
          'Odeio: ' + text(z.rival, 140),
          'Protejo: ' + text(z.protect, 140),
          s.relationships,
        ]
          .filter(Boolean)
          .join('\n')
          .slice(0, 4000);
        const notes = ['Aparência: ' + text(z.look, 180), 'Toca: ' + text(z.den, 180)];
        if (z.role === 'Dog Handler') {
          s.dogName = text(z.dogName, 24);
          fail(s.dogName, 'Dê um nome ao cão.');
          notes.push('Cão: ' + s.dogName + ' • Força 4 • Agilidade 6');
        }
        s.notes = [...notes, s.notes].filter(Boolean).join('\n').slice(0, 4000);
        for (const token of Object.values(r.tokens))
          if (token.owner === who && !token.img) {
            token.icon = ROLE_ICON[z.role];
            token.label = s.name.slice(0, 24);
          }
      }
      s.role = z.role;
      s.roleSkill = { name, attr, value: build.skills.role };
      s.attrs = { ...build.attrs };
      for (const k of Object.keys(s.skills)) s.skills[k] = build.skills[k];
      s.dmg = { str: 0, agi: 0, wit: 0, emp: 0 };
      s.talents = z.talent;
      s.dream = text(z.dream, 200);
      s.created = true;
      s.birthRolls = {};
      for (const [k, n] of Object.entries({ bullets, grub, water })) {
        const rolls = (s.birthRolls[k] = Array.from({ length: n }, d6));
        change(
          s,
          k,
          rolls.reduce((a, b) => a + b, 0),
        );
      }
      if (keys) {
        fail(keys.split(' ').includes(z.item));
        const item = itemFrom('gear', z.item, d6, id());
        item.slot = 'main';
        if (item.key === 'bow') item.doses = 5;
        give(s, item);
      }
      if (z.role === 'Gearhead' && z.artifact) {
        const draw = rollArtifact(d6, c.loot?.off);
        if (draw) give(s, itemFrom('artifact', draw.key, d6, id()));
      }
      if (s.birthCard) {
        fail(
          !Object.values(r.sheets).some((x) => split(x.mutations).includes(s.birthCard)),
          'Mutação já utilizada.',
        );
        s.mutations = s.birthCard;
        delete s.birthCard;
      } else mutant(s, taken);
      if (guided && z.loss) {
        fail(Object.hasOwn(s.attrs, z.loss), 'Escolha o atributo que perderá um ponto.');
        s.attrs[z.loss]--;
        mutant(s, taken);
      }
      return (
        title +
        ' • ' +
        split(s.mutations).join(' + ') +
        ' • ' +
        s.res.grub +
        ' grude, ' +
        s.res.water +
        ' água, ' +
        s.res.bullets +
        ' balas'
      );
    }
    case 'scrap': {
      gm();
      fail(dest && dest.items.length < 60);
      const n = z.roll ? num(z.roll, 111, 666) : rollD666(d6),
        i = salvage(n, d6, id());
      fail(i, 'Cada dado vai de 1 a 6.');
      if (Object.keys(i.res).length) {
        for (const [k, v] of Object.entries(i.res)) change(dest, k, v);
      } else dest.items.push(i);
      return 'D666 ' + n + ' • ' + dest.name + ' recebeu ' + i.pt;
    }
    case 'grant': {
      gm();
      fail(dest);
      for (const k of RES) change(dest, k, num(z[k] || 0, -999, 999));
      return 'Recursos ajustados • ' + dest.name;
    }
    case 'modify':
      gm();
      fail(dest);
      m.buffs[z.who] = num(z.n, -6, 6);
      return 'Ajuste do próximo teste • ' + dest.name;
    case 'journal':
      gm();
      fail(text(z.note));
      return text(z.note, 220);
    case 'approve':
      gm();
      fail(m.approvals[z.who]);
      if (z.accept) m.approvals[z.who].accepted = true;
      else delete m.approvals[z.who];
      return 'Decisão de fabricação • ' + dest.name;
    case 'design':
      fail(s && text(z.name) && text(z.note));
      m.approvals[who] = { name: text(z.name, 36), detail: text(z.note, 180), accepted: false };
      return 'Invenção proposta • ' + text(z.name);
    case 'ask':
      fail(s && Object.hasOwn(skillLabels, z.skill) && !m.jobs[who]);
      m.requests[who] = { skill: z.skill, help: [] };
      return 'Pediu ajuda • ' + skillLabels[z.skill];
    case 'help': {
      const req = m.requests[z.who];
      fail(req && s && dest && who !== z.who && req.help.length < 3 && !req.help.includes(who) && !down(s));
      if (f) {
        const b = f.turn[Object.values(r.tokens).find((t) => t.owner === who)?.id];
        fail(b?.action);
        b.action = false;
      }
      req.help.push(who);
      return 'Ajuda para ' + dest.name + ' • +1';
    }
    case 'start': {
      gm();
      fail(!f && !m.started && !Object.keys(m.jobs).length);
      if (m.ended) m.session++;
      m.started = true;
      m.ended = false;
      m.used = {};
      m.npcMP = 0;
      for (const x of Object.values(r.sheets)) {
        x.mp = Math.min(10, x.mp + Math.min(4, split(x.mutations).length));
        m.npcMP += x.mp;
      }
      return 'Sessão ' + m.session + ' • reserva dos PNJs ' + m.npcMP + ' PM';
    }
    case 'npcMP':
      gm();
      m.npcMP = num(z.n, 0, 999);
      return 'Reserva • ' + m.npcMP + ' PM';
    case 'endSession': {
      gm();
      fail(m.started && !f && !Object.keys(m.jobs).length);
      m.started = false;
      m.ended = true;
      const count = d6(),
        loss = Math.max(
          0,
          count -
            foodRate(a) +
            1 -
            Number(completed(a, 'Cirurgia')) +
            (completed(a, 'Canibalismo') ? d6() : 0) +
            num(z.casualties || 0),
        );
      m.population = Math.max(0, m.population - loss);
      c.phase = 'home';
      return (
        'Fim da sessão ' +
        m.session +
        ' • Contagem ' +
        count +
        ' • ' +
        loss +
        ' baixas • população ' +
        m.population
      );
    }
    case 'population':
      gm();
      m.population = num(z.n, 0, 9999);
      return 'População ' + m.population;
    case 'clock':
      gm();
      fail(!f);
      return tick(r, num(z.hours, 1, 24));
    case 'xp':
      gm();
      fail(dest);
      {
        const u = (m.used[z.who] ??= {});
        fail(!u.xp, 'XP já entregue.');
        const n = num(z.n, 0, questions.length);
        u.xp = true;
        dest.xp += n;
        return dest.name + ' recebeu ' + n + ' XP';
      }
    case 'evolve': {
      fail(s && s.xp >= 5 && !f);
      const key = z.key;
      if (Object.hasOwn(s.skills, key)) {
        fail(s.skills[key] < 5);
        s.skills[key]++;
      } else if (key === 'role') {
        fail(Object.hasOwn(specialist, s.role) && s.roleSkill.value < 5);
        s.roleSkill.value++;
      } else {
        fail([...(talentList[s.role] || []), ...talentList.all].includes(key) && !has(s, key));
        if (key === 'Faz-tudo') fail(split(s.talents).length >= 4);
        s.talents = split(s.talents).concat(key).join('\n');
      }
      s.xp -= 5;
      return 'Evolução • ' + (skillLabels[key] || key);
    }
    case 'learn':
      gm();
      fail(dest);
      return (
        dest.name +
        ' • ' +
        mutant(
          dest,
          Object.values(r.sheets).flatMap((x) => [...split(x.mutations), x.birthCard]),
        )
      );
    case 'cast':
      fail(s && !m.jobs[who]);
      return cast(r, p, z);
    case 'land': {
      const t = Object.values(r.tokens).find((x) => x.owner === who);
      fail(t && m.aura[t.id], 'Nenhum poder ativo.');
      const was = m.aura[t.id];
      delete m.aura[t.id];
      m.fx = { id: id(), token: t.id, key: '', effect: was === 'fly' ? 'Pousar' : 'Encerrar', cost: 0, mis: 0 };
      return was === 'fly' ? 'Pousou' : 'Poder encerrado';
    }
    case 'rest': {
      fail(s && !f && !s.cond.hypothermic, 'Aqueça-se primeiro.');
      const meal = num(z.grub || 0, 0, s.dmg.str),
        water = num(z.water || 0, 0, s.dmg.agi);
      const thirsty = s.cond.dehydrated;
      change(s, 'grub', -meal - Number(s.cond.starving));
      change(s, 'water', -water - Number(thirsty));
      s.cond.starving = false;
      s.cond.dehydrated = false;
      hurt(s, 'str', -meal);
      hurt(s, 'agi', -water);
      if (z.sleep) {
        if (!s.cond.sleepless) s.dmg.wit = 0;
        s.slept = true;
        s.cond.sleepless = false;
      }
      if (z.bond || has(s, 'Solitário')) s.dmg.emp = 0;
      return 'Descanso de 4h • ' + meal + ' FOR e ' + water + ' AGI recuperadas';
    }
    case 'eat':
      fail(s && s.tainted > 0);
      s.tainted--;
      s.fed = true;
      return rot(s);
    case 'decon': {
      fail(s && home && s.rot > 0);
      const key = z.bath ? 'bath' : 'clean';
      fail(used[key] !== m.day, 'Já utilizado hoje.');
      used[key] = m.day;
      const count = z.bath ? Math.ceil(s.rot / 2) : 1;
      s.rot -= count;
      for (let j = 0; j < count; j++) if (d6() === 1) s.rotPerm++;
      return 'Descontaminação • permanentes ' + s.rotPerm;
    }
    case 'project': {
      const def = projects.find((x) => x.name === z.name);
      fail(def && home && !f && !missing(a, def).length && (!def.check || p.isGM), 'Requisitos pendentes.');
      fail(
        !a.projects.some((x) => x.name === def.name) && (!used.project || p.isGM),
        'Projeto repetido ou já proposto.',
      );
      a.projects.push({
        name: def.name,
        id: id(),
        progress: 0,
        needed: def.k * Math.max(1, Object.keys(r.sheets).length),
        done: false,
      });
      used.project = true;
      return 'Assembleia • ' + def.name;
    }
    case 'name': {
      const it = getItem(s, z.item);
      fail(it.understood && text(z.name));
      it.pt = it.name = text(z.name, 38);
      (it.log ??= []).push('Nome dado por ' + s.name);
      return 'Batizou ' + it.name;
    }
    case 'share': {
      const it = getItem(s, z.item);
      fail(it.src === 'artifact');
      return it.teaserPt || 'Artefato misterioso';
    }
    case 'clue':
      gm();
      {
        const sec = activeSector(r);
        fail(sec);
        const path = (m.paths[sec.id + '_' + sec.floor] ??= { taken: [] });
        path.rot = sec.rot;
        const item = sec.items.find((x) => !x.found && x.kind === 'artifact');
        if (item) path.hint = [item.x, item.y];
        return 'Pista revelada • ' + (path.hint || 'sem achados');
      }
    default:
      fail(false);
  }
}
const undo = new WeakMap();
export function cancelUndo(r) {
  undo.delete(r);
}
// Copy only game data. A failed operation never commits partial payment or resource costs.
const keys = ['sheets', 'tokens', 'campaign', 'table'];
export function dispatch(room, p, z) {
  ensureTable(room);
  fail(z.seq === room.table.seq, 'A mesa mudou. Confira e tente novamente.');
  if (z.op === 'undo') {
    const prev = undo.get(room);
    fail(prev && p.isGM, 'Nada para desfazer.');
    Object.assign(room, prev);
    undo.delete(room);
    room.table.seq = z.seq + 1;
    return 'Mestre desfez a última ação';
  }
  const old = Object.fromEntries(keys.map((k) => [k, room[k]]));
  const draft = { ...room, ...structuredClone(old) };
  const action = command(draft, p, z);
  const fight = draft.table.fight;
  if (fight && room.table.fight) {
    const changes = [];
    for (const to of Object.keys(fight.turn)) {
      const before = fightActor(room,to), after = fightActor(draft,to);
      if (!before || !after) continue;
      for (const attr of Object.keys(after.dmg)) {
        const loss = after.dmg[attr]-before.dmg[attr];
        if (loss) changes.push({to,attr,loss});
      }
    }
    const last = fight.last?.id !== room.table.fight.last?.id && fight.last;
    if (last && draft.tokens[last.to]?.veh) {
      const current=draft.tokens[last.to].veh, previous=room.tokens[last.to]?.veh;
      if (previous) {
        const loss=(previous.bonus-current.bonus)*current.res + current.hits-previous.hits;
        last.damage=Math.max(0,loss);
        if (loss>0) changes.push({to:last.to,attr:'veh',loss});
      }
    }
    if (changes.length || last) {
      const from = last?.from || (z.op === 'cast' ? Object.keys(fight.turn).find(k=>draft.tokens[k].owner===p.id) : fight.active);
      for (const change of changes) {
        change.from = last && change.to===last.from ? last.to :
          z.op==='press' ? change.to : from;
      }
      const entry = {id:last?.id || id(), round:draft.campaign.init.round, from, changes,
        target:last?.to, hit:last?.hit, effects:last?.effects};
      (fight.recap ??= []).push(entry);
      if (fight.recap.length > 100) fight.recap.shift();
    }
  }
  const outcome = settleFight(draft);
  const message = outcome ? action + ' · ' + outcome : action;
  for (const sheet of Object.values(draft.sheets)) if (!down(sheet)) delete sheet.doctorTried;
  const m = ensureTable(draft);
  m.seq++;
  const line = (room.sheets[p.id]?.name || p.name) + ' · ' + message;
  m.history.unshift({ id: id(), ts: Date.now(), line, session: m.session });
  m.history.length = Math.min(500, m.history.length);
  undo.set(room, old);
  for (const k of keys) room[k] = draft[k];
  return line;
}
export function mesaView(r, p) {
  const m = ensureTable(r),
    s = activeSector(r),
    path = s && m.paths[s.id + '_' + s.floor];
  const personal = (o) =>
    Object.fromEntries(Object.entries(o).filter(([k, v]) => p.isGM || k === p.id || v.fromId === p.id));
  const npc = Object.fromEntries(
    Object.entries(m.npc)
      .filter(([k]) => r.tokens[k] && !r.tokens[k].hidden)
      .map(([k, v]) => [
        k,
        { ...(p.isGM ? v : { name: v.name, status: down(v) ? 'Acabado' : v.dmg.str ? 'Ferido' : 'Ativo' }), defeated: down(v) },
      ]),
  );
  const conceal = (i) =>
    i.understood || p.isGM ? i : { id: i.id, name: 'Artefato misterioso', understood: false, weight: i.weight };
  const lockers = { ...personal(m.lockers), shared: m.lockers.shared, transport: m.lockers.transport };
  for (const [k, v] of Object.entries(lockers)) if (v) lockers[k] = { res: v.res, items: v.items.map(conceal) };
  return {
    ...m,
    npc,
    threat: p.isGM ? m.threat : undefined,
    canUndo: p.isGM && undo.has(r),
    npcMP: p.isGM ? m.npcMP : null,
    paths: undefined,
    path,
    offers: personal(m.offers),
    orders: personal(m.orders),
    approvals: personal(m.approvals),
    jobs: personal(m.jobs),
    lockers,
    history: m.history.slice(0, 80),
  };
}
