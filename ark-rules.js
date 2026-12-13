import { id, text, d6, fail, num, grow, down, hurt, roll, now } from './mesa-core.js';
import { dev, projects, completed } from './public/livro.js';
import { events } from './public/camp.js';
import { tokenOnMap, activeSector, currentLevel } from './sectors.js';

const count = (dice, n) => dice.filter((v) => v === n).length;
export function battleResult(ark, enemy, die = d6) {
  const net = count(ark, 6) - count(enemy, 6);
  const lossDice = Math.max(0, Math.min(4, 2 - net));
  const losses = Array.from({ length: lossDice }, die);
  return {
    net,
    losses,
    dead: losses.reduce((a, b) => a + b, 0),
    destroyed: net <= -2 ? die() : Number(net === -1),
  };
}
export function arkCommand(r, p, z) {
  const m = r.table,
    a = r.campaign.ark,
    b = m.siege;
  if (z.op === 'arenaStart' || z.op === 'arenaEnd') {
    const sector = activeSector(r);
    fail(p.isGM && sector?.camp && currentLevel(r) === 0, 'Só o Mestre pode anunciar na arena.');
    if (z.op === 'arenaEnd') {
      fail(m.arena?.sector === sector.id);
      delete m.arena;
      return 'Arena do Povo • Evento encerrado';
    }
    const message = text(z.message, 160);
    fail(
      !m.fight && !b && message && events.includes(z.type) && !m.arena,
      'Confira o recado e encerre o evento ou conflito anterior.',
    );
    m.arena = { sector: sector.id, type: z.type, message };
    return 'Arena do Povo • ' + z.type + ' • ' + message;
  }
  fail(!m.fight && !Object.keys(m.jobs).length, 'Conclua as ações pendentes.');
  if (z.op === 'clinic') {
    const t = r.tokens[z.id],
      doc = m.npc[z.id],
      s = r.sheets[p.id];
    fail(
      t?.resident &&
        t.icon === 'medic' &&
        doc &&
        !down(doc) &&
        tokenOnMap(r, t) &&
        !t.hidden &&
        s &&
        ['ark', 'home'].includes(r.campaign.phase),
      'Médico indisponível.',
    );
    const w = z.wound && s.wounds?.find((x) => x.id === z.wound);
    if (z.wound) {
      fail(w && w.limit !== 'imediato' && (w.limit || w.days > 0) && !w.doctor, 'Tratamento indisponível.');
      w.doctor = true;
    } else {
      fail(down(s) && !s.doctorTried, 'O médico só pode tentar reerguer uma vez por queda.');
      s.doctorTried = true;
    }
    const result = roll(doc, 'emp', doc.skills.heal, null, w && completed(a, 'Cirurgia') ? 2 : 0);
    const n = result.successes;
    if (n && w) {
      if (w.limit) w.limit = '';
      else w.days = Math.ceil(w.days / 2);
    } else if (n) for (const k of Object.keys(s.attrs)) if (!now(s, k)) hurt(s, k, -n);
    return 'Médico • ' + [...result.base, ...result.skill].join(' ') + ' • ' + n + ' sucesso(s)';
  }
  fail(p.isGM, 'Só o Mestre coordena a Arca.');
  if (z.op === 'expedition') {
    const origin = text(z.origin),
      ruin = text(z.ruin);
    fail(
      !b && !m.ended && ['home', 'ark'].includes(r.campaign.phase) && m.lastLaunch !== m.session,
      'Expedição indisponível nesta assembleia.',
    );
    fail(
      origin && ruin && Object.hasOwn(dev, z.stat) && z.approved === true,
      'Defina partida, ruína e objetivo com aprovação da maioria.',
    );
    const distance = d6() + d6();
    (m.expeditions ??= []).push({
      id: id(),
      origin,
      ruin,
      stat: z.stat,
      distance,
      players: z.participate === true,
      next: m.session + 1,
      missing: 0,
    });
    m.lastLaunch = m.session;
    return 'Expedição • ' + dev[z.stat] + ' • ' + ruin + ' a ' + distance + ' setores de ' + origin;
  }
  if (z.op === 'returnParty') {
    const trip = m.expeditions?.find((x) => x.id === z.id);
    fail(!b && trip && !m.ended);
    let line = 'Expedição • ' + trip.ruin + ' • ';
    if (trip.players) {
      fail(
        ['success', 'empty'].includes(z.outcome) && ['home', 'ark'].includes(r.campaign.phase),
        'Volte à Arca para encerrar.',
      );
      line += z.outcome === 'success' ? grow(a, { [trip.stat]: 2 }) : 'Sem espólios';
    } else {
      fail(m.session >= trip.next && Object.hasOwn(dev, z.alternate) && z.alternate !== trip.stat);
      const n = d6();
      line += 'D6 = ' + n + ' • ';
      if (n <= 2)
        line += n === 1 ? 'Poucos sobreviventes. O mestre narra as consequências.' : 'Retorno sem alcançar o alvo';
      else if (n <= 4) {
        if (++trip.missing < 3) {
          trip.next = m.session + 1;
          return line + 'Sem notícias. Role na próxima sessão.';
        }
        line += 'Expedição perdida';
      } else {
        const dead = d6();
        m.population = Math.max(0, m.population - dead);
        line += grow(a, { [n === 5 ? z.alternate : trip.stat]: 2 }) + ' • baixas ' + dead;
      }
    }
    m.expeditions = m.expeditions.filter((x) => x !== trip);
    return line;
  }
  if (z.op === 'siege') {
    fail(!b && !m.ruins, 'Termine a batalha e indique as perdas primeiro.');
    const strength = Math.max(0, Math.ceil(a.war / 10) - (m.fatigue || 0)) + Number(!!z.alert);
    m.siege = {
      ark: Array.from({ length: strength }, d6),
      enemy: Array.from({ length: num(z.enemy, 1, 30) }, d6),
    };
    return 'Ataque à Arca • níveis ' + strength + ' contra ' + m.siege.enemy.length;
  }
  if (z.op === 'siegePush') {
    fail(b && ['ark', 'enemy'].includes(z.side));
    const pool = b[z.side];
    fail(pool.some((n) => n > 1 && n < 6));
    b[z.side] = pool.map((n) => (n === 1 || n === 6 ? n : d6()));
    return 'Batalha • ' + (z.side === 'ark' ? 'Arca' : 'Invasores') + ' forçou os dados';
  }
  if (z.op === 'siegeEnd') {
    fail(b);
    const result = battleResult(b.ark, b.enemy);
    m.fatigue = Math.min(Math.ceil(a.war / 10), (m.fatigue || 0) + count(b.ark, 1));
    m.population = Math.max(0, m.population - result.dead);
    m.ruins = Math.min(a.projects.length, result.destroyed);
    m.lastSiege = { ...b, ...result };
    delete m.siege;
    return 'Defesa da Arca • saldo ' + result.net + ' • ' + result.dead + ' baixas • projetos perdidos ' + m.ruins;
  }
  if (z.op === 'ruinProject') {
    const project = a.projects.find((x) => x.id === z.id);
    fail(m.ruins && project && !b);
    const def = projects.find((x) => x.name === project.name);
    const losses =
      project.done && def ? grow(a, Object.fromEntries(Object.entries(def.gains).map(([k, v]) => [k, -v]))) : '';
    a.projects = a.projects.filter((x) => x !== project);
    m.ruins = Math.min(a.projects.length, m.ruins - 1);
    return 'Projeto destruído • ' + project.name + ' ' + losses;
  }
  fail(false);
}
