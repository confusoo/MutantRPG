import { has, projects, completed, skillLabels, resources, specialist } from './public/livro.js';
import { RECIPES, sanitizeItem, load } from './items.js';
import { SKILLS } from './sheet.js';
import { activeSector } from './sectors.js';
import { vehicleOf, riding, wearGear } from './vehicles.js';
import { canGo } from './public/vehicles-data.js';
import {
  id,
  fail,
  text,
  sum,
  getItem,
  give,
  take,
  change,
  now,
  hurt,
  roll,
  push,
  consume,
  grow,
  picks,
  describe,
  down,
} from './mesa-core.js';
function prepare(r, p, z) {
  const m = r.table,
    s = r.sheets[p.id],
    a = r.campaign.ark,
    who = p.id;
  fail(!m.jobs[who] && s && !down(s));
  const kind = z.kind,
    it = z.item ? getItem(s, z.item) : null;
  let skill = z.skill,
    label,
    options = [],
    repeat = [],
    mod = 0,
    base = 1,
    attr,
    level;
  const job = { id: id(), kind, item: it?.id, target: z.target, detail: text(z.detail, 150) };
  const spec = (role) => {
    fail(s.role === role && s.roleSkill.value > 0, 'Papel incompatível.');
    [label, attr] = specialist[role];
    level = s.roleSkill.value;
  };
  if (m.fight) {
    const f = m.fight,
      b = f.turn[f.active];
    fail(
      !f.pending && r.tokens[f.active]?.owner === who && b.action && ['test', 'heal', 'escape', 'flee'].includes(kind),
      'Sem ação disponível.',
    );
    if (b.heldBy) fail(kind === 'escape', 'Tente escapar primeiro.');
    if (b.holds) fail(false, 'Solte o oponente primeiro.');
    b.action = false;
  }
  switch (kind) {
    case 'build':
    case 'fix':
    case 'tune': {
      spec('Gearhead');
      skill = 'jury';
      if (kind === 'build') {
        const recipe = RECIPES.find((x) => x.key === z.recipe);
        const approved = m.approvals[who];
        fail(
          recipe || (approved?.accepted && approved.name && z.recipe === 'custom'),
          'Peça autorização para uma invenção.',
        );
        job.recipe = recipe?.key || 'custom';
        job.custom = recipe ? null : approved.name;
        const spare = [...new Set(z.scrap || [])];
        fail(
          spare.length && spare.every((x) => getItem(s, x).kind === 'scrap' && x !== z.tool),
          'Escolha a sucata. Separe as ferramentas.',
        );
        job.scrap = spare;
        if (!recipe) delete m.approvals[who];
        label = 'Fabricar • ' + (recipe?.pt || job.custom);
        options = ['last', 'quality', 'custom'];
        if (recipe?.item.prot) {
          options.push('protection');
          repeat.push('protection');
        }
        if (recipe?.key === 'raft') options.push('capacity');
        if (recipe?.item.kind === 'weapon') options.push('damage');
        if (has(s, 'Inventor')) mod += 2;
      } else if (kind === 'fix') {
        fail(it && !it.spent && (it.bonus < it.bonusMax || it.prot < it.protMax || it.dead), 'Sem reparos disponíveis.');
        if (has(s, 'Remendador')) mod += 2;
        label = (it.dead ? 'Fazer o motor pegar • ' : 'Reparar • ') + it.pt;
      } else {
        fail(it?.kind === 'vehicle' && it.understood && !it.spent);
        label = 'Remodelar • ' + it.pt;
        options = ['engine', 'damage', ...(it.key === 'car' ? ['armor'] : [])];
        repeat = options;
        base = 0;
      }
      if (it?.kind === 'vehicle' && has(s, 'Tunador')) mod++;
      break;
    }
    case 'understand':
      fail(it && !it.understood && !it.failed?.includes(who), 'Aguarde instrução ou evolução da Arca.');
      skill = 'comprehend';
      label = 'Compreender artefato';
      options = ['learn'];
      repeat = ['learn'];
      if (has(s, 'Maquinista')) mod += 2;
      break;
    case 'deal':
      spec('Fixer');
      fail(
        ['ark', 'home'].includes(r.campaign.phase) && !m.used[who]?.deal && job.detail,
        'Descreva o acordo na Arca. Uma vez por sessão.',
      );
      (m.used[who] ??= {}).deal = true;
      options = ['bullets', 'grub', 'water', 'booze', 'secret'];
      repeat = options;
      base = 0;
      break;
    case 'path': {
      spec('Stalker');
      const sec = activeSector(r);
      fail(sec, 'Selecione um setor.');
      const key = sec.id + '_' + sec.floor;
      const path = (m.paths[key] ??= { taken: [] });
      fail(!Object.values(m.jobs).some((j) => j.path === key));
      job.path = key;
      job.again = !!path.visited;
      job.cat = has(s, 'Catador') && !!z.cat && !job.again;
      if (job.cat) mod += 2;
      options = ['find', 'grub', 'water', 'bullets', ...(job.again ? [] : ['rot', 'quick', 'cross'])].filter(
        (x) => !path.taken.includes(x),
      );
      if (job.cat) options = [];
      break;
    }
    case 'work': {
      const project = a.projects.find((x) => x.id === z.target && !x.done);
      const def = projects.find((x) => x.name === project?.name);
      fail(
        def && def.skills.includes(skill) && !m.used[who]?.work && ['ark', 'home'].includes(r.campaign.phase),
        'Projeto indisponível ou já trabalhou nesta sessão.',
      );
      (m.used[who] ??= {}).work = true;
      label = project.name;
      if (has(s, 'Pau pra toda obra')) mod += 2;
      break;
    }
    case 'heal': {
      const other = r.sheets[z.target];
      fail(other && z.target !== who);
      job.wound = other.wounds?.find((x) => x.id === z.wound)?.id;
      fail(job.wound || down(other), 'Sem ferimentos ou trauma incapacitante.');
      if (job.wound) mod += (has(s, 'Serra-osso') ? 2 : 0) + (completed(a, 'Cirurgia') ? 2 : 0);
      else if (!now(other, 'emp') && has(s, 'Terapeuta')) mod += 2;
      skill = 'heal';
      label = 'Curar • ' + other.name;
      break;
    }
    case 'flee': {
      // Escape danger at the wheel: Move, with the vehicle's Gear Bonus
      const me = Object.values(r.tokens).find((t) => t.owner === who && t.ride);
      const v = vehicleOf(r, me);
      fail(v && v.veh.driver === me.id && canGo(v), 'Assuma o volante com o motor ligado.');
      skill = 'move';
      label = 'Fugir com ' + v.veh.pt;
      job.vehicle = v.id;
      job.gear = { bonus: v.veh.bonus, understood: true };
      break;
    }
    case 'escape': {
      fail(m.fight?.turn[m.fight.active].heldBy);
      skill = 'fight';
      label = 'Escapar';
      break;
    }
    case 'test': {
      if (skill === 'role') {
        fail(Object.hasOwn(specialist, s.role) && s.roleSkill.value > 0);
        spec(s.role);
      } else fail(Object.hasOwn(skillLabels, skill));
      options = ['custom'];
      repeat = ['custom'];
      if (skill === 'knowzone') options.push('info');
      if (skill === 'endure' && load(s).used > load(s).max) job.overload = true;
      break;
    }
    default:
      fail(false);
  }
  const request = m.requests[who];
  if (request && request.skill === skill && !level && skill !== 'role' && skill !== 'jury' && kind === 'test') {
    mod += request.help.length;
    delete m.requests[who];
  }
  if (!attr) {
    const entry = SKILLS.find((x) => x[0] === skill);
    fail(entry);
    attr = entry[2];
    level = s.skills[skill];
  }
  if (skill === 'endure' && has(s, 'Estóico') && now(s, 'wit') > now(s, attr)) attr = 'wit';
  if (skill === 'scout' && has(s, 'Maus presságios') && now(s, 'emp') > now(s, attr)) attr = 'emp';
  if (skill === 'move')
    for (const [t, k] of [
      ['Atravessar', 'str'],
      ['Cabeça fria', 'wit'],
    ])
      if (has(s, t) && now(s, k) > now(s, attr)) attr = k;
  const tool = z.tool ? getItem(s, z.tool) : null;
  fail(!tool || tool.skill === skill || (kind === 'work' && tool.key === 'hoe'), 'Ferramenta incompatível.');
  mod += m.buffs[who] || 0;
  delete m.buffs[who];
  const dice = roll(s, attr, level, tool || job.gear, mod);
  delete job.gear;
  fail(dice.base.length + dice.skill.length + dice.gear.length > 0, 'Sem dados.');
  return Object.assign(job, { label: label || skillLabels[skill], skill, options, repeat, base, dice });
}
function finish(r, who, j, z) {
  const s = r.sheets[who],
    m = r.table,
    a = r.campaign.ark,
    n = j.dice.successes;
  const list = picks(j.options, z.list || [], Math.max(0, n - j.base), j.repeat);
  const it = j.item && getItem(s, j.item),
    note = text(z.note);
  let out = [];
  consume(s, j.dice);
  if (j.kind === 'escape') {
    if (n) {
      const f = m.fight,
        b = f.turn[f.active],
        other = r.tokens[b.heldBy];
      delete (other.owner ? r.sheets[other.owner] : m.npc[other.id]).holding;
      delete f.turn[b.heldBy].holds;
      delete b.heldBy;
      delete s.grabbed;
    }
    return n ? 'Livre' : 'Continua agarrado';
  } else if (j.kind === 'flee') {
    return n ? 'Escapou! O veículo some na poeira' : 'Não conseguiu se livrar do perigo';
  } else if (j.kind === 'build') {
    for (const k of j.scrap) take(s, k);
    if (!n) return 'Falhou • obtenha nova sucata ou combine outro requisito com o Mestre';
    const rec = RECIPES.find((x) => x.key === j.recipe),
      b = rec?.item || { kind: 'gadget', weight: 1 };
    const obj = sanitizeItem(
      {
        ...b,
        name: rec?.name || j.custom,
        pt: rec?.pt || j.custom,
        key: j.recipe,
        src: 'craft',
        bonus: (b.bonus || 0) + Number(list.includes('quality')),
        prot: (b.prot || 0) + list.filter((x) => x === 'protection').length,
        dmg: (b.dmg || 0) + Number(list.includes('damage')),
        oneUse: !list.includes('last'),
        notePt: [b.notePt, j.detail, describe(list), note].filter(Boolean).join(' • '),
      },
      id(),
    );
    obj.maker = s.name;
    obj.log = [s.name + ' • sessão ' + m.session + ' • ' + describe(list)];
    if (list.includes('capacity')) obj.seats = 10;
    give(s, obj);
    out.push(obj.pt, obj.oneUse ? 'Uso único' : 'Durável');
  } else if (j.kind === 'fix' && it.dead) {
    // a vehicle found in the Zone: one good Jury-rig and the engine runs again
    if (n) {
      it.dead = false;
      out.push('O motor pegou!');
    } else out.push('O motor tossiu e morreu • tente de novo mais tarde');
  } else if (j.kind === 'fix') {
    if (n) {
      it.prot = it.protMax;
      it.bonus = it.bonusMax;
      out.push('Restaurado');
    } else if (!it.prot && !it.bonus) {
      take(s, it.id);
      out.push('Perdido definitivamente');
    } else {
      it.bonusMax = it.bonus;
      it.protMax = it.prot;
      out.push('Máximo reduzido');
    }
  } else if (j.kind === 'tune') {
    if (n) {
      it.original ??= { prot: it.protMax, bonus: it.bonusMax, dmg: it.dmg };
      it.bonus = it.bonusMax = it.original.bonus + list.filter((x) => x === 'engine').length;
      it.prot = it.protMax = it.original.prot + 3 * list.filter((x) => x === 'armor').length;
      it.dmg = (it.original.dmg || 0) + list.filter((x) => x === 'damage').length;
    }
  } else if (j.kind === 'understand') {
    if (!n) {
      (it.failed ??= []).push(who);
      return 'Ainda desconhecido • aguarde ajuda ou DEV';
    }
    const teach = [...new Set(z.teach || [])];
    fail(teach.length <= list.length && teach.every((k) => r.sheets[k] && k !== who));
    it.known = [...new Set([...(it.known || []), who, ...teach])];
    it.understood = true;
    out.push('Artefato compreendido • ensinou ' + teach.length);
  } else if (j.kind === 'work') {
    const pr = a.projects.find((x) => x.id === j.target);
    fail(pr);
    if (!pr.done) {
      pr.progress = Math.min(pr.needed, pr.progress + n);
      out.push(pr.progress + '/' + pr.needed);
      if (pr.progress === pr.needed) {
        pr.done = true;
        out.push('Projeto concluído', grow(a, projects.find((x) => x.name === pr.name).gains));
      }
    }
  } else if (j.kind === 'heal' && n) {
    const t = r.sheets[j.target];
    if (j.wound) {
      const w = t.wounds.find((x) => x.id === j.wound);
      fail(w && w.limit !== 'imediato');
      if (w.limit) w.limit = '';
      else w.days = Math.ceil(w.days / 2);
      out.push('Estabilizado • ' + w.name);
    } else for (const k in t.attrs) if (!now(t, k)) hurt(t, k, -n);
  } else if (j.kind === 'path' || j.kind === 'deal') {
    const path = m.paths[j.path],
      sector = activeSector(r);
    if (path) {
      fail(sector && sector.id + '_' + sector.floor === j.path);
      fail(!list.includes('cross') || list.length === 1, 'Ao atravessar, abra mão dos achados.');
      if (!list.includes('cross')) path.visited = true;
      path.taken.push(...list);
      if (!n) out.push('O perigo percebeu o grupo');
      else if (!j.again && !j.cat) out.push('O grupo percebe o perigo primeiro');
      if (list.includes('rot')) {
        path.rot = sector.rot;
        out.push('Podridão ' + path.rot);
      }
      if ((j.cat && n) || list.includes('find')) {
        const find = sector.items.find((x) => !x.found && x.kind === 'artifact');
        if (find) {
          path.hint = [find.x, find.y];
          out.push('Pista em ' + find.x + ', ' + find.y);
        } else out.push('Sem artefato disponível');
      }
      path.minutes =
        (list.includes('cross') ? 30 : list.includes('quick') ? 60 : 120) * (m.hour >= 18 || m.hour < 6 ? 2 : 1);
      // driving through the Zone takes half the time of walking it
      if (riding(r, who)) path.minutes = Math.ceil(path.minutes / 2);
      out.push(path.minutes + ' min' + (riding(r, who) ? ' (de veículo)' : ''));
    }
    for (const k of list)
      if (Object.hasOwn(resources, k)) {
        const qty = sum(k === 'water' || k === 'booze' ? 2 : 1) * (!path && has(s, 'Trambiqueiro') ? 2 : 1);
        if (path && k === 'grub') s.tainted = (s.tainted || 0) + qty;
        else change(s, k, qty);
        out.push('+' + qty + ' ' + resources[k] + (path && k === 'grub' ? ' contaminado' : ''));
      }
    if (!path && !n) out.push('Mestre • resolva a complicação do acordo');
  }
  if (it) (it.log ??= []).push(j.label + ' • ' + n + ' sucesso(s)');
  return [n ? 'Sucesso' : 'Falha', describe(list), ...out, note].filter(Boolean).join(' · ');
}
export function check(r, p, z) {
  const m = r.table,
    who = p.isGM ? z.who : p.id,
    s = r.sheets[who];
  const j = m.jobs[who];
  if (z.op === 'check') {
    const v = prepare(r, p, z);
    m.jobs[who] = v;
    return v.label + ' • ' + v.dice.successes + ' sucesso(s)';
  }
  fail(j && j.id === z.id, 'Teste encerrado.');
  if (z.op === 'push') {
    push(s, j.dice);
    if (j.vehicle) wearGear(r, j.vehicle, j.dice.gearDamage);
    return j.label + ' • forçou • ' + j.dice.successes + ' sucesso(s)';
  }
  const result = finish(r, who, j, z);
  delete m.jobs[who];
  return j.label + ' • ' + result;
}
