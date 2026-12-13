import {
  origins,
  specialist,
  talentList,
  mutations,
  names,
  skillLabels,
  resources,
  startingBuild,
  creationLimits,
  creationError,
  canCreate,
  split,
} from './livro.js';
import { iconSvg, ROLE_ICON } from './tokens.js';
import { spinReelOf } from './reel.js';
import { mutationGlyph, mutationColor } from './mutation-art.js';
import { GEAR } from '/shared/items.js';
import { SKILLS } from '/shared/sheet.js';

const roles = {
  Gearhead: [
    'Transforme sucata em soluções para a Arca.',
    'Inventar dispositivos',
    'Consertar equipamentos',
    'Aprimorar projetos',
    'Fazer o velho gerador voltar a funcionar.',
  ],
  Stalker: [
    'Guie o grupo por ruínas e encontre rotas seguras.',
    'Reconhecer criaturas',
    'Procurar achados',
    'Evitar a Podridão',
    'Mapear uma passagem até o Éden.',
  ],
  Enforcer: [
    'Proteja o grupo e intimide quem ameaçar a Arca.',
    'Mover-se usando Força',
    'Surpreender um adversário',
    'Intimidar com mais impacto',
    'Construir uma casa que resista às tempestades.',
  ],
  'Dog Handler': [
    'Explore com um cão que luta e fareja por você.',
    'Combater com o cão',
    'Contar com a ajuda do cão',
    'Seguir rastros',
    'Achar um vale onde meu cão corra livre.',
  ],
  Boss: [
    'Lidere uma gangue e dispute influência na Arca.',
    'Extorquir com a gangue',
    'Liderar em conflito',
    'Equipar a gangue',
    'Reunir as gangues sob uma bandeira.',
  ],
  Chronicler: [
    'Inspire aliados e preserve as histórias do Povo.',
    'Inspirar em combate',
    'Apresentar-se na Arca',
    'Tratar ferimentos',
    'Registrar a história dos primeiros mutantes.',
  ],
  Slave: [
    'Sobreviva ao trauma e lute pela liberdade.',
    'Suportar sofrimento mental',
    'Reagir à opressão',
    'Resistir ao dano',
    'Nunca mais obedecer a um dono.',
  ],
  Fixer: [
    'Negocie recursos e descubra quem deve favores.',
    'Pressionar nas negociações',
    'Conhecer um segredo',
    'Conseguir mercadorias',
    'Abrir a primeira feira livre da Arca.',
  ],
};
const steps = [
  'Papel',
  'Identidade',
  'Atributos',
  'Perícias',
  'Talento',
  'Mutação',
  'Vínculos',
  'Mochila',
  'Revisão',
];
const totals = (o) => Object.values(o).reduce((a, b) => a + b, 0);
const labelOf = (k) => GEAR.find((i) => i.key === k)?.pt || 'Sem item inicial';
const rates = (role) => {
  const [, bullets, grub, water] = origins[role];
  return { bullets, grub, water };
};
const hint = {
  str: 'Resistir e lutar',
  agi: 'Mover e atirar',
  wit: 'Observar e entender',
  emp: 'Convencer e cuidar',
};
export function initCharacter({ send, esc: e, showTab, closeMesa }) {
  const dlg = document.createElement('dialog');
  dlg.className = 'az';
  dlg.dataset.noi18n = '';
  dlg.setAttribute('aria-labelledby', 'az-title');
  document.body.append(dlg);
  const trigger = document.querySelector('#character-open');
  let state,
    sheet,
    key,
    d,
    busy = false,
    result = false,
    ready = false;
  const save = () => {
    try {
      sessionStorage.setItem(key, JSON.stringify(d));
    } catch {}
  };
  const field = (k, title, placeholder, max = 140) =>
    `<label>${title}<input data-field="${k}" maxlength="${max}" placeholder="${e(placeholder)}" value="${e(d[k])}"></label>`;
  function choose(role) {
    if (role === d.role) return;
    const item = origins[role][4].split(' ')[0];
    Object.assign(d, {
      role,
      item,
      talent: talentList[role][0],
      loss: '',
      artifact: true,
      ...startingBuild(role),
    });
  }
  function validate(i) {
    const required = (...keys) =>
      keys.some((k) => !d[k]?.trim()) ? 'Preencha os campos obrigatórios para continuar.' : '';
    if (i === 0) return d.role ? '' : 'Escolha seu papel.';
    if (i === 1) return required('name', 'look', ...(d.role === 'Dog Handler' ? ['dogName'] : []));
    if (i === 2 || i === 3)
      return creationError(d.role, i === 2 ? 'attrs' : 'skills', i === 2 ? d.attrs : d.skills);
    if (i === 5 && !sheet.birthCard) return 'Sorteie sua primeira mutação.';
    if (i === 6) {
      if (Object.keys(state.sheets).length > 2 && !d.bonds?.trim())
        return 'Descreva como se relaciona com os demais jogadores.';
      return required('partner', 'protect', 'rival', 'dream', 'den');
    }
    return '';
  }
  function allocation(group) {
    const attrs = group === 'attrs',
      values = d[group],
      target = attrs ? 14 : 10;
    const left = target - totals(values);
    const [special, primary] = specialist[d.role];
    return `<p>${attrs ? 'Distribua 14 pontos. Cada atributo começa entre 2 e 4. Só ' + names[primary] + ' pode chegar a 5.' : 'Distribua 10 pontos. Reserve pelo menos 1 para ' + special + '. O máximo inicial é 3. Nos testes, some atributo e perícia para saber quantos dados rolar.'}</p>
   <div class="az-count"><strong>${left ? left + ' por distribuir' : target + ' de ' + target + ' pontos'}</strong><button data-act="reset">Usar sugestão</button></div>
   <p>Para transferir um ponto, tire de uma linha com − e use + em outra.</p>
   ${(attrs ? Object.keys(names) : ['role', ...Object.keys(skillLabels)])
     .map((k) => {
       const [lo, hi] = creationLimits(d.role, group, k);
       const attr = k === 'role' ? primary : SKILLS.find((x) => x[0] === k)?.[2];
       return `<div class="az-row"><div><b>${names[k] || skillLabels[k] || special}</b><small>${attrs ? hint[k] + (k === primary ? ' · principal' : '') : names[attr] + ' · ' + (d.attrs[attr] + values[k]) + ' dados' + (k === 'role' ? ' · especialista' : '')}</small></div>
     ${[-1, 1].map((n) => `<button aria-label="${n < 0 ? 'Diminuir' : 'Aumentar'} ${names[k] || skillLabels[k] || special}" data-change="${k}" data-by="${n}" ${(n < 0 ? values[k] <= lo : values[k] >= hi || !left) ? 'disabled' : ''}>${n < 0 ? '−' : '+'}</button>`).join(`<strong>${values[k]}</strong>`)}</div>`;
     })
     .join('')}`;
  }
  // The server already drew the card; the case-opening reel only shows it.
  async function reveal() {
    for (let i = 0; i < 30 && !sheet.birthCard; i++) await new Promise((r) => setTimeout(r, 100));
    const name = sheet.birthCard;
    const main = dlg.querySelector('main');
    if (!name || !main || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    main.innerHTML = `<p>Sua mutação está despertando…</p><div class="reel az-reel"><div class="reel-track"></div><i class="reel-mark"></i></div>`;
    dlg.querySelector('footer')?.querySelectorAll('button').forEach((b) => (b.disabled = true));
    const cell = (n, win) =>
      `<div class="reel-cell mut-cell${win ? ' win' : ''}" style="--mut:${mutationColor(n)}">${mutationGlyph(n, 64)}<small>${e(n)}</small></div>`;
    await new Promise((done) =>
      spinReelOf(main.querySelector('.reel'), name, mutations.map(([n]) => n), cell, done),
    );
    await new Promise((r) => setTimeout(r, 1400));
  }
  function card(name) {
    const [, page, uses] = mutations.find((x) => x[0] === name);
    return `<div class="az-card"><small>MUTAÇÃO · PÁG. ${page}</small><b>${e(name)}</b>${e(
      uses
        .replace(/\b[RA] /g, '')
        .split('|')
        .join(' · '),
    )}</div>`;
  }
  const choices = (k, options) =>
    options
      .map(
        ([value, title, desc]) =>
          `<button class="az-option" data-choice="${k}" data-value="${e(value)}" aria-pressed="${d[k] === value}"><b>${d[k] === value ? '✓ ' : ''}${e(title)}</b><small>${e(desc)}</small></button>`,
      )
      .join('');
  function body() {
    const role = d.role,
      info = roles[role],
      origin = origins[role],
      skills = specialist[role];
    switch (d.step) {
      case 0:
        return `<p>Como você quer ajudar o Povo? Escolha um papel para receber uma ficha sugerida. Trocar de papel redefine pontos, talento e equipamento.</p><div class="az-grid">${Object.entries(
          origins,
        )
          .map(
            ([k, [title]]) =>
              `<button data-role="${k}" aria-pressed="${role === k}">${iconSvg(ROLE_ICON[k], 64)}<span><b>${role === k ? '✓ ' : ''}${title}</b><small>${roles[k][0]}</small><em>${specialist[k][0]} · ${names[specialist[k][1]]}</em></span></button>`,
          )
          .join('')}</div>`;
      case 1:
        return `<p>Dê um nome e uma marca inconfundível ao seu mutante.</p>${field('name', 'Nome do mutante', 'Ex. Nara', 40)}${field('look', 'Aparência • rosto, corpo e roupa', 'Ex. Olho leitoso, braços longos e capa de lona', 180)}
    <button data-act="inspire">Sugerir aparência</button>${role === 'Dog Handler' ? `<div class="az-row">${iconSvg('companion', 64)}<div>${field('dogName', 'Nome do cão', 'Ex. Ferrugem', 24)}<small>Força 4 · Agilidade 6 · Token próprio</small></div></div>` : ''}`;
      case 2:
        return allocation('attrs');
      case 3:
        return allocation('skills');
      case 4:
        return `<p>Escolha uma vantagem do seu papel. Você poderá aprender outras com experiência.</p>${choices(
          'talent',
          talentList[role].map((v, i) => [v, v, info[i + 1]]),
        )}<p>Consulte os efeitos completos com o mestre nas páginas 67–69.</p>`;
      case 5:
        return sheet.birthCard
          ? `${card(sheet.birthCard)}<p>Você ganha 1 ponto de mutação por poder no início da sessão. Gastar esses pontos ativa seus poderes.</p>
    <label>Deseja uma segunda mutação?<select data-field="loss"><option value="">Manter uma • sem custo</option>${Object.keys(
      names,
    )
      .map(
        (k) =>
          `<option value="${k}" ${d.loss === k ? 'selected' : ''}>Sortear outra • ${names[k]} de ${d.attrs[k]} para ${d.attrs[k] - 1}</option>`,
      )
      .join('')}</select></label>
    <p>${d.loss ? 'A perda é permanente. A segunda carta só será revelada ao concluir.' + (d.attrs[d.loss] === 2 ? ' Atenção, este atributo ficará em 1.' : '') : 'Ficar com uma preserva todos os seus atributos.'}</p>`
          : `<p>Seu poder é aleatório. A mesa reserva a carta para você, mesmo que feche o guia. Depois de vê-la, decida se quer uma segunda.</p><button class="az-hot" data-act="draw">Sortear minha mutação</button>`;
      case 6: {
        const others = Object.entries(state.sheets)
          .filter(([id]) => id !== state.me)
          .map(([, s]) => s.name);
        return `<p>Vínculos e sonhos podem render experiência. Combine as histórias com seus amigos e com o mestre.</p>
     ${others.length ? `<p>Na mesa · ${e(others.join(' • '))}</p>` : ''}
     ${field('partner', 'Parceiro mais próximo', 'Ex. Sol, que me salvou na Zona', 100)}
     ${!others.length ? '<button data-act="later">Combinar parceiro quando o grupo chegar</button>' : ''}
     ${field('bonds', 'Relação com os demais jogadores' + (others.length > 1 ? '' : ' (opcional)'), 'Ex. Devo comida a Nix. Desconfio de Sal.', 1500)}
     ${field('rival', 'Qual personagem do mestre você odeia?', 'Ex. O chefe que roubou minha água')}
     ${field('protect', 'Quem você quer proteger?', 'Ex. A curandeira da Arca')}
     ${field('dream', 'Seu grande sonho', info[4], 200)}<button data-act="dream">Usar sonho sugerido</button>
     ${field('den', 'Sua toca dentro ou perto da Arca', 'Ex. Um ônibus virado junto ao portão', 180)}
     <p>Definam juntos onde fica a Arca e marquem a toca no mapa com o mestre.</p>`;
      }
      case 7:
        return `<p>Balas também servem como moeda. Guarde grude e água para sobreviver. Cada D6 é um dado de seis faces.</p>
    ${
      origin[4]
        ? choices(
            'item',
            origin[4]
              .split(' ')
              .map((k) => [k, labelOf(k), k === 'bow' ? 'Inclui 5 flechas' : 'Equipamento inicial']),
          )
        : '<p>O Cronista começa sem arma gratuita. Você poderá comprar na Feira.</p>'
    }
    ${role === 'Gearhead' ? `<label><input type="checkbox" data-field="artifact" ${d.artifact ? 'checked' : ''}> Sortear também um artefato inicial</label>` : ''}
    <div class="az-card">${Object.entries(rates(role))
      .map(([k, n]) => resources[k] + ' · ' + (n ? n + 'D6' : 'nenhuma'))
      .join('　')}</div><p>Os dados serão rolados no servidor quando você confirmar a ficha.</p>`;
      case 8:
        return `<div class="az-row">${iconSvg(ROLE_ICON[role], 80)}<div><b>${e(d.name)} · ${origin[0]}</b><small>${e(d.look)} ${role === 'Dog Handler' ? ' • Cão ' + e(d.dogName) : ''}</small></div></div>
    ${[
      [
        'Atributos',
        Object.entries(d.attrs)
          .map(([k, n]) => names[k] + ' ' + (n - Number(k === d.loss)))
          .join(' · '),
      ],
      [
        'Perícias',
        Object.entries(d.skills)
          .filter(([, n]) => n)
          .map(([k, n]) => (skillLabels[k] || skills[0]) + ' ' + n)
          .join(' · '),
      ],
      [
        'Talento e mutação',
        d.talent + ' · ' + sheet.birthCard + (d.loss ? ' + outra carta (−1 ' + names[d.loss] + ')' : ''),
      ],
      ['Vínculos', [d.partner, d.bonds, d.rival, d.protect].filter(Boolean).join(' · ')],
      ['Sonho e toca', d.dream + ' · ' + d.den],
      [
        'Mochila',
        labelOf(d.item) +
          (role === 'Gearhead' && d.artifact ? ' + artefato' : '') +
          ' · ' +
          Object.entries(rates(role))
            .map(([k, n]) => n + 'D6 ' + resources[k])
            .join(' · '),
      ],
    ]
      .map(([k, v]) => `<p><b>${k}</b><br>${e(v)}</p>`)
      .join('')}
    <strong>Ao confirmar, você salva a ficha e rola seus recursos uma única vez.</strong>`;
    }
  }
  function receipt() {
    return `<header><div><small>ARCA / FICHA SALVA</small><h2 id="az-title">${e(sheet.name)} está na mesa</h2></div>${iconSvg(ROLE_ICON[sheet.role], 64)}</header>
   <main><p>Rolagens iniciais · ${origins[sheet.role][0]}</p>
   ${Object.entries(sheet.birthRolls)
     .map(
       ([k, rolls]) =>
         `<div class="az-row"><div>${resources[k]}</div>${rolls.map((v, i) => `<span class="die base az-die" role="img" aria-label="${v}" style="animation-delay:${i * 90}ms">${v}</span>`).join('')}<b>= ${totals(rolls)}</b></div>`,
     )
     .join('')}
   <p>${e(sheet.items.map((i) => (i.understood === false ? 'Artefato misterioso' : i.pt || i.name)).join(' · ') || 'Sem equipamento inicial')}</p>
   ${split(sheet.mutations)
     .filter((n) => mutations.some(([v]) => v === n))
     .map(card)
     .join('')}
   <p>Entre no mapa e aguarde o mestre iniciar a sessão. Em Ações → Testes, escolha uma perícia. Um 6 já conta como sucesso.</p></main>
   <footer><button data-act="sheet">Ver ficha</button><button class="az-hot" data-act="map">Ir para o mapa</button></footer>`;
  }
  function paint(keep = false) {
    const pos = dlg.querySelector('main')?.scrollTop || 0;
    const i = d.step;
    dlg.innerHTML = result
      ? receipt()
      : `<header><div><small>ARCA / PASSO ${i + 1} DE ${steps.length}</small><h2 id="az-title">${steps[i]}</h2></div><button data-act="pause">Continuar depois</button></header>
   <nav aria-label="Criação do personagem">${steps.map((x, j) => `<button data-step="${j}" ${i === j ? 'aria-current="step"' : ''} ${j > d.max ? 'disabled' : ''}>${j + 1} ${x}</button>`).join('')}</nav>
   <main>${body()}</main><div role="alert"></div>
   <footer><button data-act="back" ${!i ? 'disabled' : ''}>Voltar</button><button data-act="next" class="az-hot">${i === 8 ? 'Rolar dados e criar ficha' : 'Continuar →'}</button></footer>`;
    if (keep) dlg.querySelector('main').scrollTop = pos;
    const nav = dlg.querySelector('nav');
    if (nav) nav.scrollLeft = Math.max(0, nav.querySelector('[aria-current]').offsetLeft - nav.offsetLeft - 30);
    save();
  }
  function open() {
    if (!ready) return;
    result = false;
    paint();
    dlg.showModal();
  }
  trigger.onclick = open;
  const warn = (msg) => {
    dlg.querySelector('[role=alert]').textContent = msg;
  };
  function go(j) {
    for (let i = 0; i < j; i++) {
      const msg = validate(i);
      if (msg) {
        if (i !== d.step) {
          d.step = i;
          paint();
        }
        warn(msg);
        return;
      }
    }
    d.step = j;
    d.max = Math.max(j, d.max);
    paint();
  }
  dlg.oninput = (ev) => {
    const x = ev.target,
      k = x.dataset.field;
    if (!k) return;
    d[k] = x.type === 'checkbox' ? x.checked : x.value;
    warn('');
    save();
    if (k === 'loss') paint(true);
  };
  dlg.oncancel = (ev) => {
    if (busy) ev.preventDefault();
  };
  dlg.onclick = async (ev) => {
    const btn = ev.target.closest('button');
    if (!btn || busy) return;
    const { act, role, change, by, step, choice, value } = btn.dataset;
    if (act === 'pause') return dlg.close();
    if (act === 'sheet' || act === 'map') {
      dlg.close();
      closeMesa();
      if (act === 'sheet') return showTab('sheet');
      if (!state.tokens.some((t) => t.owner === state.me)) await document.querySelector('#my-token').onclick();
      if (sheet.dogName && !state.tokens.some((t) => t.handler === state.me))
        document.querySelector('#my-dog').click();
      return;
    }
    if (step !== undefined) return go(Number(step));
    if (act === 'back') return go(d.step - 1);
    if (act === 'next' && d.step < 8) return go(d.step + 1);
    if (act === 'next' || act === 'draw') {
      const final = act === 'next';
      if (final) for (let i = 0; i < 8; i++) if (validate(i)) return go(i);
      busy = true;
      btn.disabled = true;
      btn.textContent = final ? 'Rolando…' : 'Sorteando…';
      try {
        const payload = final ? { ...d, op: 'create', card: sheet.birthCard, guided: true } : { op: 'drawOrigin' };
        const res = await send('mesa', { ...payload, seq: state.table.seq });
        if (!res?.ok) {
          paint(true);
          warn(res?.error || 'Tente novamente.');
          return;
        }
        result = final;
        if (!final) await reveal();
        paint();
        if (final)
          try {
            sessionStorage.removeItem(key);
          } catch {}
      } finally {
        busy = false;
      }
      return;
    }
    const group = d.step === 2 ? 'attrs' : 'skills';
    if (role) choose(role);
    if (change) d[group][change] += Number(by);
    if (choice) d[choice] = value;
    if (act === 'reset') d[group] = startingBuild(d.role)[group];
    if (act === 'later') d.partner = 'A combinar com o grupo';
    if (act === 'dream') d.dream = roles[d.role][4];
    if (act === 'inspire') {
      const looks = [
        'Uma sobrancelha branca, corpo magro e botas de borracha.',
        'Dentes de metal, ombros largos e um poncho remendado.',
        'Pele salpicada, mãos enormes e cachecol vermelho.',
      ];
      d.look = looks[(looks.indexOf(d.look) + 1) % looks.length];
    }
    paint(true);
  };
  function update(S) {
    state = S;
    sheet = S.sheets[S.me];
    ready = canCreate(sheet, S.table) && !S.isGM;
    trigger.hidden = !ready;
    const next = 'az:guide:' + S.code + ':' + S.me;
    if (!ready) {
      if (dlg.open && !busy && (!result || !sheet?.created)) dlg.close();
      return;
    }
    if (key === next) {
      if (result) {
        result = false;
        open();
      }
      return;
    }
    key = next;
    d = { step: 0, max: 0, name: sheet.name, dream: sheet.dream, dogName: 'Ferrugem' };
    try {
      const old = JSON.parse(sessionStorage.getItem(key));
      if (old && Object.hasOwn(origins, old.role) && steps[old.step]) {
        d = old;
        if (d.step > 5 && !sheet.birthCard) d.step = 5;
      }
    } catch {}
    open();
  }
  return { open, update };
}
