// The mutant's own menu: one window in the middle of the screen, like a
// videogame's character screen, with tabs for what is worn and carried, the
// skill tree, mutations, the workbench and the sheet. Every change goes
// through the same server events and Ações operations as the rest of the
// table, so the rules stay in one place.
import { GEAR, SCRAP, ARTIFACTS, RES, RECIPES, SLOTS, slotFits, load } from '/shared/items.js';
import { salvageList } from '/shared/salvage.js';
import { relics } from './relics.js';
import { ATTRS, SKILLS, CONDITIONS } from '/shared/sheet.js';
import { itemIconSvg } from './item-icons.js';
import { avatarHtml } from './portraits.js';
import { ROLE_ICON } from './tokens.js';
import { frameCanvas, walks, DIRS } from './walkers.js';
import { mutationGlyph, mutationColor } from './mutation-art.js';
import { protectionLayers, weapon } from './combat-stats.js';
import { goods, mutations, traumaByPower, defensivePowers, manualPowers, split, talentList, has, skillLabels, specialist, names, resources, mishaps } from './livro.js';
import { sfx, sfxMuted, setSfxMuted } from './sfx.js';

const TABS = [
  ['inv', 'Inventário', 'M3 8h18v12H3zM8 8V5h8v3M3 13h18'],
  ['tree', 'Atributos', 'M12 21V9M12 13l-5-4M12 11l5-4M7 9V5M17 7V3M12 9V4'],
  ['mut', 'Mutações', 'M12 12h.01M12 3a3 3 0 0 1 3 4l-3 5-3-5a3 3 0 0 1 3-4zM4 18a3 3 0 0 1 2-5l6-1-3 5a3 3 0 0 1-5 1zM20 18a3 3 0 0 1-5 1l-3-5 6 1a3 3 0 0 1 2 3z'],
  ['craft', 'Bancada', 'M4 20l8-8M14 4l6 6-3 3-6-6zM3 21l3-3'],
  ['rest', 'Descanso', 'M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z'],
  ['sheet', 'Ficha', 'M6 3h9l4 4v14H6zM9 9h6M9 13h6M9 17h4'],
];
const ICO = (d, n = 18) => `<svg viewBox="0 0 24 24" width="${n}" height="${n}" aria-hidden="true"><path d="${d}"/></svg>`;
const SLOT_NAME = { head: 'Cabeça', body: 'Corpo', main: 'Mão principal', off: 'Mão secundária', tool: 'Ferramenta' };
const SLOT_GLYPH = {
  head: 'M6 14a6 6 0 0 1 12 0v2H6zM4 16h16',
  body: 'M8 4l-4 3 2 4 2-1v10h8V10l2 1 2-4-4-3-2 2h-4z',
  main: 'M5 19L17 7l1-3-3 1L3 17M14 14l5 5',
  off: 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z',
  tool: 'M14 6a4 4 0 0 0 5 5l-9 9-3-3 9-9a4 4 0 0 0-2-2z',
};
// short descriptions in our own words, for the skill tree tooltips
const SKILL_INFO = {
  endure: 'Aguentar fome, frio, dor e cansaço.',
  force: 'Arrombar, erguer, empurrar com força bruta.',
  fight: 'Combate corpo a corpo, com ou sem arma.',
  sneak: 'Passar despercebido e emboscar.',
  move: 'Correr, saltar, escalar e fugir.',
  shoot: 'Armas de disparo e arremesso.',
  scout: 'Perceber perigos e detalhes à distância.',
  comprehend: 'Entender artefatos do Mundo Antigo.',
  knowzone: 'Saber o que é cada criatura e fenômeno.',
  sense: 'Ler intenções e mentiras.',
  manipulate: 'Convencer, barganhar, intimidar com palavras.',
  heal: 'Tratar ferimentos e traumas.',
};
const ATTR_COLOR = { str: '#d8574a', agi: '#d9b72b', wit: '#5aa0d8', emp: '#c25bb0' };
const XP_COST = 5;
const KIND_PT = { weapon: 'Arma', armor: 'Armadura', gear: 'Equipamento', gadget: 'Engenhoca', vehicle: 'Veículo', scrap: 'Sucata', consumable: 'Consumível', artifact: 'Artefato' };
const MAX_LEVEL = 5;

export function initCharMenu({ $, esc: e, send, toast, getState, items, showTab, sheetTab }) {
  const S = () => getState();
  const root = document.createElement('div');
  root.id = 'cm';
  root.className = 'cm hidden';
  root.dataset.noi18n = '';
  root.innerHTML = `<div class="cm-win" role="dialog" aria-modal="true" aria-label="Menu do mutante">
      <header class="cm-top">
        <nav class="cm-tabs"></nav>
        <div class="cm-right"><button type="button" class="cm-ico" data-cm="sound" title="Som"></button><button type="button" class="cm-ico" data-cm="close" title="Fechar (Esc)">✕</button></div>
      </header>
      <div class="cm-who"></div>
      <div class="cm-body"></div>
      <div class="cm-pop hidden"></div>
    </div>`;
  document.body.append(root);
  const body = root.querySelector('.cm-body'),
    pop = root.querySelector('.cm-pop');
  let tab = 'inv',
    owner = null,
    sel = null, // selected item id
    recipe = RECIPES[0].key,
    mutTarget = '',
    dir = 0,
    spin = null,
    busy = false,
    lastSig = '';

  const sheet = () => S()?.sheets?.[owner];
  const canEdit = () => S()?.isGM || owner === S()?.me;
  const book = () => !!S()?.table?.book;
  const fight = () => S()?.table?.fight;
  const token = () => S()?.tokens?.find((t) => t.owner === owner);
  const isOpen = () => !root.classList.contains('hidden');

  function open(which = tab, who = null) {
    const st = S();
    if (!st) return;
    owner = who || (st.isGM ? owner || Object.keys(st.sheets)[0] : st.me);
    if (!st.sheets[owner]) return toast(st.isGM ? 'Esse jogador ainda não tem ficha.' : 'Crie seu personagem primeiro.');
    tab = which;
    if (!isOpen()) sfx('open');
    root.classList.remove('hidden');
    document.body.classList.add('cm-open');
    render(true);
  }
  function close() {
    if (!isOpen()) return;
    sfx('close');
    root.classList.add('hidden');
    document.body.classList.remove('cm-open');
    closePop();
    stopSpin();
  }
  root.addEventListener('pointerdown', (ev) => {
    if (ev.target === root) close();
  });

  // ---------- top: tabs and the mutant's banner ----------
  const tabs = () => TABS.filter(([key]) => key !== 'craft' || sheet().role === 'Gearhead');
  const canAdd = () => canEdit() && (S().isGM || !book());
  function head() {
    const s = sheet();
    const st = S();
    const nav = root.querySelector('.cm-tabs');
    nav.innerHTML = tabs().map(([k, n, d], i) => `<button type="button" data-cm-tab="${k}" class="${tab === k ? 'on' : ''}" aria-label="${n}" title="${n} (${i + 1})">${ICO(d)}<span>${n}</span></button>`).join('');
    nav.querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    root.querySelector('[data-cm="sound"]').innerHTML = sfxMuted() ? '🔇' : '🔊';
    const pcs = st.players.filter((p) => !p.isGM && st.sheets[p.id]);
    const picker =
      st.isGM && pcs.length > 1
        ? `<select data-cm="who">${pcs.map((p) => `<option value="${p.id}" ${p.id === owner ? 'selected' : ''}>${e(st.sheets[p.id].name || p.name)}</option>`).join('')}</select>`
        : '';
    const bar = (k) => {
      const n = s.attrs[k] - s.dmg[k];
      return `<span class="cm-attr" style="--c:${ATTR_COLOR[k]}" title="${names[k]} ${n}/${s.attrs[k]}"><em>${names[k].slice(0, 3)}</em>${Array.from({ length: s.attrs[k] }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
    };
    root.querySelector('.cm-who').innerHTML = `<span class="cm-face">${avatarHtml(s, 'av-sm')}</span>
      <div class="cm-name"><b>${e(s.name || 'Mutante')}</b><small>${e(s.role)}${picker ? ' · ' : ''}${picker}</small></div>
      <div class="cm-bars">${ATTRS.map(([k]) => bar(k)).join('')}</div>
      <div class="cm-pts"><span title="Pontos de experiência"><em>XP</em><b>${s.xp}</b></span><span title="Pontos de mutação"><em>PM</em><b>${s.mp}</b></span><span title="Podridão"><em>☣</em><b>${s.rot}${s.rotPerm ? '+' + s.rotPerm : ''}</b></span></div>`;
  }

  // ---------- inventory: paper doll + grid, like a crafting-game window ----------
  function slot(sl) {
    const s = sheet();
    const it = s.items.find((i) => i.slot === sl);
    return `<div class="cm-slot ${it ? 'full' : ''} ${sel === it?.id ? 'sel' : ''}" data-slot="${sl}" title="${SLOT_NAME[sl]}">
      ${it ? `<button type="button" class="cm-cell" data-item="${it.id}" ${canEdit() ? 'draggable="true"' : ''}>${itemIconSvg(it, 40)}${badge(it)}</button>` : `<span class="cm-ghost">${ICO(SLOT_GLYPH[sl], 26)}</span>`}
      <small>${SLOT_NAME[sl]}</small></div>`;
  }
  const badge = (i) =>
    i.doses !== null && i.doses !== undefined
      ? `<i class="cm-badge">${i.doses}</i>`
      : i.bonusMax
        ? `<i class="cm-badge ${i.bonus ? '' : 'bad'}">+${i.bonus}</i>`
        : i.protMax
          ? `<i class="cm-badge">⛨${i.prot}</i>`
          : '';
  function recovery() {
    const s = sheet();
    const food = Number(!!s.cond.starving), drink = Number(!!s.cond.dehydrated);
    const blocked = owner !== S().me ? 'O jogador confirma o próprio descanso.'
      : fight() ? 'Aguarde o fim do conflito.'
      : s.cond.hypothermic ? 'Aqueça-se primeiro.'
      : food > s.res.grub || drink > s.res.water ? 'Faltam provisões para matar a fome ou a sede.' : '';
    const ration = (attr, key, extra) => {
      const max = Math.max(0, Math.min(s.dmg[attr], s.res[key] - extra));
      return `<label><span style="color:${ATTR_COLOR[attr]}">${names[attr]} · ${s.attrs[attr]-s.dmg[attr]}/${s.attrs[attr]}</span>
        <select name="${key}" ${max ? '' : 'disabled'}>${Array.from({ length: max + 1 }, (_, n) =>
          `<option value="${n}">+${n} · ${n + extra} ${resources[key]}</option>`).join('')}</select></label>`;
    };
    const uses = s.items.filter(i => i.understood && (i.heal || (i.doses !== null && i.kind !== 'weapon')));
    return `<div class="cm-camp">
      <section><h4>Descanso · 4 horas</h4>
        <p class="cm-hint">Cada ponto custa uma ração. O Mestre avança o relógio.</p>
        ${food ? '<p>Fome · 1 Grude extra incluído</p>' : ''}
        ${drink ? '<p>Sede · 1 Água extra incluída</p>' : ''}
        <fieldset ${blocked ? 'disabled' : ''}>
          ${ration('str','grub',food)}${ration('agi','water',drink)}
          <label><span style="color:${ATTR_COLOR.wit}">${names.wit} · ${s.attrs.wit-s.dmg.wit}/${s.attrs.wit}</span>
            <span><input type="checkbox" name="sleep"> Dormir · ${s.cond.sleepless ? 'curar insônia' : '+' + s.dmg.wit}</span></label>
          <label><span style="color:${ATTR_COLOR.emp}">${names.emp} · ${s.attrs.emp-s.dmg.emp}/${s.attrs.emp}</span>
            <span>${has(s,'Solitário') ? 'Solitário' : '<input type="checkbox" name="bond"> Conexão'} · +${s.dmg.emp}</span></label>
          <button class="btn primary" data-cm="rest">Confirmar descanso</button>
        </fieldset><p class="bad">${blocked}</p>
      </section>
      <section><h4>Provisões</h4>
        ${RES.map(key => `<div class="cm-stock">${itemIconSvg({ key, kind:'scrap', understood:true }, 28)}
          <b>${resources[key]}</b><span class="cm-step">
          ${canAdd() ? `<button data-stock="${key}" data-d="-1" aria-label="Remover ${resources[key]}" ${s.res[key] ? '' : 'disabled'}>−</button>` : ''}
          <b>${s.res[key]}</b>
          ${canAdd() ? `<button data-stock="${key}" data-d="1" aria-label="Adicionar ${resources[key]}">+</button>` : ''}</span></div>`).join('')}
        <h4>Consumíveis</h4>
        ${uses.map(i => `<div class="cm-stock">${itemIconSvg(i,36)}<div><b>${e(items.nm(i))}</b><div class="chips">${items.chips(i)}</div>
          <small>${i.heal ? 'Recupera ' + (names[i.heal] || (i.heal === 'all' ? 'todos os atributos' : '3 de Força')) : e(items.note(i) || '')}</small></div>
          <button class="btn" data-use="${e(i.id)}" ${!canEdit() || i.doses === 0 || (book() && fight() && !S().isGM) ? 'disabled' : ''}>Usar</button></div>`).join('') || '<p class="cm-hint">Nenhum consumível disponível.</p>'}
      </section></div>`;
  }

  function addItem() {
    const playerId = owner;
    const dialog = document.createElement('dialog');
    dialog.className = 'cm-picker';
    const catalog = [];
    function group(label, list, payload) {
      for (const x of list) catalog.push({ label, name: items.nm(x), payload: payload(x) });
    }
    group('Equipamento', GEAR, x => ({ src:'gear', key:x.key }));
    group('Feira', goods({ food:0, projects:[] }).filter(x => !RES.includes(x.key) && !x.note?.startsWith('serviço') && !GEAR.some(g => g.key === x.key)),
      x => ({ item:{ ...x, pt:x.name, notePt:x.note, prot:x.key === 'suit' ? 3 : x.prot, oneUse:x.key === 'torch' } }));
    group('Engenhoca', RECIPES.filter(x => !GEAR.some(g => g.key === x.key)), x => ({ item:{ ...x.item, key:x.key, name:x.name, pt:x.pt } }));
    group('Sucata', SCRAP, x => ({ src:'scrap', key:x.key }));
    if (S().isGM) {
      group('Artefato', ARTIFACTS, x => ({ src:'artifact', key:x.key }));
      group('Relíquia', relics.filter(x => x.tier), x => ({ src:'relic', key:x.key }));
      if (book()) group('D666', salvageList, x => ({ roll:x.roll }));
    }
    dialog.innerHTML = `<h4><button class="btn cm-add" data-close>Fechar</button>${e(sheet().name)} · Adicionar</h4>
      <input type="search" maxlength="40" placeholder="Buscar ou criar item…" aria-label="Buscar ou criar item" autofocus>
      <div class="cm-results"></div>`;
    root.append(dialog);
    const input = dialog.querySelector('input'), list = dialog.querySelector('.cm-results');
    const fold = value => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
    input.oninput = () => {
      const name = input.value.trim();
      list.innerHTML = (name ? `<div class="cm-custom"><select aria-label="Tipo do item personalizado">
        <option value="">Equipamento</option>
        ${Object.entries(names).map(([k,v]) => `<option value="${k}">Curar ${v} · 1 dose</option>`).join('')}
        <option value="all">Curar tudo · 1 dose</option>
      </select><button class="btn primary" data-custom>Criar “${e(name)}”</button></div>` : '') + catalog.map(({label, name: title}, index) =>
        fold(label + ' ' + title).includes(fold(name)) ? `<button class="btn" data-index="${index}">${e(title)} <small>${label} ＋</small></button>` : '').join('');
      list.scrollTop = 0;
    };
    dialog.onclick = async ev => {
      const btn = ev.target.closest('button');
      if (!btn) return;
      if (btn.hasAttribute('data-close')) return dialog.close();
      const heal = list.querySelector('select')?.value;
      const payload = catalog[btn.dataset.index]?.payload || {
        item:{ name:input.value.trim(), kind:heal ? 'consumable' : 'gear', heal, doses:heal ? 1 : null }
      };
      btn.disabled = true;
      const res = payload.roll
        ? await mesa({ op:'scrap', who:playerId, roll:payload.roll })
        : await send('item:add', { playerId, ...payload });
      btn.disabled = false;
      if (res?.ok) {
        dialog.close();
        sfx('equip');
      }
    };
    dialog.onclose = () => dialog.remove();
    input.oninput();
    dialog.showModal();
  }

  function inventory() {
    const s = sheet();
    const { used, max } = load(s);
    const loose = s.items.filter((i) => !i.slot);
    const cols = innerWidth < 640 ? 5 : 8;
    const cells = loose.map(
      (i) =>
        `<button type="button" class="cm-cell ${i.understood ? '' : 'mystery'} ${i.src === 'artifact' ? 'art' : ''} ${i.bonusMax > 0 && !i.bonus ? 'broken' : ''} ${sel === i.id ? 'sel' : ''}" data-item="${i.id}" ${canEdit() ? 'draggable="true"' : ''} title="${e(items.nm(i))}">${itemIconSvg(i, 40)}${badge(i)}</button>`,
    );
    while (cells.length < Math.max(cols * 4, Math.ceil((loose.length + 1) / cols) * cols)) cells.push('<span class="cm-cell empty"></span>');
    const prot = protectionLayers(s).reduce((n, i) => n + (i.prot || 0), 0);
    const w = weapon(s, 'fight') || weapon(s, 'shoot');
    return `<div class="cm-inv">
      <section class="cm-doll">
        <div class="cm-doll-col">${slot('head')}${slot('body')}${slot('tool')}</div>
        <div class="cm-hero">
          <canvas class="cm-sprite" width="32" height="32"></canvas>
          <div class="cm-pedestal"></div>
          <div class="cm-turn"><button type="button" data-cm="turn" data-d="-1" title="Girar">◀</button><button type="button" data-cm="turn" data-d="1" title="Girar">▶</button></div>
        </div>
        <div class="cm-doll-col">${slot('main')}${slot('off')}
          <div class="cm-stat"><span title="Proteção">⛨ <b>${prot}</b></span><span title="Dano da arma">⚔ <b>${w?.dmg || 1}</b></span></div>
        </div>
        <div class="cm-res">${RES.map((k) => `<span title="${resources[k]}">${itemIconSvg({ key: k, kind: 'scrap', understood: true }, 22)}<b>${s.res[k] || 0}</b></span>`).join('')}</div>
        <div class="cm-load ${used > max ? 'bad' : ''}"><span>Carga ${used}/${max}</span><i><i style="width:${Math.min(100, max ? (used / max) * 100 : 100)}%"></i></i></div>
      </section>
      <section class="cm-bag">
        <h4>${canAdd() ? '<button class="btn primary cm-add" data-cm="add">+ Adicionar</button>' : ''}Mochila <small>${loose.length} ${loose.length === 1 ? 'item' : 'itens'}</small></h4>
        <div class="cm-grid" style="--cols:${cols}" data-grid>${cells.join('')}</div>
        <div class="cm-detail">${detail()}</div>
      </section>
    </div>`;
  }
  function detail() {
    const s = sheet();
    const it = sel && s.items.find((i) => i.id === sel);
    if (!it) return `<p class="cm-hint">Toque num item para ver o que ele faz. Arraste para um espaço do corpo para equipar${innerWidth < 640 ? '' : ', ou para fora dele para guardar'}.</p>`;
    const acts = canEdit() ? items.actionsFor(it, owner) : [];
    const tz = items.teaser(it),
      nt = items.note(it);
    return `<div class="cm-item"><span class="cm-item-ic">${itemIconSvg(it, 56)}</span><div>
        <b>${e(items.nm(it))}</b><small>${it.src === 'artifact' ? 'Artefato' : e(KIND_PT[it.kind] || it.kind)}${it.slot ? ' · ' + SLOT_NAME[it.slot] : ''}</small>
        ${!it.understood && tz ? `<p class="teaser">“${e(tz)}”</p>` : ''}
        ${it.understood ? `<div class="chips">${items.chips(it)}</div>` : ''}
        ${it.understood && nt ? `<p class="muted">${e(nt)}</p>` : ''}
        ${acts.length ? `<div class="cm-acts">${acts.join('')}${`<button class="btn ghost" data-act="drop">✕ Largar</button>`}</div>` : ''}
      </div></div>`;
  }
  // the character turning on its pedestal, walking in place
  function startSpin() {
    stopSpin();
    const cv = body.querySelector('.cm-sprite');
    if (!cv) return;
    const icon = token()?.icon || ROLE_ICON[sheet().role] || 'arkmutant';
    if (!walks(icon)) return;
    const g = cv.getContext('2d');
    let f = 0;
    const draw = () => {
      g.clearRect(0, 0, 32, 32);
      g.imageSmoothingEnabled = false;
      g.drawImage(frameCanvas(icon, DIRS[dir], [0, 1, 0, 2][f++ % 4]), 0, 0, 32, 32);
    };
    draw();
    spin = setInterval(draw, 220);
  }
  function stopSpin() {
    clearInterval(spin);
    spin = null;
  }

  // ---------- skill tree ----------
  function tree() {
    const s = sheet();
    const edit = canEdit() && !S().isGM ? true : canEdit();
    const blocked = fight() ? 'Evolução suspensa durante o conflito.' : '';
    const afford = s.xp >= XP_COST && !blocked && edit;
    const branch = (k, label, value, info, attr) => {
      const nodes = Array.from({ length: MAX_LEVEL }, (_, i) => {
        const lvl = i + 1;
        const own = value >= lvl;
        const next = lvl === value + 1;
        return `<button type="button" class="cm-node ${own ? 'own' : ''} ${next && afford ? 'buy' : ''}" ${next && afford ? `data-cm="evolve" data-key="${k}" data-label="${e(label)}" data-lvl="${lvl}"` : 'disabled'} title="${e(label)} ${lvl}${next ? (afford ? ' · evoluir por 5 XP' : ' · precisa de 5 XP') : ''}"><span>${lvl}</span></button>`;
      }).join('<i class="cm-link"></i>');
      return `<div class="cm-branch" style="--c:${ATTR_COLOR[attr]}"><div class="cm-branch-head"><b>${e(label)}</b><small>${e(info)}</small></div><div class="cm-nodes">${nodes}</div></div>`;
    };
    const trunks = ATTRS.map(([a]) => {
      const n = s.attrs[a] - s.dmg[a];
      const skills = SKILLS.filter(([, , at]) => at === a)
        .map(([k]) => branch(k, skillLabels[k], s.skills[k], SKILL_INFO[k], a))
        .join('');
      return `<section class="cm-trunk" style="--c:${ATTR_COLOR[a]}">
        ${skills}
        <div class="cm-root"><span class="cm-root-hex"><b>${n}</b><small>/${s.attrs[a]}</small></span><em>${names[a]}</em></div>
      </section>`;
    }).join('');
    const spec = specialist[s.role];
    const role = spec
      ? `<section class="cm-spec" style="--c:${ATTR_COLOR[spec[1]]}">${branch('role', spec[0], s.roleSkill.value, 'Perícia de especialista do seu papel (' + names[spec[1]] + ').', spec[1])}</section>`
      : '';
    const pool = [...new Set([...(talentList[s.role] || []), ...talentList.all])];
    const mine = split(s.talents);
    const extra = mine.filter((x) => !pool.includes(x));
    const talents = [...extra, ...pool]
      .map((x) => {
        const own = has(s, x);
        const roleT = (talentList[s.role] || []).includes(x);
        return `<button type="button" class="cm-talent ${own ? 'own' : ''} ${roleT ? 'role' : ''} ${!own && afford ? 'buy' : ''}" ${!own && afford ? `data-cm="evolve" data-key="${e(x)}" data-label="${e(x)}"` : 'disabled'} title="${own ? 'Você tem este talento' : afford ? 'Aprender por 5 XP' : 'Custa 5 XP'}">${roleT ? '★ ' : ''}${e(x)}</button>`;
      })
      .join('');
    return `<div class="cm-tree">
      <div class="cm-xp"><b>${s.xp}</b><span>XP disponível</span><small>${blocked || 'Cada nível de perícia ou talento novo custa 5 XP. Atributos só mudam por regras do livro (com o Mestre).'}</small></div>
      <div class="cm-trunks">${trunks}</div>
      ${role}
      <section class="cm-talents"><h4>Talentos <small>${mine.length} aprendido(s) · ★ do seu papel</small></h4><div>${talents}</div></section>
    </div>`;
  }

  // ---------- mutations ----------
  function targets() {
    const st = S();
    const out = { [owner]: (sheet().name || 'Você') + ' (você)' };
    for (const p of st.players) if (!p.isGM && st.sheets[p.id] && p.id !== owner) out[p.id] = st.sheets[p.id].name || p.name;
    for (const [k, v] of Object.entries(st.table?.npc || {})) out[k] = v.name;
    return out;
  }
  function mutationsTab() {
    const s = sheet();
    const list = split(s.mutations);
    const aura = S().table?.aura?.[token()?.id];
    const f = fight();
    const tgt = targets();
    if (!tgt[mutTarget]) mutTarget = owner;
    const riskDefault = Object.entries(s.attrs).sort((a, b) => b[1] - a[1])[0][0];
    const pips = Array.from({ length: 10 }, (_, i) => `<i class="${i < s.mp ? 'on' : ''}"></i>`).join('');
    const cards = list.length
      ? list
          .map((n) => {
            const card = mutations.find((c) => c[0] === n);
            const color = mutationColor(n);
            if (!card) return `<section class="cm-mut" style="--c:${color}"><div class="cm-mut-art">${mutationGlyph(n, 72)}</div><div><b>${e(n)}</b><p class="cm-hint">Mutação fora da lista do livro. Combine o efeito com o Mestre.</p></div></section>`;
            const effects = card[2].split('|');
            return `<section class="cm-mut" style="--c:${color}">
              <div class="cm-mut-art">${mutationGlyph(n, 72)}<small>p. ${card[1]}</small></div>
              <div class="cm-mut-body"><b>${e(n)}</b>
                <div class="cm-effects">${effects
                  .map((x, i) => {
                    const tag = x.startsWith('R ') ? '<em class="r">Reação</em>' : x.startsWith('A ') ? '<em class="a">Aprimora</em>' : f ? '<em>Ação</em>' : '';
                    const label = x.replace(/^[RA] /, '');
                    const detail = traumaByPower.has(x) ? ' · −1 ' + names[traumaByPower.get(x)] + '/PM'
                      : defensivePowers.has(x) ? ' · bloqueia 1 dano/PM'
                      : manualPowers.has(x) ? ' · com o Mestre' : '';
                    return `<button type="button" class="cm-effect" ${canEdit() && book() && s.mp > 0 ? '' : 'disabled'} data-cm="cast" data-key="${e(n)}" data-index="${i}" title="Ativar ${e(label)}">${tag}<span>${e(label + detail)}</span></button>`;
                  })
                  .join('')}</div>
              </div>
            </section>`;
          })
          .join('')
      : '<p class="cm-hint">Nenhuma mutação ainda. Ela aparece aqui quando é sorteada na criação ou pelo Mestre.</p>';
    return `<div class="cm-muts">
      <div class="cm-mp"><span>Pontos de mutação</span><div class="cm-mp-pips">${pips}</div><b>${s.mp}/10</b></div>
      ${aura ? `<div class="cm-aura"><b>${aura === 'fly' ? '🪽 Voando' : aura === 'camo' ? '◌ Camuflado' : '✦ Brilhando'}</b><button type="button" class="btn primary" data-cm="land">${aura === 'fly' ? 'Pousar' : 'Encerrar efeito'}</button></div>` : ''}
      <div class="cm-cast-opts">
        <label>PM a gastar<span class="cm-step"><button type="button" data-cm="cost" data-d="-1">−</button><b data-cost>1</b><button type="button" data-cm="cost" data-d="1">+</button></span></label>
        <label>Alvo<select data-cm="target">${Object.entries(tgt).map(([k, v]) => `<option value="${k}" ${k === mutTarget ? 'selected' : ''}>${e(v)}</option>`).join('')}</select></label>
        ${list.includes('Parasita') ? `<label>Atributo de Parasita<select data-cm="attribute">${ATTRS.map(([k]) => `<option value="${k}">${names[k]}</option>`).join('')}</select></label>` : ''}
        <label title="Se sair o revés 1, este atributo perde um ponto para sempre">Risco permanente<select data-cm="risk">${ATTRS.map(([k]) => `<option value="${k}" ${k === riskDefault ? 'selected' : ''}>${names[k]}</option>`).join('')}</select></label>
      </div>
      ${!book() ? '<p class="cm-hint">Ative o modo Livro (Mestre) para usar mutações com custo e revés automáticos.</p>' : ''}
      <div class="cm-mut-list">${cards}</div>
      <p class="cm-hint">Combine os efeitos narrativos com o Mestre. Cada PM vira um dado: um 1 causa um revés (${e(mishaps.slice(1, 4).join(' · '))}…). ${f ? 'No conflito, efeitos comuns gastam sua ação; Reações e Aprimoramentos não.' : ''}</p>
    </div>`;
  }

  // ---------- workbench ----------
  function craft() {
    const s = sheet();
    const r = RECIPES.find((x) => x.key === recipe) || RECIPES[0];
    const gear = s.role === 'Gearhead';
    const scrap = s.items.filter((i) => i.kind === 'scrap' && !i.slot);
    const tools = s.items.filter((i) => i.skill === 'jury' && i.understood);
    const need = r.cost;
    const ingr = Array.from({ length: Math.max(need, 1) }, (_, i) => {
      const it = scrap[i];
      return `<span class="cm-cell ${it ? '' : 'empty miss'}">${it ? itemIconSvg(it, 34) : ''}</span>`;
    }).join('');
    const ok = gear && scrap.length >= need && canEdit() && !fight();
    const groups = [
      ['Armas e armaduras', RECIPES.filter((x) => !x.gadget)],
      ['Engenhocas', RECIPES.filter((x) => x.gadget)],
    ];
    return `<div class="cm-craft">
      <section class="cm-recipes">${groups
        .map(
          ([title, list]) =>
            `<h4>${title}</h4><div class="cm-rgrid">${list
              .map(
                (x) =>
                  `<button type="button" class="cm-cell ${x.key === recipe ? 'sel' : ''} ${scrap.length >= x.cost ? '' : 'dim'}" data-cm="recipe" data-key="${x.key}" title="${e(x.pt)} · ${x.cost} sucata(s)">${itemIconSvg({ ...x.item, key: x.key, understood: true }, 34)}<i class="cm-badge">${x.cost}</i></button>`,
              )
              .join('')}</div>`,
        )
        .join('')}</section>
      <section class="cm-recipe">
        <h4>${e(r.pt)}</h4>
        <div class="cm-formula">
          <div class="cm-ingr">${ingr}</div>
          <span class="cm-arrow">➜</span>
          <span class="cm-cell big">${itemIconSvg({ ...r.item, key: r.key, understood: true }, 56)}</span>
        </div>
        <div class="chips">${items.chips({ ...r.item, doses: r.item.doses ?? null }, true)}</div>
        ${r.item.notePt || r.item.note ? `<p class="muted">${e(r.item.notePt || r.item.note)}</p>` : ''}
        ${r.needPt ? `<p class="muted">Precisa de: ${e(r.needPt)}</p>` : ''}
        <p class="${scrap.length < need ? 'bad' : 'muted'}">Sucata: você tem ${scrap.length}, a receita pede ${need}. ${r.gadget ? 'Engenhoca: um uso, a menos que uma façanha a torne durável.' : ''}</p>
        <label>Ferramenta<select data-cm="tool"><option value="">Mãos nuas</option>${tools.map((i) => `<option value="${i.id}">${e(items.nm(i))} (+${i.bonus})</option>`).join('')}</select></label>
        <button type="button" class="btn primary cm-big" data-cm="build" ${ok ? '' : 'disabled'}>⚒ Fabricar · rolar Astúcia + Gambiarra</button>
        <p class="cm-hint">${gear ? (fight() ? 'Termine o conflito antes de fabricar.' : 'Um sucesso fabrica. Sucessos extras viram melhorias. Falhar perde a sucata (você pode forçar).') : 'Só o Engenhoqueiro faz gambiarras. Peça a ele ou leve a sucata à Feira.'}</p>
      </section>
    </div>`;
  }

  // ---------- sheet ----------
  function sheetTabHtml() {
    const s = sheet();
    const ro = !canEdit();
    const area = (k, title, rows = 3) => `<label>${title}<textarea data-sf="${k}" rows="${rows}" ${ro ? 'disabled' : ''}>${e(s[k] || '')}</textarea></label>`;
    return `<div class="cm-sheet">
      <section class="cm-portrait">${avatarHtml(s, 'av-lg')}<b>${e(s.name)}</b><small>${e(s.role)}</small>
        <div class="cm-conds">${CONDITIONS.map(([k, n]) => `<span class="${s.cond[k] ? 'on' : ''}">${{ starving: 'Faminto', dehydrated: 'Desidratado', sleepless: 'Sem dormir', hypothermic: 'Hipotérmico' }[k] || n}</span>`).join('')}</div>
        ${(s.wounds || []).length ? `<div class="cm-wounds"><b>Ferimentos</b>${s.wounds.map((w) => `<span>${e(w.name || w)}</span>`).join('')}</div>` : ''}
        <button type="button" class="btn" data-cm="fullsheet">Ficha completa</button>
      </section>
      <section class="cm-texts">
        <label>Grande sonho<input data-sf="dream" maxlength="200" value="${e(s.dream || '')}" ${ro ? 'disabled' : ''}></label>
        ${area('relationships', 'Relações (parceiros, rivais, protegidos)')}
        ${area('notes', 'Anotações', 5)}
        <p class="cm-hint">Salva sozinho enquanto você escreve.</p>
      </section>
    </div>`;
  }

  // ---------- render ----------
  function render(force = false) {
    if (!isOpen()) return;
    const st = S();
    const s = sheet();
    if (!s) return close();
    if (tab === 'craft' && s.role !== 'Gearhead') tab = 'rest';
    // skip repainting while the player types in the sheet or the state did not touch this sheet
    const sig = JSON.stringify([tab, sel, recipe, s, st.table?.aura?.[token()?.id], !!fight(), st.table?.book, innerWidth < 640]);
    if (!force && sig === lastSig) return;
    if (tab === 'sheet' && !force && body.contains(document.activeElement) && document.activeElement.matches('textarea,input')) return;
    lastSig = sig;
    head();
    const scroll = body.scrollTop;
    root.dataset.tab = tab;
    body.innerHTML = tab === 'inv' ? inventory() : tab === 'tree' ? tree() : tab === 'mut' ? mutationsTab() : tab === 'rest' ? recovery() : tab === 'craft' ? craft() : sheetTabHtml();
    if (tab === 'mut' && canEdit() && (st.isGM || !book() || !(st.table.started || st.table.ended || fight()))) {
      const editor = document.createElement('div');
      editor.className = 'cm-edit-mut';
      editor.innerHTML = `<label>Mutações · uma por linha<textarea maxlength="2000">${e(s.mutations)}</textarea></label>
        <select><option value="">+ Adicionar mutação</option>${mutations.map(([name]) => `<option>${e(name)}</option>`).join('')}</select>
        <button class="btn">Salvar mutações</button>`;
      const field = editor.querySelector('textarea');
      editor.querySelector('select').onchange = ({target}) => {
        field.value = [...new Set([...split(field.value), target.value])].join('\n');
        target.value = '';
      };
      editor.querySelector('button').onclick = () => send('sheet:mutations', {
        playerId: owner, previous: s.mutations, mutations: field.value
      });
      body.prepend(editor);
    }
    body.scrollTop = force ? 0 : scroll;
    if (tab === 'inv') startSpin();
    else stopSpin();
    const costEl = body.querySelector('[data-cost]');
    if (costEl) costEl.textContent = Math.min(Math.max(1, cost), Math.max(1, s.mp));
  }
  let cost = 1;

  // ---------- actions ----------
  async function mesa(z) {
    if (busy) return null;
    busy = true;
    try {
      return await send('mesa', { ...z, seq: S().table.seq });
    } finally {
      busy = false;
    }
  }
  function confirmPop(anchor, html, onYes) {
    pop.innerHTML = `${html}<div class="cm-pop-row"><button type="button" class="btn" data-pop="no">Cancelar</button><button type="button" class="btn primary" data-pop="yes">Confirmar</button></div>`;
    pop.classList.remove('hidden');
    const r = anchor.getBoundingClientRect(),
      w = root.querySelector('.cm-win').getBoundingClientRect();
    pop.style.left = Math.max(8, Math.min(w.width - pop.offsetWidth - 8, r.left - w.left + r.width / 2 - pop.offsetWidth / 2)) + 'px';
    pop.style.top = Math.max(8, Math.min(w.height - pop.offsetHeight - 8, r.bottom - w.top + 8)) + 'px';
    pop.onclick = (ev) => {
      const b = ev.target.closest('[data-pop]');
      if (!b) return;
      closePop();
      if (b.dataset.pop === 'yes') onYes();
    };
  }
  function closePop() {
    pop.classList.add('hidden');
    pop.onclick = null;
  }

  async function evolve(btn) {
    const key = btn.dataset.key,
      label = btn.dataset.label,
      lvl = btn.dataset.lvl;
    confirmPop(btn, `<b>${lvl ? `${e(label)} → nível ${lvl}` : `Aprender ${e(label)}`}</b><p>Custa 5 XP (você tem ${sheet().xp}).</p>`, async () => {
      let res;
      if (book()) res = await mesa({ op: 'evolve', key });
      else {
        // free table: change the sheet directly with the same price
        const s = structuredClone(sheet());
        if (key === 'role') s.roleSkill.value++;
        else if (Object.hasOwn(s.skills, key)) s.skills[key]++;
        else s.talents = split(s.talents).concat(key).join('\n');
        s.xp -= XP_COST;
        res = await send('sheet:update', { playerId: owner, sheet: s, seq: S().table?.seq });
      }
      if (res?.ok) {
        sfx('levelup');
        btn.classList.add('pop');
      } else sfx('denied');
    });
  }
  async function cast(btn) {
    const s = sheet();
    const key = btn.dataset.key,
      index = Number(btn.dataset.index);
    const n = Math.min(Math.max(1, cost), s.mp);
    const card = mutations.find((c) => c[0] === key);
    const label = card[2].split('|')[index].replace(/^[RA] /, '');
    const risk = body.querySelector('[data-cm="risk"]')?.value || 'str';
    const attribute = body.querySelector('[data-cm="attribute"]')?.value;
    const z = { op: 'cast', attribute, key, index, cost: n, to: mutTarget || owner, attr: risk };
    if (S().isGM && owner !== S().me) return toast('Ative pela conta do jogador.');
    const res = await mesa(z);
    if (res?.ok) {
      toast(res.msg);
      // let the player see the animation on the map
      if (innerWidth < 900) close();
    } else sfx('denied');
    void label;
  }

  root.addEventListener('click', async (ev) => {
    const tb = ev.target.closest('[data-cm-tab]');
    if (tb) {
      tab = tb.dataset.cmTab;
      sel = null;
      sfx('tab');
      closePop();
      return render(true);
    }
    const cell = ev.target.closest('.cm-cell[data-item]');
    if (cell) {
      sel = sel === cell.dataset.item ? null : cell.dataset.item;
      sfx('tab');
      return render(true);
    }
    const act = ev.target.closest('[data-act]');
    if (act && act.tagName === 'BUTTON' && sel) {
      if (['roll', 'comprehend', 'repair', 'upgrade'].includes(act.dataset.act)) close();
      items.doAction(act.dataset.act, owner, sel);
      if (act.dataset.act === 'drop') sel = null;
      return;
    }
    const use = ev.target.closest('[data-use]');
    if (use) return items.doAction('use', owner, use.dataset.use);
    const stock = ev.target.closest('[data-stock]');
    if (stock && canAdd()) {
      const key = stock.dataset.stock;
      return send('res:set', { playerId: owner, res: { [key]: sheet().res[key] + Number(stock.dataset.d) } });
    }
    const b = ev.target.closest('[data-cm]');
    if (!b || b.tagName === 'SELECT') return;
    const k = b.dataset.cm;
    if (k === 'add' && canAdd()) return addItem();
    if (k === 'rest' && owner === S().me) {
      const fields = body.querySelector('fieldset').elements;
      const res = await mesa({ op:'rest', grub:Number(fields.grub.value), water:Number(fields.water.value),
        sleep:fields.sleep.checked, bond:!!fields.bond?.checked });
      if (res?.ok) {
        toast(res.msg);
        render(true);
      }
      return;
    }
    if (k === 'close') return close();
    if (k === 'sound') {
      setSfxMuted(!sfxMuted());
      sfx('tab');
      return head();
    }
    if (k === 'turn') {
      dir = (dir + Number(b.dataset.d) + 4) % 4;
      return startSpin();
    }
    if (k === 'evolve') return evolve(b);
    if (k === 'cast') return cast(b);
    if (k === 'cost') {
      cost = Math.max(1, Math.min(Math.max(1, sheet().mp), cost + Number(b.dataset.d)));
      body.querySelector('[data-cost]').textContent = cost;
      return sfx('tab');
    }
    if (k === 'land') {
      const res = await mesa({ op: 'land' });
      if (res?.ok && innerWidth < 900) close();
      return;
    }
    if (k === 'recipe') {
      recipe = b.dataset.key;
      sfx('tab');
      return render(true);
    }
    if (k === 'build') {
      const s = sheet();
      const r = RECIPES.find((x) => x.key === recipe);
      const tool = body.querySelector('[data-cm="tool"]').value;
      const scrap = s.items.filter((i) => i.kind === 'scrap' && !i.slot && i.id !== tool).slice(0, r.cost).map((i) => i.id);
      if (!book()) {
        close();
        return showTab('items');
      }
      const res = await mesa({ op: 'check', kind: 'build', recipe, scrap, tool, detail: '' });
      if (res?.ok) {
        close();
        document.dispatchEvent(new CustomEvent('mesa:open', { detail: 'checks' }));
      }
      return;
    }
    if (k === 'fullsheet') {
      close();
      return sheetTab();
    }
  });
  root.addEventListener('change', (ev) => {
    const k = ev.target.dataset.cm;
    if (k === 'who') {
      owner = ev.target.value;
      sel = null;
      return render(true);
    }
    if (k === 'target') mutTarget = ev.target.value;
    const act = ev.target.dataset.act;
    if (act && sel && ev.target.value && ['give', 'equip'].includes(act)) {
      items.doAction(act, owner, sel, ev.target.value);
      sfx('equip');
    }
  });
  // the sheet's free texts save themselves
  let typing = null;
  root.addEventListener('input', (ev) => {
    const f = ev.target.dataset.sf;
    if (!f || !canEdit()) return;
    clearTimeout(typing);
    typing = setTimeout(() => {
      const s = structuredClone(sheet());
      for (const el of body.querySelectorAll('[data-sf]')) s[el.dataset.sf] = el.value;
      send('sheet:update', { playerId: owner, sheet: s, seq: S().table?.seq });
    }, 500);
  });

  // ---------- drag and drop between the grid and the body slots ----------
  let drag = null;
  root.addEventListener('dragstart', (ev) => {
    const c = ev.target.closest('.cm-cell[data-item]');
    if (!c || !canEdit()) return;
    drag = c.dataset.item;
    ev.dataTransfer.setData('text/plain', drag);
    ev.dataTransfer.effectAllowed = 'move';
    const it = sheet().items.find((i) => i.id === drag);
    for (const s of body.querySelectorAll('.cm-slot')) s.classList.toggle('can', slotFits(it, s.dataset.slot));
  });
  root.addEventListener('dragend', () => {
    drag = null;
    for (const s of body.querySelectorAll('.can,.over')) s.classList.remove('can', 'over');
  });
  root.addEventListener('dragover', (ev) => {
    if (!drag) return;
    const t = ev.target.closest('.cm-slot.can, [data-grid]');
    if (!t) return;
    ev.preventDefault();
    for (const s of body.querySelectorAll('.over')) if (s !== t) s.classList.remove('over');
    t.classList.add('over');
  });
  root.addEventListener('drop', async (ev) => {
    if (!drag) return;
    ev.preventDefault();
    const slotEl = ev.target.closest('.cm-slot.can');
    const it = sheet().items.find((i) => i.id === drag);
    let res;
    if (slotEl) res = await send('item:equip', { playerId: owner, itemId: drag, slot: slotEl.dataset.slot });
    else if (ev.target.closest('[data-grid]') && it?.slot) res = await send('item:equip', { playerId: owner, itemId: drag, slot: '' });
    if (res?.ok) sfx('equip');
  });

  // ---------- keys: C opens, numbers switch tabs, Esc closes ----------
  document.addEventListener('keydown', (ev) => {
    if (root.querySelector('dialog[open]')) return;
    if (ev.target.closest?.('input, textarea, select, [contenteditable]') || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const k = ev.key.toLowerCase();
    if (isOpen()) {
      if (k === 'escape') {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        return pop.classList.contains('hidden') ? close() : closePop();
      }
      const available = tabs();
      const n = Number(k);
      if (n >= 1 && n <= available.length) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        tab = available[n - 1][0];
        sel = null;
        sfx('tab');
        return render(true);
      }
      if (k === 'tab') {
        ev.preventDefault();
        const i = available.findIndex((x) => x[0] === tab);
        tab = available[(i + (ev.shiftKey ? available.length - 1 : 1)) % available.length][0];
        sfx('tab');
        return render(true);
      }
      if (k === 'c' || (k === 'i' && tab === 'inv')) {
        ev.stopImmediatePropagation();
        return close();
      }
      // the map must not walk or fire hotkeys behind the window
      ev.stopImmediatePropagation();
      return;
    }
    if (!S()) return;
    if (k === 'c') {
      ev.preventDefault();
      open('inv');
    }
  }, true);
  addEventListener('resize', () => isOpen() && render(true));
  document.addEventListener('cm:open', (ev) => {
    if (ev.detail?.target) mutTarget = ev.detail.target;
    open(ev.detail?.tab || 'inv', ev.detail?.who || null);
    if (ev.detail?.add && isOpen() && canAdd()) addItem();
  });

  return { open, close, render: () => render(false), isOpen };
}
