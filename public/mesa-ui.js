import { recap } from './combat-panel.js';
import { initTactics } from './tactical-ui.js';
import { attackRange, elevationNote } from './tactics.js';
import { isCovil } from './saurian-height.js';
import { relics, nextRelic } from './relics.js';
import { dieFace } from './die-face.js';
import { arena, events } from './camp.js';
import { vitals } from './vitals.js';
import { initCharacter } from './character.js';
import { RECIPES, RES, load, slotFits } from '/shared/items.js';
import { itemIconSvg as art } from './item-icons.js';
import { avatarHtml } from './portraits.js';
import { iconSvg } from './tokens.js';
import {
  canCreate,
  isMerchant,
  dev,
  resources,
  projects,
  missing,
  goods,
  talentList,
  questions,
  mutations,
  split,
  skillLabels,
  stunts,
  beasts,
  names,
  has,
  foodRate,
  specialist,
  completed,
} from './livro.js';

export function initMesa({ $, esc: e, send, toast, showTab, mapView, viewCenterCell }) {
  const tactical = initTactics({mapView, send, toast, e, details: () => show('fight')});
  let S,
    m,
    a,
    s,
    gm,
    me,
    pcs,
    first = true,
    screen = 'start',
    selected = '',
    target = '',
    where = 'home',
    current = '',
    recipe = 'scrapbino',
    stamp = '',
    open = false,
    was = null;
  const root = $('#mesa'),
    scroll = $('#mv-body'),
    bar = $('#mv-bar');
  const ico = (key, n = 42) => art({ key, kind: 'gear' }, n);
  const label = (i) => (i.understood === false ? 'Artefato misterioso' : i.pt || i.name);
  const player = (k) => S.sheets[k]?.name || S.players.find((x) => x.id === k)?.name || 'Mestre';
  const b = (title, op, z = {}, style = '') =>
    `<button type="button" class="${style}" data-cmd="${e(JSON.stringify({ op, ...z }))}">${title}</button>`;
  const go = (title, key, style = '') => b(title, 'go', { key }, style);
  const tab = (title, key) => b(title, 'tab', { key });
  const row = (...parts) => `<div class="mv-row">${parts.join('')}</div>`;
  const box = (title, content, hint = '') =>
    `<section class="mv-box"><h3>${title}</h3>${hint ? `<p>${hint}</p>` : ''}${content}</section>`;
  const note = (x) => `<p>${x}</p>`;
  const tile = (key, title, desc, btn) =>
    `<section class="mv-tile">${ico(key)}<div><b>${e(title)}</b>${note(e(desc))}</div>${btn}</section>`;
  const input = (key, title = '', value = '', type = 'text', more = '') =>
    `<label>${e(title)}<input name="${key}" type="${type}" value="${e(value)}" ${more}></label>`;
  const number = (k, title, n = 0, min = 0, max = 999) =>
    input(k, title, n, 'number', `min="${min}" max="${max}"`);
  const cb = (key, v, title, checked = false) =>
    `<label class="mv-check"><input name="${key}" value="${e(v)}" type="checkbox" ${checked ? 'checked' : ''}>${title}</label>`;
  const sel = (key, title, options, value = '', live = false) =>
    `<label>${e(title)}<select name="${key}" ${live ? 'data-live' : ''}>${Object.entries(options)
      .map(([v, n]) => `<option value="${e(v)}" ${v === value ? 'selected' : ''}>${e(n)}</option>`)
      .join('')}</select></label>`;
  const choices = (arr, getKey = (i) => i.id, getName = label) =>
    Object.fromEntries(arr.map((i) => [getKey(i), getName(i)]));
  const who = () => sel('who', 'Personagem', pcs, current, true);
  const group = (...x) => `<div class="mv-group">${x.join('')}</div>`;
  const coords = (id) => S.tokens.find((x) => x.id === id);
  const face = (k) => {
    const t = coords(k);
    if (t?.icon && !t.img) return iconSvg(t.icon, 40);
    return t?.owner && S.sheets[t.owner]
      ? avatarHtml(S.sheets[t.owner], 'mv-face')
      : iconSvg(t?.icon || 'ghoul', 40);
  };
  const title = (k) => e(coords(k)?.label || S.campaign.init.list.find((x) => x.id === k)?.name || '???');
  const wallet = (x) =>
    row(
      ...RES.map(
        (k) => `<span class="mv-count" title="${resources[k]}">${ico(k, 24)} <b>${x?.res?.[k] || 0}</b></span>`,
      ),
    );
  const stats = (x) =>
    row(
      ...Object.entries(names).map(
        ([k, n]) =>
          `<span class="mv-stat ${x.dmg[k] ? 'hurt' : ''}">${n.slice(0, 3)} <b>${x.attrs[k] - x.dmg[k]}/${x.attrs[k]}</b></span>`,
      ),
    );
  const nav = {
    start: 'Início',
    more: 'Mais',
    fight: 'Conflito',
    shop: 'Feira',
    trade: 'Trocas',
    bench: 'Bancada',
    store: 'Toca',
    ark: 'Arca',
    checks: 'Testes',
    cards: 'Mutante',
    rest: 'Descanso',
    session: 'Sessão',
    history: 'Diário',
  };
  function track() {
    const f = m.fight;
    return S.campaign.init.list
      .map(
        (x) =>
          `<div class="mv-token ${x.id === f?.active ? 'active' : ''}">${face(x.id)}<span>${e(x.name)} <b>${x.value}</b></span></div>`,
      )
      .join('');
  }
  function dice(d) {
    return (
      `<div class="mv-dice">${['base', 'skill', 'gear'].map((k) => d[k].map((n, i) => `<i class="${k} ${n === 6 ? 'six' : ''} ${d.negative && k === 'skill' ? 'red' : ''}" style="animation-delay:${i * 35}ms">${dieFace(n, k)}</i>`).join('')).join('')}</div>` +
      note(
        `${d.base.length} básicos · ${d.negative ? '−' : ''}${d.skill.length} perícia · ${d.gear.length} equipamento · mod. ${d.mod || 0}`,
      ) +
      `<strong class="mv-score">${d.successes} sucesso(s)</strong>` +
      (d.pushed ? note(`Forçada · ${d.trauma} trauma · ${d.gearDamage} desgaste`) : '')
    );
  }
  function spend(opts, max, rep = []) {
    if (max <= 0 || !opts.length) return '';
    return `<div class="mv-stunts" data-max="${max}"><h4>Escolha até ${max} · <span>0</span> usadas</h4>${opts.map((k) => (rep.includes(k) ? number('pick_' + k, stunts[k], 0, 0, max) : cb('list', k, stunts[k]))).join('')}</div>`;
  }
  function pending(j, k) {
    const n = Math.max(0, j.dice.successes - j.base);
    return box(
      e(j.label),
      dice(j.dice) +
        spend(j.options, n, j.repeat) +
        (j.kind === 'understand' && n
          ? note('Marque uma pessoa por façanha de ensinar.') +
            Object.keys(pcs)
              .filter((x) => x !== k)
              .map((x) => cb('teach', x, e(pcs[x])))
              .join('')
          : '') +
        (j.options.includes('custom') && n ? input('note', 'Efeito combinado com o Mestre') : '') +
        row(
          j.dice.pushed ? '' : b('Forçar', 'push', { who: k, id: j.id }),
          b('Concluir', 'finish', { who: k, id: j.id }, 'hot'),
        ),
      e(j.detail || '') + ' • ' + e(player(k)),
    );
  }
  function queue() {
    if (!gm) return '';
    return (
      Object.values(m.orders)
        .map((o) =>
          box(
            e(player(o.who)) + ' quer negociar',
            row(
              b('Recusar', 'answer', { who: o.who, id: o.id }),
              b('Aceitar', 'answer', { who: o.who, id: o.id, accept: true }, 'hot'),
            ),
            e(
              o.n +
                ' × ' +
                goods(a).find((g) => g.key === o.key)?.name +
                ' por ' +
                o.price +
                ' bala(s) • ' +
                o.note,
            ),
          ),
        )
        .join('') +
      Object.entries(m.approvals)
        .filter(([, o]) => !o.accepted)
        .map(([k, o]) =>
          box(
            e(o.name),
            row(b('Recusar', 'approve', { who: k }), b('Autorizar', 'approve', { who: k, accept: true }, 'hot')),
            e(player(k) + ' • ' + o.detail),
          ),
        )
        .join('')
    );
  }
  const guide = initCharacter({ send, esc: e, showTab, closeMesa: close });
  function creator() {
    return box(
      'Seu primeiro mutante',
      b('Criar personagem passo a passo', 'guide', {}, 'hot'),
      'Escolha o papel, distribua pontos e role seus recursos. Você pode pausar e voltar nesta aba.',
    );
  }
  function start() {
    const t = coords(selected),
      x = S.sheets[current];
    const personal = s
      ? group(
          `<div class="mv-hero">${avatarHtml(s, 'mv-portrait')}<div><small>${e(specialist[s.role]?.[0] || 'Sobrevivente')}</small><h2>${e(s.name)}</h2>${stats(s)}</div></div>`,
          gm ? wallet(s) : '<details><summary>Recursos</summary>' + wallet(s) + '</details>',
        )
      : '';
    const focus = t
      ? box(
          title(t.id),
          row(
            t.owner && t.owner !== me && !gm ? go('Trocar', 'trade', 'hot') : '',
            go('Conflito', 'fight'),
            b('Centralizar', 'center', { id: t.id }),
            tab('Ficha', 'sheet'),
          ),
          m.npc[t.id]?.status || 'Selecionado no mapa',
        )
      : '';
    const help = Object.entries(m.requests)
      .filter(([k, v]) => k !== me && !v.help.includes(me) && s)
      .map(([k, v]) =>
        box(
          e(player(k)) + ' • ' + skillLabels[v.skill],
          b('Ajudar +1', 'help', { who: k }, 'hot'),
          'Declare antes da rolagem. Em conflito custa a sua ação.',
        ),
      )
      .join('');
    const shortcuts = gm
      ? [
          ['fight', 'ghoul', 'Conflito', 'Iniciativa e PNJs'],
          ['session', 'radio', 'Sessão', 'Tempo, recursos e XP'],
          ['shop', 'bullets', 'Estoque', 'Ofertas do Mercante'],
          ['ark', 'toolbox', 'Assembleia', 'Projetos do Povo'],
        ]
      : [
          ['items', 'map', 'Mochila', 'Itens e armas'],
          ['trade', 'hubcap', 'Trocas', 'Entre jogadores'],
          s?.role === 'Gearhead'
            ? ['bench', 'toolbox', 'Bancada', 'Evoluções, gambiarras e reparos']
            : ['rest', 'grub', 'Descanso', 'Recuperar atributos'],
          ['cards', 'diary', 'Mutante', 'Poderes e talentos'],
        ];
    const fresh = canCreate(s, m);
    return (
      resident(t) +
      (fresh ? creator() : personal) +
      (gm && S.sector?.env !== 'arca' ? row(b('Abrir Arca do Povo', 'openArk')) : '') +
      (!gm && !m.fight && ['ark', 'home'].includes(S.campaign.phase)
        ? note('Para comprar, toque no personagem Mercante no mapa da Arca.')
        : '') +
      focus +
      help +
      (!gm && !S.tokens.some((x) => x.owner === me)
        ? row(b('Colocar meu token', 'place', {}, 'hot'), tab('Configurar ficha', 'sheet'))
        : '') +
      (!gm && s?.role === 'Dog Handler' && !S.hasDog
        ? row(b('Colocar meu cão', 'placeDog', {}, 'hot'))
        : '') +
      `<div class="mv-tiles">${shortcuts.map(([k, img, n, desc]) => (k === 'items' ? tab : go)((k === 'fight' ? iconSvg('ghoul', 42) : ico(img)) + `<b>${n}</b><small>${desc}</small>`, k)).join('')}</div>` +
      (gm && x
        ? box(
            'Grupo',
            Object.entries(S.sheets)
              .map(([k, v]) =>
                group(row('<b>' + e(v.name) + '</b>', b('Gerenciar', 'manage', { id: k })), stats(v), wallet(v)),
              )
              .join(''),
          )
        : '') +
      (gm ? row(
        tab('Itens', 'items'),
        tab('Dados', 'log'),
        tab('Zona', 'zone'),
        tab('Mesa', 'table'),
        tab('Mestre', 'rules'),
      ) : '')
    );
  }
  function fight() {
    const f = m.fight,
      i = S.campaign.init;
    const eligible = S.tokens.filter((t) => !t.hidden && (t.owner || m.npc[t.id]));
    if (!f)
      return gm
        ? box(
            'Preparar conflito',
            eligible.map((t) => cb('ids', t.id, face(t.id) + title(t.id), !t.resident)).join('') +
              number('scale', 'Quadrados até Perto', 2, 2, 20) +
              b('Rolar iniciativa', 'begin', {}, 'hot'),
            'D6 • desempate por Agilidade atual • p. 83',
          ) +
            box(
              'Adicionar PNJ',
              sel(
                'kind',
                'Modelo editável',
                choices(
                  Object.entries(beasts),
                  (x) => x[0],
                  (x) => x[1][0],
                ),
              ) +
                input('name', 'Nome') +
                row(
                  input('group', 'Grupo de iniciativa'),
                  input('str', 'Força (opcional)', '', 'number'),
                  input('agi', 'Agilidade', '', 'number'),
                ) +
                b('Colocar no mapa', 'npc', {}, 'hot'),
              'Estatísticas de referência • p. 141',
            )
        : box(
            'Sem conflito',
            note('O Mestre seleciona os combatentes. Equipe seus itens antes da iniciativa.') +
              tab('Abrir mochila', 'items'),
          );
    const q = f.pending,
      k = f.active,
      t = coords(k),
      own = (x) => gm || coords(x)?.owner === me,
      turn = f.turn[k];
    let h = (gm ? '' : mobile() ? vitals(S, me) : '<details><summary>Estado do personagem</summary>' + vitals(S, me) + '</details>') + `<div class="mv-track">${track()}</div>`;
    const pair = (x, y) => `<div class="mv-duel">${face(x)}<b>${title(x)} → ${title(y)}</b>${face(y)}</div>`;
    if (q) {
      const guard = q.step === 'guard',
        react = q.step === 'react',
        actor = react || guard ? q.to : q.from,
        d = guard ? q.defense : q.attack;
      let body = pair(q.from, q.to) + (q.altitude ? note(e(q.altitude)) : '');
      if (!own(actor)) body += note('Aguardando ' + title(actor) + '…');
      else if (react)
        body +=
          note('Declare antes dos dados. Defender compromete sua próxima ação, preservando a manobra.') +
          row(b('Passar', 'respond', { id: q.id }), b('Defender', 'respond', { id: q.id, defend: true }, 'hot'));
      else {
        const n = guard
          ? d.successes
          : Math.max(0, d.successes - 1 - (q.dChoices || []).filter((x) => x === 'cancel').length);
        body +=
          (guard ? note('Ataque • ' + q.attack.successes + ' sucesso(s)') : '') +
          dice(d) +
          spend(
            guard
              ? ['cancel', 'initiative', 'drop', 'trip', 'fatigue', 'counter']
              : [
                  'damage',
                  'initiative',
                  'trip',
                  'drop',
                  'fatigue',
                  ...(q.kind === 'fight' && !q.hold && !f.turn[q.to].holds && !f.turn[q.to].heldBy
                    ? ['hold']
                    : []),
                ],
            n,
            ['cancel', 'damage'],
          ) +
          row(
            d.pushed ? '' : b('Forçar', 'press', { id: q.id }),
            b(guard ? 'Resolver defesa' : 'Aplicar resultado', 'resolve', { id: q.id }, 'hot'),
          );
      }
      h += box(react ? 'Declaração de defesa' : guard ? 'Dados da defesa' : 'Dados da ação', body);
    } else if (own(k)) {
      const unit = S.sheets[t?.owner] || m.npc[k];
      const items = (unit?.items || []).filter((i) => !i.spent && i.understood);
      const targets = i.list.filter((x) => coords(x.id) && x.id !== k && (!turn.holds || x.id === turn.holds));
      const manage = items
        .map((it) => {
          const slots = Object.entries({
            main: 'Principal',
            off: 'Secundária',
            body: 'Corpo',
            head: 'Cabeça',
            tool: 'Ferramenta',
          }).filter(([key]) => slotFits(it, key) && key !== it.slot);
          return group(
            e(label(it)),
            slots.length
              ? row(
                  sel('slot', 'Posição', Object.fromEntries(slots)),
                  b(['shoot','fight'].includes(it.skill) && f.id ? 'Equipar · 1 ação' : 'Equipar', 'maneuver', { kind: 'equip', item: it.id }),
                )
              : '',
            it.doses || it.oneUse || it.heal ? row(b('Usar', 'maneuver', { kind: 'use', item: it.id })) : '',
          );
        })
        .join('');
      const options = choices(
        targets,
        (x) => x.id,
        (x) => {
          if (!t || !isCovil(S.sector)) return x.name;
          const aim = attackRange(S.sector, t, coords(x.id), f.scale);
          return [x.name, elevationNote(aim), aim.steep && 'Sem corpo a corpo'].filter(Boolean).join(' · ');
        },
      );
      h += box(
        'Vez de ' + title(k),
        row(
          `<b class="mv-budget">Ação ${turn.action ? 'disponível' : 'gasta'} · Manobras ${turn.moves}</b>`,
          turn.cover ? 'Proteção ' + turn.cover : '',
          turn.aim ? 'Mira +' + turn.aim : '',
        ) +
          (turn.holds ? b('Soltar', 'release') : '') +
          (turn.heldBy
            ? turn.action && (!gm || !t?.owner)
              ? b('Tentar escapar', gm ? 'escapeNPC' : 'check', { kind: 'escape' }, 'hot')
              : note('Agarrado • aguarde sua ação.')
            : turn.action
              ? group(
                  sel('to', 'Alvo', options, selected, true),
                  isCovil(S.sector) ? note('Atacar de cima dá +1 dado. De baixo, −1. Com três ou mais níveis de diferença, o ajuste dobra. Corpo a corpo exige no máximo um nível de desnível.') : '',
                  row(b('Lutar', 'attack', { kind: 'fight' }, 'hot'), b('Atirar', 'attack', { kind: 'shoot' })),
                )
              : '') +
          ((turn.moves || turn.action) && !turn.holds && !turn.heldBy && manage
            ? '<details><summary>Itens • uma manobra</summary>' + manage + '</details>'
            : '') +
          ((turn.moves || turn.action) && !turn.holds && !turn.heldBy
            ? group(
                row(
                  S.sector && !gm ? 'Abrigo adjacente' : sel('n', 'Cobertura', {
                    2: 'Arbustos · 2',
                    3: 'Mobília · 3',
                    4: 'Porta · 4',
                    5: 'Carro · 5',
                    6: 'Tijolos · 6',
                    7: 'Areia · 7',
                  }),
                  b('Abrigar', 'maneuver', { kind: 'cover' }),
                ),
                row(
                  ...[
                    ['aim', 'Mirar'],
                    ['ready', 'Preparar'],
                    ['stand', 'Levantar'],
                    ['move', 'Outra manobra'],
                    ...(has(S.sheets[t?.owner] || {}, 'Combatente veterano')
                      ? [['veteran', 'Iniciativa +2']]
                      : []),
                  ].map(([kind, n]) => b(n, 'maneuver', { kind })),
                ),
              )
            : '') +
          row(!gm ? go('Mutação', 'cards') : '', b('Encerrar turno →', 'next', {}, 'hot')),
        'Rodada ' + i.round + ' • arraste no mapa para mover',
      );
    } else h += box('Vez de ' + title(k), note('Rodada ' + i.round + ' • aguarde sua ação.'));
    if (f.last)
      h += box(
        'Última resolução',
        pair(f.last.from, f.last.to) + dice(f.last.attack) + f.last.lines.map((x) => note(e(x))).join(''),
      );
    h += box(
      'Condições',
      i.list
        .map((x) => {
          const unit = S.sheets[coords(x.id)?.owner] || m.npc[x.id];
          return group(
            '<b>' + e(x.name) + '</b>',
            unit?.attrs ? stats(unit) : e(unit?.status),
            unit?.prone ? 'Caído' : '',
            unit?.grabbed ? 'Agarrado' : '',
            ...(unit?.wounds || []).map((w) => note(e(w.name + ' ' + w.limit))),
          );
        })
        .join(''),
    );
    return h + (gm ? b('Finalizar conflito', 'end', {}, 'danger') : '');
  }
  function shop() {
    const list = goods(a).sort((a, b) => Number(!!b.line) - Number(!!a.line));
    if (!gm && !m.merchant) return '';
    if (!['ark', 'home'].includes(S.campaign.phase) && !gm)
      return box(
        'Feira fechada',
        go('Trocar com o grupo', 'trade'),
        'As compras voltam a ficar disponíveis na Arca.',
      );
    return (
      (gm
        ? row(b('Colocar Mercante no mapa', 'addMerchant', {}, 'hot'), b('Abrir a vitrine', 'vitrine', { shop: 'feira' }))
        : group(iconSvg('merchant', 44), '<b>Mercante</b>', 'Escolha o que levar. O pagamento é em balas.') +
          row(b('Abrir a vitrine da ' + (m.shop && m.shop !== 'feira' ? 'loja' : 'Feira'), 'vitrine', { shop: m.shop || 'feira' }, 'hot'))) +
      (s ? wallet(s) : '') +
      (s?.services?.length ? box('Serviços contratados', s.services.map((v) => note(e(v))).join('')) : '') +
      note(
        'Escambo • pp. 24, 105, 259–261. O Mestre confirma propostas. Ofertas com estoque permitem compra direta.',
      ) +
      (s?.role === 'Fixer'
        ? box(
            'Acordos paralelos',
            m.used[me]?.deal
              ? 'Já realizado nesta sessão.'
              : input('detail', 'O que negociou e com quem?') +
                  b('Fazer Um Trato', 'check', { kind: 'deal' }, 'hot'),
            'Empatia + perícia • p. 63',
          )
        : '') +
      (m.orders[me] ? note('Uma proposta aguarda o Mestre.') : '') +
      list
        .map((g) => {
          const st = m.stock[g.key],
            cost = st?.price || g.cost;
          const info = st
            ? st.vendor + ' • ' + st.left + ' lotes'
            : (g.max > g.cost ? 'Referência ' + g.cost + '–' + g.max : 'Referência ' + g.cost) + ' bala(s)';
          const missing = g.requires && !completed(a, g.requires);
          const details = gm
            ? group(
                input('vendor', 'Comerciante', st?.vendor || 'Arca'),
                row(number('price', 'Balas por lote', cost, 1), number('left', 'Lotes', st?.left ?? 3)),
                b('Publicar oferta', 'price', { key: g.key }, 'hot'),
              )
            : group(
                number('lots', 'Quantidade de lotes', 1, 1, Math.min(25, st?.left ?? 25)),
                input('note', 'Condição ou favor (opcional)'),
                b(
                  st && !g.note.startsWith('serviço') ? 'Confirmar · ' + cost + ' B' : 'Propor ao Mestre',
                  'order',
                  { key: g.key, cost, bulk: true },
                  'hot',
                ),
              );
          return group(
            tile(
              g.key,
              g.n + ' × ' + g.name,
              info +
                ' • ' +
                (g.line ? g.note + ' · I → II → III na Bancada' : g.note || (g.skill && '+' + g.bonus + ' ' + (skillLabels[g.skill] || 'Gambiarra')) || 'lote'),
              missing
                ? '<small>' + e(g.requires) + '</small>'
                : gm
                  ? '<b>' + cost + ' B</b>'
                  : st?.left === 0
                    ? '<small>Esgotado</small>'
                    : b(
                        st && !g.note.startsWith('serviço')
                          ? 'Comprar · ' + cost + ' B'
                          : 'Propor · ' + cost + ' B',
                        'order',
                        { key: g.key, lots: 1, cost },
                        'hot',
                      ),
            ),
            !missing
              ? `<details><summary>${gm ? 'Editar oferta' : 'Negociar condições'}</summary>${details}</details>`
              : '',
          );
        })
        .join('')
    );
  }
  function trade() {
    if (!s)
      return box(
        'Propostas',
        note('Os jogadores negociam entre si. Confira as trocas concluídas no diário.') + go('Diário', 'history'),
      );
    const incoming = m.offers[me],
      outgoing = Object.values(m.offers).filter((o) => o.fromId === me);
    const others = Object.fromEntries(Object.entries(pcs).filter(([k]) => k !== me));
    if (!others[target]) target = Object.keys(others)[0];
    if (!target) return note('Convide outro jogador pelo código da mesa.');
    const fmt = (x) =>
      e(
        [x.title, ...RES.filter((k) => x.res[k]).map((k) => x.res[k] + ' ' + resources[k])]
          .filter(Boolean)
          .join(', ') || 'Favor',
      );
    const part = (key, x) =>
      group(
        sel(key + 'Item', 'Item', { '': 'Nenhum', ...choices(x.items) }),
        row(...RES.map((k) => number(key + k, resources[k], 0, 0, x.res[k]))),
      );
    return (
      (incoming ? [incoming] : [])
        .concat(outgoing)
        .map((o) =>
          box(
            e(player(o.fromId)) + ' → ' + e(player(o.toId)),
            note(fmt(o.from) + ' ⇄ ' + fmt(o.to)) +
              note(e(o.note)) +
              row(
                b('Cancelar', 'trade', { to: o.toId, id: o.id }),
                o === incoming ? b('Aceitar troca', 'trade', { to: me, id: o.id, accept: true }, 'hot') : '',
              ),
          ),
        )
        .join('') +
      box(
        'Escambo',
        sel('to', 'Negociar com', others, target, true) +
          '<h4>Você oferece</h4>' +
          wallet(s) +
          part('from', s) +
          '<h4>Você pede</h4>' +
          wallet(S.sheets[target]) +
          part('want', S.sheets[target]) +
          input('note', 'Favor ou observação') +
          b(
            incoming?.fromId === target ? 'Contraproposta' : 'Enviar proposta',
            'offer',
            { counter: incoming?.fromId === target ? incoming.id : '' },
            'hot',
          ),
        'A transferência só ocorre quando o destinatário aceita.',
      )
    );
  }

  const toolList = (key) =>
    sel('tool', 'Equipamento', {
      '': 'Sem equipamento',
      ...choices(s.items.filter((x) => x.understood && !x.spent && x.bonus && (x.skill === key || !key))),
    });
  function workshop(parts) {
    const owned = s.items.filter(i => i.src === 'gear' && relics.some(r => r.key === i.key));
    if (!owned.length) return '';
    const available = parts.filter(i => !i.spent && !i.slot);
    const home = ['ark', 'home'].includes(S.campaign.phase);
    return box('Relíquias da Zona · campanha', owned.map(i => {
      const next = nextRelic(i);
      if (!next) return tile(i.key, i.pt, 'Nível máximo · III', '');
      const [need, cost] = next.price;
      const price = need + ' sucatas + ' + cost + ' bala(s)';
      return group(tile(next.key, i.pt + ' → ' + next.pt, next.note, ''), note(price),
        !home ? note('Volte à Arca para evoluir.') :
        available.length < need || s.res.bullets < cost ? note('Faltam recursos.') :
        available.map(x => cb('scrap', x.id, e(label(x)))).join('') +
        b('Evoluir · ' + price, 'reforge', {item:i.id}, 'hot'));
    }).join(''), 'Selecione as sucatas que serão consumidas. O desgaste permanece.');
  }
  function bench() {
    if (!s)
      return note(
        'O Engenhoqueiro apresenta invenções. Você pode autorizar pedidos acima e resolver testes pendentes.',
      );
    const gear = s.role === 'Gearhead';
    const appr = m.approvals[me],
      parts = s.items.filter((i) => i.kind === 'scrap');
    const options = choices(
      RECIPES,
      (x) => x.key,
      (x) => x.pt,
    );
    if (appr?.accepted) options.custom = appr.name;
    const rec = RECIPES.find((x) => x.key === recipe);
    const explain = `<details><summary>Como os dados são calculados?</summary>${note('Astúcia ' + (s.attrs.wit - s.dmg.wit) + ' + Gambiarra ' + s.roleSkill.value + ' + ferramenta. Inventor ' + (has(s, 'Inventor') ? '+2' : '+0') + ' ao criar. Remendador ' + (has(s, 'Remendador') ? '+2' : '+0') + ' ao reparar. Páginas 60–62 e 69.')}</details>`;
    const craft = gear
      ? box(
          'Fazer Gambiarra',
          sel('recipe', 'Dispositivo', options, recipe, true) +
            tile(
              recipe,
              options[recipe] || 'Invenção',
              rec?.item.notePt || rec?.item.note || 'Um uso • escolha façanhas para melhorar',
              '',
            ) +
            toolList('jury') +
            explain +
            '<h4>Escolha as peças</h4>' +
            (parts.map((i) => cb('scrap', i.id, art(i, 28) + e(label(i)))).join('') ||
              note('Encontre sucata ou peça a um amigo.')) +
            input('detail', 'Como vai funcionar?') +
            b('Rolar fabricação', 'check', { kind: 'build' }, 'hot'),
          'Sucessos extras viram escolhas. O Mestre pode exigir componentes especiais.',
        ) +
        box(
          'Inventar algo',
          input('name', 'Nome') + input('note', 'Peças, prazo e efeito') + b('Enviar ao Mestre', 'design'),
          appr ? (appr.accepted ? 'Autorizado • selecione a invenção acima.' : 'Aguardando decisão.') : 'p. 61',
        )
      : '';
    return (
      workshop(parts) +
      craft +
      box(
        'Equipamentos',
        s.items
          .map((i) =>
            group(
              tile(
                i.understood ? i.key : 'mystery',
                label(i),
                i.understood
                  ? [
                      [
                        i.oneUse ? 'Uso único' : i.spent ? 'Esgotado' : '',
                        i.protMax ? 'Proteção ' + i.prot + '/' + i.protMax : '',
                        i.bonusMax ? 'Bônus ' + i.bonus + '/' + i.bonusMax : '',
                      ]
                        .filter(Boolean)
                        .join(' · '),
                    ].join('')
                  : i.teaserPt || '???',
                '',
              ),
              gear && !i.spent && (i.bonus < i.bonusMax || i.prot < i.protMax || i.kind === 'vehicle')
                ? toolList('jury')
                : '',
              row(
                !i.understood
                  ? i.failed?.length
                    ? 'Aguarde instrução ou DEV.'
                    : b('Compreender', 'check', { kind: 'understand', item: i.id }, 'hot')
                  : '',
                i.src === 'artifact' ? b('Dar pista', 'share', { item: i.id }) : '',
                gear && !i.spent && (i.bonus < i.bonusMax || i.prot < i.protMax)
                  ? b('Reparar', 'check', { kind: 'fix', item: i.id })
                  : '',
                gear && i.kind === 'vehicle' ? b('Remodelar', 'check', { kind: 'tune', item: i.id }) : '',
              ),
              i.understood
                ? `<details><summary>Nome e história</summary>${input('name', 'Nome', label(i))}${b('Batizar', 'name', { item: i.id })}${(i.log || []).map((l) => note(e(l))).join('')}</details>`
                : '',
            ),
          )
          .join('') || 'Mochila vazia',
      )
    );
  }
  function store() {
    if (!s) return tab('Ver inventários', 'items');
    const bin = m.lockers[where === 'home' ? me : where] || { items: [], res: {} };
    const pack = (x, back) =>
      box(
        back ? 'Guardado' : 'Na mochila',
        wallet(x) +
          group(
            row(sel('key', 'Recurso', resources), number('n', 'Quantidade', 1, 1)),
            b(back ? 'Retirar' : 'Guardar', 'store', { where, back }, 'hot'),
          ) +
          x.items
            .map((i) =>
              tile(
                i.understood ? i.key : 'mystery',
                label(i),
                i.weight + ' de carga',
                b(back ? 'Retirar' : 'Guardar', 'store', { where, back, item: i.id }),
              ),
            )
            .join(''),
      );
    const l = load(s);
    return (
      sel(
        'where',
        'Depósito',
        { home: 'Toca pessoal', shared: 'Toca do grupo', transport: 'Transporte' },
        where,
        true,
      ) +
      note(
        'Carga ' +
          l.used +
          '/' +
          l.max +
          ' • ' +
          (l.used > l.max ? 'Sobrecarga • teste Suportar em trajetos longos.' : 'p. 25'),
      ) +
      pack(s, false) +
      pack(bin, true)
    );
  }
  function settlement() {
    const sec = S.sector;
    if (sec?.env !== 'arca' || sec.floors[sec.floor].level !== 0)
      return gm
        ? box(
            'Arca do Povo',
            b('Abrir Arca do Povo', 'openArk', {}, 'hot'),
            'Abre a Arca existente ou cria a primeira com moradores e trilhas. Para criar outra, use a aba Zona.',
          )
        : '';
    const event = m.arena?.sector === sec.id ? m.arena : null;
    const arenaBox = sec.camp && (gm || !S.map.dynamicLight || S.map.revealed[arena.x+','+arena.y] || event)
      ? box(
          arena.name,
          row(
            b('Ver arena', 'locate', { x: arena.x, y: arena.y, arena: true }),
            event ? '<b>' + e(event.type) + '</b>' : '',
          ) +
            (event ? note(e(event.message)) : '') +
            (gm
              ? event
                ? b('Encerrar evento', 'arenaEnd')
                : group(
                    sel('type', 'Evento', Object.fromEntries(events.map((v) => [v, v]))),
                    input('message', 'Recado para o Povo', '', 'text', 'maxlength="160"'),
                    b('Anunciar à mesa', 'arenaStart', {}, 'hot'),
                  )
              : ''),
        )
      : '';
    return (
      arenaBox +
      box(
        'Mapa do assentamento',
        '<details><summary>Localizar moradores</summary>' +
          S.tokens
            .filter((t) => t.resident && !t.hidden)
            .map((t) => b(e(t.label), 'locate', { x: t.x, y: t.y }))
            .join('') +
          '</details>' +
          '<details><summary>Localizar uma área e seus projetos</summary>' +
          sec.labels
            .filter((l) => l.projects)
            .map((l) =>
              group(
                row('<b>' + e(l.text) + '</b>', b('Ver no mapa', 'locate', { x: l.cx, y: l.cy })),
                note(l.projects.map((n) => e(n) + (completed(a, n) ? ' ✓' : '')).join(' · ')),
              ),
            )
            .join('') +
          '</details>',
        'Os locais reservam espaço para os projetos. Só os concluídos dão benefícios.',
      )
    );
  }
  function expeditions() {
    const active = (m.expeditions || [])
      .map((t) =>
        group(
          '<b>' + e(t.ruin) + ' · ' + dev[t.stat] + '</b>',
          note(
            e(t.origin) +
              ' → ' +
              t.distance +
              ' setores · ' +
              (t.players ? 'Com jogadores' : 'Só PNJs · próxima rolagem na sessão ' + t.next),
          ),
          !gm || m.ended
            ? ''
            : t.players
              ? row(
                  b('Voltaram com espólios', 'returnParty', { id: t.id, outcome: 'success' }),
                  b('Sem espólios', 'returnParty', { id: t.id, outcome: 'empty' }),
                )
              : m.session < t.next
                ? ''
                : sel(
                    'alternate',
                    'Se sair 5, aumentar',
                    Object.fromEntries(Object.entries(dev).filter(([k]) => k !== t.stat)),
                  ) + b('Rolar retorno', 'returnParty', { id: t.id }),
        ),
      )
      .join('');
    return box(
      'Expedição à Zona',
      active +
        (gm && !m.ended && m.lastLaunch !== m.session
          ? '<details><summary>Organizar expedição</summary>' +
            group(
              sel('stat', 'Objetivo', dev),
              input('origin', 'Setor explorado de partida'),
              input('ruin', 'Ruína procurada'),
              cb('participate', 1, 'Com jogadores'),
              cb('approved', 1, 'Maioria favorável'),
              b('Rolar distância e partir', 'expedition'),
            ) +
            '</details>'
          : ''),
      'Após rolar 2D6, escolham o setor alvo nessa distância em linha reta. Com jogadores, explorem a Zona e confirmem os espólios ao voltar.',
    );
  }
  function defenses() {
    const battle = m.siege;
    const pool = (side, title) => {
      const values = battle[side];
      return group(
        '<b>' + title + '</b>',
        '<div class="mv-dice">' +
          values.map((n) => '<i class="base ' + (n === 6 ? 'six' : '') + '">' + n + '</i>').join('') +
          '</div>',
        note(
          values.filter((n) => n === 6).length +
            ' sucessos · ' +
            values.filter((n) => n === 1).length +
            ' perdas de nível',
        ),
        gm && values.some((n) => n !== 1 && n !== 6) ? b('Forçar • ' + title, 'siegePush', { side }) : '',
      );
    };
    const last = m.lastSiege;
    const level = Math.max(0, Math.ceil(a.war / 10) - (m.fatigue || 0));
    return box(
      'Defesa da Arca',
      (battle
        ? pool('ark', 'Arca') +
          pool('enemy', 'Invasores') +
          (gm ? b('Resolver batalha', 'siegeEnd', {}, 'danger') : '')
        : (last
            ? note(
                'Última batalha · saldo ' +
                  last.net +
                  ' · baixas ' +
                  (last.losses.join(' + ') || 0) +
                  ' = ' +
                  last.dead,
              )
            : '') +
          (gm && !m.ruins
            ? group(
                number('enemy', 'Nível dos invasores', 2, 1, 30),
                cb('alert', 1, 'Arca em alerta (+1)'),
                b('Iniciar batalha', 'siege'),
              )
            : '')) +
        (m.ruins
          ? note('Projetos a perder · ' + m.ruins) +
            (gm
              ? a.projects.map((x) => b('Remover ' + e(x.name), 'ruinProject', { id: x.id }, 'danger')).join('')
              : '')
          : ''),
      'Guerra ' +
        a.war +
        ' · nível ' +
        level +
        ' · desgaste ' +
        (m.fatigue || 0) +
        '. Recupera 1 nível por dia. O mestre rola pelos dois lados, conforme as decisões do grupo. Páginas 118–119.',
    );
  }
  function resident(t) {
    if (!t?.resident || gm || m.fight) return '';
    const actions = {
      medic: [
        'Enfermaria',
        'O médico pode tentar reerguer você ou tratar ferimentos graves.',
        go('Descansar', 'rest'),
      ],
      mechanic: [
        'Oficina',
        'Traga sucata para a bancada. O Engenhoqueiro pode criar, reparar ou melhorar itens.',
        go(s?.role === 'Gearhead' ? 'Abrir bancada' : 'Equipamentos', 'bench', 'hot'),
      ],
      chief: [
        'Assembleia',
        'Decida os próximos projetos e acompanhe a defesa.',
        go('Reunir o Povo', 'ark', 'hot'),
      ],
      archivist: [
        'Cofre da Aurora',
        'Na mochila, selecione um artefato e escolha doá-lo à Arca. A doação é permanente.',
        tab('Ver artefatos', 'items'),
      ],
      scribe: ['Arquivo', 'Consulte o registro das decisões da mesa.', go('Ler diário', 'history', 'hot')],
      elder: [
        'Casa do Ancião',
        'Veja a população e os quatro níveis de desenvolvimento.',
        go('Estado da Arca', 'ark'),
      ],
      arkmutant: ['Tocas', 'Guarde seus pertences ou acesse o depósito coletivo.', go('Abrir toca', 'store')],
      enforcer: ['Vigia', 'As defesas dependem do nível de Guerra.', go('Defesa da Arca', 'ark')],
      stalker: ['Cais', 'Prepare a exploração e os testes do grupo.', go('Testes', 'checks')],
      nomad: ['Hortas', 'Confira o suprimento de comida e os projetos de cultivo.', go('Projetos', 'ark')],
    };
    const action = actions[t.icon];
    if (!action) return '';
    let options = action[2];
    if (t.icon === 'medic') {
      if (Object.keys(names).some((k) => s.dmg[k] >= s.attrs[k]) && !s.doctorTried)
        options += b('Pedir para me reerguer', 'clinic', { id: t.id }, 'hot');
      for (const w of s.wounds || [])
        if (!w.doctor && w.limit !== 'imediato' && (w.days || w.limit))
          options += b('Tratar ' + e(w.name), 'clinic', { id: t.id, wound: w.id }, 'hot');
    }
    return box(action[0], row(iconSvg(t.icon, 58), '<b>' + title(t.id) + '</b>') + note(action[1]) + row(options));
  }
  function ark() {
    const tiles = Object.entries(dev).map(([k, n]) => `<span class="mv-stat">${n} <b>${a[k]}</b></span>`);
    const active = a.projects
      .map((x) => {
        const d = projects.find((y) => y.name === x.name);
        return box(
          e(x.name),
          `<progress max="${x.needed}" value="${x.progress}"></progress>${
            x.done
              ? 'Concluído'
              : s && d && !m.used[me]?.work
                ? group(
                    sel(
                      'skill',
                      'Trabalhar com',
                      choices(
                        d.skills,
                        (k) => k,
                        (k) => skillLabels[k],
                      ),
                    ),
                    toolList(null),
                    b('Trabalhar', 'check', { kind: 'work', target: x.id }, 'hot'),
                  )
                : ''
          }`,
          x.progress + ' / ' + x.needed + ' pontos de trabalho',
        );
      })
      .join('');
    const list = projects
      .filter((d) => !a.projects.some((x) => x.name === d.name))
      .map((d) => {
        const req = missing(a, d);
        const gain = Object.entries(d.gains)
          .map(([k, v]) => dev[k] + ' ' + v + 'D6')
          .join(' · ');
        return {
          lock: req.length > 0,
          html: tile(
            'toolbox',
            d.name,
            d.k * Math.max(1, Object.keys(pcs).length) +
              ' PT · ' +
              [gain, ...req, d.check].filter(Boolean).join(' • '),
            req.length ? '' : d.check && !gm ? 'Mestre' : b('Iniciar', 'project', { name: d.name }),
          ),
        };
      });
    return (
      row(...tiles) +
      settlement() +
      expeditions() +
      defenses() +
      note('1 bala ≈ ' + foodRate(a) + ' grude • ' + m.population + ' habitantes') +
      active +
      box(
        'Assembleia',
        list
          .filter((x) => !x.lock)
          .map((x) => x.html)
          .join('') +
          `<details><summary>Ver pré-requisitos</summary>${list
            .filter((x) => x.lock)
            .map((x) => x.html)
            .join('')}</details>`,
        'Cada personagem trabalha uma vez por sessão. Páginas 106–116.',
      )
    );
  }
  function checks() {
    if (!s)
      return box(
        'Exploração',
        row(b('Revelar pista', 'clue'), tab('Rolar ameaça', 'zone')),
        'Role a ameaça antes de gerar o setor. O próximo mapa usa o total de artefatos, salvo escolha manual.',
      );
    const opts = { ...skillLabels, ...(specialist[s.role] ? { role: specialist[s.role][0] } : {}) };
    const help = m.requests[me];
    return (
      (s.role === 'Stalker'
        ? box(
            'Encontrar o Caminho',
            (has(s, 'Catador') ? cb('cat', '1', 'Usar Catador') : '') +
              b(m.path?.visited ? 'Continuar procurando' : 'Explorar setor', 'check', { kind: 'path' }, 'hot'),
            'Agilidade + perícia • pp. 59–60',
          )
        : '') +
      (m.path
        ? note(
            e(
              (m.path.minutes || 0) +
                ' min · Podridão ' +
                (m.path.rot ?? '?') +
                ' · ' +
                (m.path.hint ? 'Pista ' + m.path.hint.join(', ') : 'Sem pista'),
            ),
          )
        : '') +
      box(
        'Teste de perícia',
        sel('skill', 'Perícia', opts, help?.skill) +
          toolList(null) +
          input('detail', 'Intenção') +
          row(b('Pedir ajuda', 'ask'), b('Rolar teste', 'check', { kind: 'test' }, 'hot')),
        help
          ? 'Ajuda • ' + help.help.map(player).join(', ')
          : 'Cada ajudante acrescenta um dado. Perícias de especialista são individuais.',
      ) +
      Object.entries(S.sheets)
        .filter(([k]) => k !== me)
        .map(([k, v]) =>
          box(
            'Curar • ' + e(v.name),
            sel('wound', 'Tratamento', {
              '': 'Reerguer',
              ...choices(
                v.wounds || [],
                (x) => x.id,
                (x) => x.name,
              ),
            }) + b('Curar', 'check', { kind: 'heal', target: k }),
          ),
        )
        .join('')
    );
  }
  function cards() {
    if (!s) return session();
    const powers = split(s.mutations)
      .map((n) => {
        const card = mutations.find((c) => c[0] === n);
        if (!card) return note(e(n) + ' • consulte o Mestre');
        return box(
          e(n),
          sel('index', 'Efeito', card[2].split('|')) +
            sel(
              'to',
              'Alvo',
              {
                ...pcs,
                ...choices(
                  Object.entries(m.npc),
                  (x) => x[0],
                  (x) => x[1].name,
                ),
              },
              me,
            ) +
            row(number('cost', 'PM', 1, 1, 10), sel('attr', 'Risco permanente', names)) +
            b('Ativar', 'cast', { key: n }, 'hot'),
          'p. ' + card[1] + ' • R reativo · A aprimoramento. Efeitos narrativos com o Mestre.',
        );
      })
      .join('');
    const talents = [...(talentList[s.role] || []), ...talentList.all].filter((t) => !has(s, t));
    return (
      stats(s) +
      note(s.mp + '/10 PM · ' + s.xp + ' XP • ' + s.rot + ' Podridão + ' + s.rotPerm + ' permanente') +
      powers +
      box(
        'Talentos',
        split(s.talents)
          .map((x) => `<span class="mv-stat">${e(x)}</span>`)
          .join(' ') || 'Registre seu talento inicial na ficha.',
      ) +
      box(
        'Evolução',
        sel('key', 'Perícia ou talento', {
          ...skillLabels,
          role: 'Especialista',
          ...choices(
            talents,
            (x) => x,
            (x) => x,
          ),
        }) + b('Investir 5 XP', 'evolve', {}, 'hot'),
        'p. 27 • ' + s.xp + ' XP disponíveis',
      ) +
      tab('Editar ficha', 'sheet')
    );
  }
  function rest() {
    if (!s) return session();
    return (
      wallet(s) +
      stats(s) +
      note(
        Object.entries(s.cond)
          .filter((x) => x[1])
          .map(([k]) => ({ starving: 'Fome', dehydrated: 'Sede', sleepless: 'Insônia', hypothermic: 'Frio' })[k])
          .join(' · ') || 'Sem condições',
      ) +
      box(
        'Acampamento • 4 horas',
        row(
          number('grub', 'Recuperar Força', 0, 0, s.dmg.str),
          number('water', 'Recuperar Agilidade', 0, 0, s.dmg.agi),
        ) +
          cb('sleep', '1', 'Dormir') +
          cb('bond', '1', 'Momento de conexão') +
          b('Confirmar descanso', 'rest', {}, 'hot'),
        'O Mestre avança o relógio coletivo. Cada ponto custa uma ração, além das necessidades diárias.',
      ) +
      box(
        'Podridão',
        row(
          b('Banho', 'decon', { bath: true }),
          b('Descontaminar', 'decon'),
          s.tainted ? b('Comer contaminado (' + s.tainted + ')', 'eat') : '',
        ),
        'Temporária ' + s.rot + ' · permanente ' + s.rotPerm,
      ) +
      box(
        'Ferimentos',
        e(s.danger || '') +
          (s.wounds || [])
            .map((w) =>
              note(
                e(w.code + ' • ' + w.name + ' · ' + w.days + ' dias ' + (w.limit ? ' • letal em ' + w.limit : '')),
              ),
            )
            .join('') || 'Nenhum',
      )
    );
  }
  function settings() {
    return box(
      'Regras da campanha',
      cb('book', '1', 'Livro • controles assistidos', m.book) +
        cb('customScrap', '1', 'Sucata alternativa D66', m.customScrap) +
        cb('autoLoot', '1', 'Achados de artefatos livres', m.autoLoot) +
        cb('legacyUpgrade', '1', 'Melhorias caseiras +1', m.legacyUpgrade) +
        cb('tiger', '1', 'El Tigre', m.tiger) +
        b('Salvar regras', 'settings', {}, 'hot'),
      'Extensões opcionais do grupo',
    );
  }
  function session() {
    if (!gm)
      return box(
        'Sessão ' + m.session,
        questions.map((x) => cb('xp', '1', e(x))).join('') + go('Evolução', 'cards'),
        'Converse sobre suas respostas com o Mestre.',
      );
    return (
      box(
        'Sessão ' + m.session,
        row(
          m.started ? b('Encerrar sessão', 'endSession', {}, 'danger') : b('Iniciar sessão', 'start', {}, 'hot'),
          m.canUndo ? b('Desfazer ação', 'undo') : '',
        ),
        'Abertura concede PM. Encerramento rola baixas do Povo.',
      ) +
      box(
        'Tempo e população',
        group(row(number('hours', 'Horas', 4, 1, 24), b('Avançar', 'clock'))),
        'À meia-noite o grupo consome provisões. Focos de Podridão são controlados manualmente.',
      ) +
      group(row(number('n', 'Habitantes', m.population), b('Atualizar', 'population'))) +
      group(row(number('n', 'PM dos PNJs', m.npcMP || 0), b('Ajustar', 'npcMP'))) +
      (current
        ? box(
            'Personagem',
            who() +
              wallet(S.sheets[current]) +
              group(row(...RES.map((k) => number(k, resources[k], 0, -999))), b('Ajustar recursos', 'grant')) +
              group(row(input('roll', 'D666 ou vazio', '', 'number'), b('Entregar sucata', 'scrap', {}, 'hot'))) +
              row(b('Sortear mutação', 'learn'), tab('Dar artefato', 'items')) +
              group(row(number('n', 'Próximo teste', 0, -6, 6), b('Aplicar modificador', 'modify'))) +
              `<details><summary>Experiência • p. 27</summary>${questions.map((x) => cb('xp', '1', e(x))).join('')}${b('Conceder XP', 'xp')}</details>`,
          )
        : '') +
      box('Anotações públicas', input('note', 'Acontecimento') + b('Registrar', 'journal')) +
      settings()
    );
  }
  function history() {
    return (
      (gm ? row(m.canUndo ? b('Desfazer última ação', 'undo') : '', tab('Registro completo', 'log')) : '') +
        m.history
          .map((x) =>
            group(
              '<small>Sessão ' + x.session + ' · ' + new Date(x.ts).toLocaleTimeString('pt-BR') + '</small>',
              note(e(x.line)),
            ),
          )
          .join('') || 'Aguardando a primeira ação.'
    );
  }

  const primary = ['start','checks','fight','more'];
  function more() {
    return '<div class="mv-index">' + Object.entries(nav)
      .filter(([k]) => !primary.includes(k) && k !== 'shop')
      .map(([k,v])=>go(v,k)).join('') + '</div>' +
      row(tab('Itens','items'),tab('Dados','log'),tab('Zona','zone'),tab('Mesa','table'));
  }
  const screens = { more, start, fight, shop, trade, checks, bench, store, ark, cards, rest, session, history };
  const mobile = () => matchMedia('(max-width:820px)').matches;
  function leaveShop() {
    if (!gm && screen === 'shop') {
      screen = 'start';
      if (m.merchant) send('merchant:close', {});
    }
  }
  function close() {
    leaveShop();
    open = false;
    root.hidden = true;
    $('#game').classList.remove('mv-open');
    mapView.resize();
  }
  function show(key = screen) {
    if (!S) return;
    if (key === 'shop' && !gm && !m.merchant) return;
    if (key !== 'shop') leaveShop();
    screen = key;
    open = true;
    root.hidden = false;
    $('#game').classList.add('mv-open');
    $('#panel').classList.remove('open');
    paint(true);
    mapView.resize();
  }
  function paint(reset = false) {
    if (!open) return;
    const old = scroll.scrollTop,
      focus = document.activeElement;
    const fields = reset
      ? []
      : [...scroll.querySelectorAll('input,select,details')].map((x) => [
          x.name,
          x.value,
          x.checked,
          x.open,
          focus === x,
        ]);
    const latest = m.history[0];
    nav.bench = s?.role === 'Gearhead' ? 'Bancada' : 'Equipamentos';
    $('#mv-label').textContent = m.book
      ? gm && screen === 'shop'
        ? 'Estoque do Mercante'
        : nav[screen]
      : 'Regras da mesa';
    $('#mv-sub').textContent =
      'SESSÃO ' + m.session + '   /   DIA ' + m.day + '   /   ' + String(m.hour).padStart(2, '0') + 'H';
    $('#mv-nav').innerHTML = m.book
      ? (gm ? Object.entries(nav).filter(([k])=>k!=='more') : primary.map(k=>[k,nav[k]]))
          .filter(([k]) => !gm || !['trade', 'bench', 'store', 'cards', 'rest'].includes(k))
          .map(([k, v]) => go(k === 'shop' ? 'Estoque' : v, k, k === screen || (k==='more' && !primary.includes(screen)) ? 'chosen' : ''))
          .join('')
      : '';
    const jobs = Object.entries(m.jobs)
      .map(([k, j]) => pending(j, k))
      .join('');
    scroll.innerHTML = !m.book
      ? gm
        ? settings()
        : note('Peça ao Mestre para ativar o modo Livro.')
      : queue() +
        jobs +
        screens[screen]() +
        (gm && !jobs && latest && screen === 'start' ? box('Última ação', note(e(latest.line))) : '');
    scroll.querySelectorAll('input,select,details').forEach((el, i) => {
      const v = fields[i];
      if (!v || el.name !== v[0]) return;
      if (el.tagName === 'DETAILS') el.open = v[3];
      else if (el.type === 'checkbox') {
        if (el.value === v[1] && !['book', 'customScrap', 'autoLoot', 'legacyUpgrade', 'tiger'].includes(el.name))
          el.checked = v[2];
      } else if (
        !el.hasAttribute('data-live') &&
        (el.tagName !== 'SELECT' || [...el.options].some((o) => o.value === v[1]))
      )
        el.value = v[1];
      if (v[4]) el.focus({ preventScroll: true });
    });
    scroll.scrollTop = reset ? 0 : old;
    $('#mv-nav .chosen')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  function render(state) {
    S = state;
    m = S.table;
    if (!m) return;
    me = S.me;
    gm = S.isGM;
    a = S.campaign.ark;
    s = S.sheets[me];
    pcs = choices(
      Object.entries(S.sheets),
      (x) => x[0],
      (x) => x[1].name,
    );
    if (!pcs[current]) current = Object.keys(pcs)[0] || '';
    const f = m.fight,
      q = f?.pending,
      task = q ? (['react', 'guard'].includes(q.step) ? q.to : q.from) : f?.active;
    const mine = task && (gm || coords(task)?.owner === me);
    const pendingId =
      m.offers[me]?.id ||
      Object.values(m.orders).find(() => gm)?.id ||
      Object.keys(m.requests).find((k) => k !== me && !gm && !m.requests[k].help.includes(me));
    const notice = f
      ? (mine ? 'Sua vez' : 'Conflito') + ' · ' + title(task)
      : pendingId
        ? 'Nova solicitação'
        : m.jobs[me]
          ? 'Resolver dados'
          : 'Ações';
    $('#mv-open').innerHTML = '✦ ' + (f ? 'Conflito' : pendingId ? 'Pedido' : 'Ações');
    $('#mv-open').classList.toggle('pulse', !!(mine || pendingId));
    $('#game').classList.toggle('mv-book', m.book);
    bar.hidden = !m.book;
    bar.innerHTML =
      (f ? `<div class="mv-track">${track()}</div>` : '') +
      b(notice, 'go', { key: f ? 'fight' : m.offers[me] ? 'trade' : 'start' }, mine || pendingId ? 'hot' : '') +
      (s && !f ? `<small>${s.mp} PM · ${load(s).used}/${load(s).max} kg*</small>`.replace('kg*', 'carga') : '');
    if (m.arena && S.sector?.camp && m.arena.sector === S.sector.id && !f && !pendingId)
      bar.innerHTML = b('Arena · ' + e(m.arena.type), 'go', { key: 'ark' }, 'hot');
    const sig = JSON.stringify([
      S.sector?.id,
      S.sector?.floor,
      S.map.dynamicLight && S.sector?.labels,
      m.seq,
      m.canUndo,
      current,
      S.sheets,
      S.campaign.ark,
      S.campaign.phase,
      S.tokens.map((t) => [t.id, t.label]),
      m.path,
    ]);
    if (!gm && screen === 'shop' && !m.merchant) {
      screen = 'start';
      paint(true);
    }
    tactical.render(S);
    if (f && q && open && (q.id !== was?.pending?.id || q.step !== was?.pending?.step)) close();
    else if (f && !q && open && screen === 'fight' && (!was || was.pending || was.active !== f.active)) close();
    else if (!f && m.outcome && (was || (first && !localStorage.getItem('result-' + m.outcome.id)))) {
      close();
      const { id, title, detail, round } = m.outcome;
      const dialog = document.createElement('dialog');
      dialog.className = 'tx-result';
      dialog.innerHTML = '<small>RODADA ' + round + '</small><h2>' + e(title) + '</h2><p>' + e(detail) +
        '</p>'+recap(S,e,true)+'<form method="dialog"><button>Voltar ao mapa</button></form>';
      document.body.append(dialog);
      dialog.onclose = () => {
        dialog.remove();
        localStorage.setItem('result-' + id, '1');
      };
      setTimeout(() => {
        if (S.table.outcome?.id === id && !S.table.fight) dialog.showModal();
        else dialog.remove();
      }, was && m.outcome.last ? 1150 : 0);
    }
    else if (first && m.book && !mobile() && !f) show();
    else if (!f && was) show('start');
    else if (sig !== stamp) paint();
    first = false;
    stamp = sig;
    was = f;
    guide.update(S);
  }
  async function quick(t) {
    if (!m?.book || !t) return;
    if (!gm && isMerchant(t) && !m.fight) {
      const result = await send('merchant:open', { id: t.id });
      if (result?.ok && m.merchant === t.id) document.dispatchEvent(new CustomEvent('shop:open', { detail: 'feira' }));
      return;
    }
    selected = t.id;
    if (t.owner && t.owner !== me) target = t.owner;
    show(m.fight ? 'fight' : 'start');
  }
  scroll.addEventListener('change', (ev) => {
    const el = ev.target;
    if (el.name === 'who') current = el.value;
    if (el.name === 'recipe') recipe = el.value;
    if (el.name === 'where') where = el.value;
    if (el.name === 'to') {
      if (screen === 'fight') selected = el.value;
      else target = el.value;
    }
    if ((el.hasAttribute('data-live') && el.name !== 'to') || (el.name === 'to' && screen === 'trade'))
      paint(true);
  });
  scroll.addEventListener('input', (ev) => {
    if (ev.target.name === 'lots' || ev.target.name === 'note') {
      const el = ev.target.closest('.mv-group')?.querySelector('button[data-cmd]');
      if (el) {
        const v = JSON.parse(el.dataset.cmd);
        if (v.bulk) {
          const section = el.closest('.mv-group');
          el.textContent =
            (m.stock[v.key] &&
            !section.querySelector('[name=note]').value &&
            !goods(a)
              .find((x) => x.key === v.key)
              .note.startsWith('serviço')
              ? 'Comprar'
              : 'Propor') +
            ' · ' +
            v.cost * Number(section.querySelector('[name=lots]').value) +
            ' B';
        }
      }
    }
    const block = ev.target.closest('.mv-stunts');
    if (!block) return;
    const total = [...block.querySelectorAll('input')].reduce(
      (n, x) => n + (x.type === 'checkbox' ? Number(x.checked) : Number(x.value)),
      0,
    );
    block.querySelector('span').textContent = total;
    block.classList.toggle('over', total > Number(block.dataset.max));
  });
  let busy = false;
  async function click(ev) {
    const btn = ev.target.closest('[data-cmd]');
    if (!btn || busy) return;
    const z = JSON.parse(btn.dataset.cmd);
    if (z.op === 'openArk' && gm) {
      const currentArk = S.sectors.find((x) => x.env === 'arca');
      const result = currentArk
        ? await send('sector:switch', { id: currentArk.id })
        : await send('atlas:open', { env: 'arca', open: true });
      if (result?.ok) {
        close();
        mapView.fit();
      }
      return;
    }
    if (z.op === 'locate') {
      close();
      const c = mapView.c;
      const zoom = Math.min(c.clientWidth / (z.arena ? 21 : 18), c.clientHeight / (z.arena ? 21 : 17));
      mapView.cam = {
        x: c.clientWidth / 2 - (z.x + 0.5) * zoom,
        y: c.clientHeight * 0.44 - (z.y + 0.5) * zoom,
        z: zoom / mapView.g,
      };
      mapView.dirty = true;
      return;
    }
    if (z.op === 'addMerchant' && gm) {
      const result = await send('token:add', {
        label: 'Mercante',
        icon: 'merchant',
        color: '#58cabb',
        ...viewCenterCell(),
      });
      if (result?.ok) toast('Mercante colocado. Revele a área para os jogadores.');
      return;
    }
    if (z.op === 'guide') return guide.open();
    if (z.op === 'vitrine') return document.dispatchEvent(new CustomEvent('shop:open', { detail: z.shop }));
    if (z.op === 'go') return show(z.key);
    if (z.op === 'tab') {
      close();
      return showTab(z.key);
    }
    if (z.op === 'place' || z.op === 'placeDog') {
      close();
      return $(z.op === 'placeDog' ? '#my-dog' : '#my-token').click();
    }
    if (z.op === 'manage') {
      current = z.id;
      return show('session');
    }
    if (z.op === 'center') {
      const t = coords(z.id);
      if (t) {
        const c = mapView.c,
          g = mapView.g;
        mapView.cam.x = c.clientWidth / 2 - (t.x + 0.5) * g * mapView.cam.z;
        mapView.cam.y = c.clientHeight / 2 - (t.y + 0.5) * g * mapView.cam.z;
        mapView.dirty = true;
      }
      return close();
    }
    const single = [
      'reforge',
      'arenaStart',
      'arenaEnd',
      'expedition',
      'returnParty',
      'siege',
      'price',
      'order',
      'store',
      'name',
      'clock',
      'population',
      'npcMP',
      'grant',
      'modify',
      'scrap',
      'xp',
      'learn',
      'maneuver',
    ];
    let scope =
      single.includes(z.op) || (z.op === 'check' && ['tune', 'fix', 'understand', 'work'].includes(z.kind))
        ? btn.closest('.mv-group,details')
        : btn.closest('.mv-box');
    if (['scrap', 'modify', 'learn', 'grant', 'xp'].includes(z.op)) z.who = current;
    if (['scrap', 'learn', 'maneuver'].includes(z.op)) scope = btn.closest('.mv-row');
    if (['resolve', 'finish'].includes(z.op)) z.list = [];
    if (['begin'].includes(z.op)) z.ids = [];
    if (scope)
      for (const x of scope.querySelectorAll('input,select')) {
        const k = x.name;
        if (!k) continue;
        if (k.startsWith('pick_')) {
          if (z.list && Number(x.value) > 0 && Number(x.value) <= 36)
            z.list.push(...Array(Math.floor(Number(x.value))).fill(k.slice(5)));
          continue;
        }
        if (k === 'xp') {
          if (x.checked) z.n = (z.n || 0) + 1;
          continue;
        }
        if (['ids', 'scrap', 'list', 'teach'].includes(k)) {
          if (x.checked) (z[k] ??= []).push(x.value);
          continue;
        }
        if (z.op === 'offer' && /^(from|want)/.test(k)) {
          const part = k.slice(0, 4),
            name = k.slice(4),
            o = (z[part] ??= { res: {} });
          if (name === 'Item') o.item = x.value;
          else o.res[name] = Number(x.value);
          continue;
        }
        if (k in z) continue;
        if (x.type === 'number' && !x.value) continue;
        z[k] = x.type === 'checkbox' ? x.checked : x.value;
      }
    if (
      ['reforge', 'create', 'evolve', 'undo', 'endSession', 'end', 'tune', 'siegeEnd', 'ruinProject'].includes(z.op) &&
      !confirm(z.op === 'undo' ? 'Desfazer a última ação assistida?' : 'Confirmar esta decisão?')
    )
      return;
    if (z.op === 'order' && z.bulk) z.cost *= Number(z.lots);
    if (z.op === 'xp') z.n ??= 0;
    const pos = scroll.scrollTop;
    busy = true;
    btn.disabled = true;
    try {
      const result = await send('mesa', { ...z, seq: m.seq });
      if (result?.ok) {
        const reset = [
          'reforge',
          'create',
          'check',
          'push',
          'finish',
          'attack',
          'resolve',
          'respond',
          'press',
          'begin',
          'end',
          'next',
          'trade',
          'answer',
          'undo',
          'cast',
          'evolve',
          'settings',
        ].includes(z.op);
        paint(true);
        if (!reset) scroll.scrollTop = pos;
        toast(result.msg);
      }
    } finally {
      busy = false;
      btn.disabled = false;
    }
  }
  document.addEventListener('mesa:open', (event) => show(event.detail));
  $('#mv-open').onclick = () =>
    open
      ? close()
      : show(m.fight ? 'fight' : m.offers[me] ? 'trade' : gm && Object.keys(m.orders).length ? 'start' : screen);
  $('#mv-close').onclick = close;
  root.addEventListener('click', click);
  bar.addEventListener('click', click);
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && open && !document.querySelector('dialog[open]')) close();
  });
  mapView.api.inspect = quick;
  return { render, close, show };
}
