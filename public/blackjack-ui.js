// El Tigre's table: a full-screen scene that opens when your token walks up to
// El Tigre, the card-dealing NPC. He asks if you want to play, you put items on the
// table, he shuffles and deals; you hit or stand. The GM sets his prize and hand limit.
// The server holds the cards; this file only animates what it is told.
import { t, addPT, onLang, getLang } from './i18n.js';
import { GEAR, ARTIFACTS, SCRAP } from '/shared/items.js';

addPT({
  'Back to map': 'Voltar ao mapa', 'Watch Blackjack': 'Assistir ao vinte-e-um',
  'Watching': 'Assistindo', 'Choosing a bet': 'Escolhendo a aposta', 'Table occupied.': 'Mesa ocupada.',
  'El Tigre (blackjack)': 'El Tigre (vinte-e-um)', You: 'Você',
  Hit: 'Pedir carta', Stand: 'Parar', 'Stand up (lose the hand)': 'Levantar (perde a mão)', 'Stand up': 'Levantar da mesa',
  'Deal again': 'Nova mão', 'Pick your prize': 'Escolha seu prêmio',
  Weapons: 'Armas', Artifacts: 'Artefatos', 'Random item': 'Item aleatório',
  'A weapon from the Zone': 'Uma arma da Zona', 'Something from the Old Age': 'Algo da Era Antiga', 'Whatever is in the sack': 'O que tiver no saco',
  'BLACKJACK!': 'VINTE-E-UM!', 'YOU WIN!': 'VITÓRIA!', 'BUST!': 'ESTOUROU!', 'HOUSE WINS': 'A CASA VENCE', 'PUSH': 'EMPATE',
  'Pull up a crate, mutant. Fancy a hand of twenty-one?': 'Puxa um caixote, mutante. Uma mão de vinte-e-um?',
  'Cards are cards. Even after the end of the world.': 'Carta é carta. Mesmo depois do fim do mundo.',
  'Another card… or do you stand?': 'Mais uma carta… ou vai parar?',
  'Over 21. The Zone always collects.': 'Passou de 21. A Zona sempre cobra.',
  "House wins. Come back when you're luckier.": 'A casa ganha. Volta quando tiver mais sorte.',
  'Hmph. You win. Pick your prize.': 'Hmpf. Ganhou. Escolhe teu prêmio.',
  "Twenty-one on the deal?! Pick, quick, before I change my mind.": 'Vinte-e-um de cara?! Escolhe logo, antes que eu mude de ideia.',
  'A tie. Nobody leaves on a tie. Again.': 'Empate. Ninguém sai daqui empatado. De novo.',
  'Pick your prize first.': 'Escolha seu prêmio primeiro.', 'No hand to play.': 'Nenhuma mão em jogo.', 'Not a dealer.': 'Isso não é um crupiê.',
  'Deal to everyone again': 'Dar cartas a todos de novo', 'Shuffle': 'Embaralhar',
  "🃏 {name} sits at El Tigre's table.": '🃏 {name} senta na mesa do El Tigre.',
  '🃏 Blackjack! {name} beat El Tigre.': '🃏 Vinte-e-um! {name} venceu o El Tigre.',
  '🃏 {name} beat El Tigre.': '🃏 {name} venceu o El Tigre.', '🃏 {name} tied with El Tigre.': '🃏 {name} empatou com o El Tigre.',
  '🃏 El Tigre beat {name}.': '🃏 El Tigre venceu {name}.', '🃏 {name} went bust.': '🃏 {name} estourou.',
  "🃏 {name} bets {items} at El Tigre's table.": '🃏 {name} aposta {items} na mesa do El Tigre.',
  '🃏 El Tigre pays {name}: {items}.': '🃏 El Tigre paga {name}: {items}.',
  "Hey, mutant. Fancy a hand of twenty-one? Put something on the table.": 'Ei, mutante. Uma mão de vinte-e-um? Bota alguma coisa na mesa.',
  'Win and I double what you bet.': 'Ganhou, eu dobro o que você apostou.', 'Win and you also take: {item}.': 'Ganhou, você ainda leva: {item}.',
  'Hands left: {n}': 'Mãos restantes: {n}', "I've dealt you enough for today. Come back another time.": 'Já te dei cartas demais hoje. Volta outra hora.',
  Play: 'Jogar', 'Not now': 'Agora não', 'Bet': 'Apostar', 'What goes on the table? Up to {n} items.': 'O que vai pra mesa? Até {n} itens.',
  'Your bag is empty. Come back with something to bet.': 'Tua mochila tá vazia. Volta com algo pra apostar.',
  'Hmph. You win. Take it.': 'Hmpf. Ganhou. Pode levar.', "Twenty-one on the deal?! Take it, before I change my mind.": 'Vinte-e-um de cara?! Leva logo, antes que eu mude de ideia.',
  'You take: {items}': 'Você leva: {items}', 'He keeps: {items}': 'Ele fica com: {items}',
  "El Tigre won't deal to you again.": 'O El Tigre não dá mais cartas pra você.', 'Put at least one item on the table.': 'Coloque pelo menos um item na mesa.',
  'At most {n} items.': 'No máximo {n} itens.',
  'El Tigre: prize and hands': 'El Tigre: prêmio e mãos', 'When a player wins': 'Quando um jogador ganha', 'Double the stake': 'Dobra a aposta',
  'Hands per player (0 = no limit)': 'Mãos por jogador (0 = sem limite)', Save: 'Salvar', Cancel: 'Cancelar', Gear: 'Equipamento', Scrap: 'Sucata',
  Water: 'água', Grub: 'grude', Booze: 'birita', Bullets: 'balas', 'Resources (water, grub and booze up to 4; bullets as many as you like)': 'Recursos (água, grude e birita até 4; balas à vontade)',
  'AH show-off, want to play for real? Then best of three it is': 'AH amostradinho, quer jogar sério? Então vamos jogar a melhor de três',
  'Best of three · You {p} x {d} El Tigre': 'Melhor de três · Você {p} x {d} El Tigre', 'Next hand': 'Próxima mão', 'Hand {n}.': 'Mão {n}.',
  'At most {n} of each.': 'No máximo {n} de cada.', 'You do not have that much.': 'Você não tem tudo isso.',
  'Saved.': 'Salvo.', 'Prize & hands': 'Prêmio e mãos', '{n} played': '{n} já jogaram',
});
const nm = (i) => (getLang() === 'pt' && i.pt) || i.name;
const RES_CAP = { water: 4, grub: 4, booze: 4, bullets: Infinity };
const RES_NAME = { water: 'Water', grub: 'Grub', booze: 'Booze', bullets: 'Bullets' };
const resList = (res) => Object.entries(res || {}).filter(([, n]) => n > 0).map(([k, n]) => `${n} ${t(RES_NAME[k])}`);
export const BULLETS_LINE = 'AH show-off, want to play for real? Then best of three it is';
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const SUIT = { S: '♠', H: '♥', D: '♦', C: '♣' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// a dry card flick, made on the fly (no sound files)
let actx = null;
function flick(vol = 0.18) {
  try {
    actx ||= new (window.AudioContext || window.webkitAudioContext)();
    const len = Math.floor(actx.sampleRate * 0.07);
    const buf = actx.createBuffer(1, len, actx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
    const src = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
    f.type = 'bandpass'; f.frequency.value = 2600; g.gain.value = vol;
    src.buffer = buf; src.connect(f).connect(g).connect(actx.destination); src.start();
  } catch { /* no sound */ }
}
function chime(win) {
  try {
    actx ||= new (window.AudioContext || window.webkitAudioContext)();
    (win ? [523, 659, 784, 1046] : [330, 262, 196]).forEach((hz, i) => {
      const o = actx.createOscillator(), g = actx.createGain(), at = actx.currentTime + i * 0.11;
      o.type = 'square'; o.frequency.value = hz;
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.06, at + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.22);
      o.connect(g).connect(actx.destination); o.start(at); o.stop(at + 0.25);
    });
  } catch { /* no sound */ }
}

function cardHtml(c) {
  if (!c || c.hidden) return '<div class="bj-face bj-back"></div>';
  const red = c.s === 'H' || c.s === 'D';
  const s = SUIT[c.s];
  return `<div class="bj-face bj-front ${red ? 'red' : ''}"><b>${c.r}<i>${s}</i></b><span>${s}</span><b class="rot">${c.r}<i>${s}</i></b></div>`;
}

export function initBlackjack({ $, send, toast, getState, catalog }) {
  const el = document.createElement('div');
  el.id = 'bj';
  el.className = 'bj hidden';
  el.setAttribute('data-noi18n', '');
  el.innerHTML = `
    <div class="bj-bg"></div>
    <div class="bj-stage">
      <div class="bj-top">
        <div class="bj-bubble"><span class="bj-name"></span><p></p></div>
      </div>
      <div class="bj-dealer"><img class="bj-sprite" src="/dealer/el-tigre.webp" alt="" draggable="false"></div>
      <div class="bj-desk">
        <div class="bj-deck"><i></i><i></i><i></i><i></i></div>
        <div class="bj-score red" style="grid-area:ds"><small></small><b data-v="d">0</b></div>
        <div class="bj-row" data-row="d" style="grid-area:dr"></div>
        <div class="bj-score blue" style="grid-area:ps"><small></small><b data-v="p">0</b></div>
        <div class="bj-row" data-row="p" style="grid-area:pr"></div>
        <div class="bj-banner hidden"></div>
      </div>
      <div class="bj-actions"></div>
    </div>
    <div class="bj-crt"></div>`;
  document.body.appendChild(el);
  const q = (s) => el.querySelector(s);

  const watch = document.createElement('button');
  watch.className = 'btn bj-watch';
  watch.hidden = true;
  document.body.append(watch);
  watch.onclick = () => {
    const minimized = el.classList.toggle('minimized');
    watch.textContent = t(minimized ? 'Watch Blackjack' : 'Back to map');
  };

  let shown = null; // what the screen shows now: { id, p, d, hole }
  let latest = null;
  let chain = Promise.resolve();
  let open = false;
  let line = '';

  function say(text) {
    line = text;
    const p = q('.bj-bubble p');
    p.textContent = '';
    q('.bj-name').textContent = t('El Tigre');
    const full = t(text);
    let i = 0;
    clearInterval(say.timer);
    say.timer = setInterval(() => {
      p.textContent = full.slice(0, ++i);
      if (i >= full.length) clearInterval(say.timer);
    }, 22);
  }

  function scores(bj) {
    q('.bj-score.red small').textContent = t('El Tigre');
    q('.bj-score.blue small').textContent = bj.watching || t('You');
    q('[data-v=d]').textContent = shown?.d ? (bj.d.slice(0, shown.d).some((c) => c.hidden) ? `${bj.dv}+?` : bj.dv) : 0;
    q('[data-v=p]').textContent = shown?.p ? bj.pv : 0;
  }

  // fly one card from the deck into its row
  async function dealCard(row, card, { face = true } = {}) {
    const lean = q('.bj-dealer');
    lean.classList.add('deal');
    const wrap = document.createElement('div');
    wrap.className = 'bj-card' + (face ? '' : ' down');
    wrap.innerHTML = `<div class="bj-flip">${cardHtml(face ? card : null)}${face ? '' : cardHtml(card)}</div>`;
    wrap.style.setProperty('--tilt', `${(Math.random() * 6 - 3).toFixed(1)}deg`);
    wrap.style.setProperty('--wob', `${(Math.random() * 1.5).toFixed(2)}s`);
    q(`[data-row=${row}]`).appendChild(wrap);
    const from = q('.bj-deck').getBoundingClientRect(), to = wrap.getBoundingClientRect();
    wrap.style.transition = 'none';
    wrap.style.transform = `translate(${from.left - to.left}px, ${from.top - to.top}px) rotate(-24deg) scale(.9)`;
    void wrap.offsetWidth;
    wrap.style.transition = '';
    wrap.style.transform = '';
    flick();
    await wait(140);
    lean.classList.remove('deal');
    await wait(260);
    return wrap;
  }

  async function flipHole(card) {
    const c = q('[data-row=d] .bj-card.down');
    if (!c) return;
    c.querySelector('.bj-flip').innerHTML = `${cardHtml(null)}${cardHtml(card)}`;
    c.classList.add('turn');
    flick(0.12);
    await wait(420);
  }

  const MAX_STAKE = 5;
  let chosen = new Set();
  let chosenRes = {};
  const resSum = () => Object.values(chosenRes).reduce((a, b) => a + b, 0);
  function score(bj) {
    return bj.bo3 ? `<p class="bj-pick bj-bo3">${t('Best of three · You {p} x {d} El Tigre', { p: bj.bo3.p, d: bj.bo3.d })}</p>` : '';
  }
  function offer(bj) {
    const prize = bj.prize ? t('Win and you also take: {item}.', { item: nm(bj.prize) }) : t('Win and I double what you bet.');
    return `<p class="bj-pick">${esc(prize)}${bj.left != null ? ` <small>${t('Hands left: {n}', { n: bj.left })}</small>` : ''}</p>`;
  }
  function actions(bj) {
    const a = q('.bj-actions');
    if (bj.watching) {
      const list = (items, res) => [...items.map(nm), ...resList(res)].join(', ');
      const stake = list(bj.stake, bj.stakeRes);
      const award = list(bj.won, bj.wonRes);
      const label = bj.phase === 'bet' ? t('Choosing a bet') : [t('Bet') + ' · ' + stake, bj.action && t(bj.action),
        bj.bo3 && bj.bo3.p + ' × ' + bj.bo3.d, award && '+ ' + award].filter(Boolean).join(' · ');
      a.innerHTML = '<p class="bj-pick"></p>';
      a.firstChild.textContent = t('Watching') + ' ' + bj.watching + ' · ' + label;
      return;
    }
    if (bj.phase === 'ask') {
      a.innerHTML = offer(bj) + (bj.left === 0 ? `<button class="bj-btn red" data-bj="leave">${t('Stand up')}</button>`
        : `<button class="bj-btn blue" data-bj="yes">${t('Play')}</button><button class="bj-btn red" data-bj="no">${t('Not now')}</button>`);
    } else if (bj.phase === 'bet') {
      const S = getState();
      const sheet = S?.sheets?.[S.me];
      const items = sheet?.items || [];
      chosen = new Set([...chosen].filter((id) => items.some((i) => i.id === id)));
      for (const k of Object.keys(RES_CAP)) chosenRes[k] = Math.min(chosenRes[k] || 0, RES_CAP[k], sheet?.res?.[k] || 0);
      const n = chosen.size + resSum();
      const res = Object.keys(RES_CAP).map((k) => `<span class="bj-res"><b>${t(RES_NAME[k])}</b>
        <button class="bj-chip" data-res="${k}" data-d="-1" ${chosenRes[k] ? '' : 'disabled'}>−</button><i>${chosenRes[k]}</i>
        <button class="bj-chip" data-res="${k}" data-d="1" ${chosenRes[k] < Math.min(RES_CAP[k], sheet?.res?.[k] || 0) ? '' : 'disabled'}>+</button></span>`).join('');
      a.innerHTML = offer(bj) +
        (items.length ? `<p class="bj-pick">${t('What goes on the table? Up to {n} items.', { n: MAX_STAKE })}</p>
          <div class="bj-bag">${items.map((i) => `<button class="bj-chip ${chosen.has(i.id) ? 'on' : ''}" data-stake="${esc(i.id)}">${esc(nm(i))}</button>`).join('')}</div>` : '') +
        `<p class="bj-pick"><small>${t('Resources (water, grub and booze up to 4; bullets as many as you like)')}</small></p><div class="bj-bag">${res}</div>
        <button class="bj-btn blue" data-bj="bet" ${n ? '' : 'disabled'}>${t('Bet')}</button>
        <button class="bj-btn red" data-bj="leave">${t('Not now')}</button>`;
    } else if (bj.phase === 'play') {
      a.innerHTML = score(bj) + `<button class="bj-btn blue" data-bj="hit">${t('Hit')}</button><button class="bj-btn red" data-bj="stand">${t('Stand')}</button>
        <button class="bj-link" data-bj="leave">${t('Stand up (lose the hand)')}</button>`;
    } else if (bj.result === 'push') {
      a.innerHTML = score(bj) + `<button class="bj-btn blue" data-bj="again">${t('Deal again')}</button>`;
    } else if (bj.phase === 'next') {
      a.innerHTML = score(bj) + `<button class="bj-btn blue" data-bj="again">${t('Next hand')}</button>`;
    } else {
      const won = bj.match ? bj.match === 'win' : bj.result === 'win' || bj.result === 'blackjack';
      const list = [...(won ? bj.won : bj.stake).map(nm), ...resList(won ? bj.wonRes : bj.stakeRes)].join(', ');
      a.innerHTML = score(bj) + (list ? `<p class="bj-pick">${esc(t(won ? 'You take: {items}' : 'He keeps: {items}', { items: list }))}</p>` : '') +
        `<button class="bj-btn red" data-bj="leave">${t('Stand up')}</button>`;
    }
  }

  const BANNER = { blackjack: 'BLACKJACK!', win: 'YOU WIN!', bust: 'BUST!', lose: 'HOUSE WINS', push: 'PUSH' };
  const LINES = {
    blackjack: "Twenty-one on the deal?! Take it, before I change my mind.", win: 'Hmph. You win. Take it.',
    bust: 'Over 21. The Zone always collects.', lose: "House wins. Come back when you're luckier.", push: 'A tie. Nobody leaves on a tie. Again.',
  };

  async function step(bj) {
    if (bj.phase === 'ask' || bj.phase === 'bet') {
      if (!shown || shown.id !== bj.id) {
        shown = { id: bj.id, p: 0, d: 0, hole: false, phase: bj.phase };
        el.querySelectorAll('.bj-row').forEach((r) => (r.innerHTML = ''));
        q('.bj-banner').classList.add('hidden');
        q('.bj-actions').innerHTML = '';
        scores(bj);
        el.classList.add('intro');
        await wait(500);
        say(bj.left === 0 ? "I've dealt you enough for today. Come back another time." : 'Hey, mutant. Fancy a hand of twenty-one? Put something on the table.');
        await wait(900);
        el.classList.remove('intro');
      }
      shown.phase = bj.phase;
      el.classList.add('asking');
      actions(bj);
      return;
    }
    el.classList.remove('asking');
    if (!shown || shown.id !== bj.id) {
      const first = !shown;
      shown = { id: bj.id, p: 0, d: 0, hole: false };
      el.querySelectorAll('.bj-row').forEach((r) => (r.innerHTML = ''));
      q('.bj-banner').classList.add('hidden');
      q('.bj-actions').innerHTML = '';
      scores(bj);
      if (first) {
        el.classList.add('intro');
        await wait(500);
        say('Pull up a crate, mutant. Fancy a hand of twenty-one?');
        await wait(900);
        el.classList.remove('intro');
      } else if (bj.bo3 && bj.bo3.round === 1) {
        say(BULLETS_LINE);
        await wait(2600);
      } else say(bj.bo3 ? t('Hand {n}.', { n: bj.bo3.round }) : 'Cards are cards. Even after the end of the world.');
      q('.bj-deck').classList.add('shuffle');
      flick(0.1); await wait(180); flick(0.1); await wait(180); flick(0.1);
      await wait(400);
      q('.bj-deck').classList.remove('shuffle');
      // the deal: you, him, you, him (his second card face down)
      for (let i = 0; i < 2; i++) {
        await dealCard('p', bj.p[i]); shown.p++; scores(bj);
        await dealCard('d', bj.d[i], { face: i === 0 }); shown.d++; scores(bj);
      }
    }
    while (shown.p < bj.p.length) { await dealCard('p', bj.p[shown.p]); shown.p++; scores(bj); }
    if (!shown.hole && bj.d[1] && !bj.d[1].hidden) { await flipHole(bj.d[1]); shown.hole = true; scores(bj); }
    while (shown.d < bj.d.length) { await dealCard('d', bj.d[shown.d]); shown.d++; scores(bj); await wait(150); }
    scores(bj);
    if (bj.phase === 'play') {
      if (line !== 'Another card… or do you stand?' && shown.p === 2) say('Another card… or do you stand?');
    } else if (!shown.ended) {
      shown.ended = true;
      const b = q('.bj-banner');
      b.textContent = bj.watching && bj.result === 'win' ? bj.watching + ' ✓' : t(BANNER[bj.result]);
      b.className = `bj-banner ${bj.result === 'win' || bj.result === 'blackjack' ? 'good' : bj.result === 'push' ? 'meh' : 'bad'}`;
      chime(bj.result === 'win' || bj.result === 'blackjack');
      say(bj.phase === 'next' ? (bj.result === 'win' || bj.result === 'blackjack' ? "That one's yours. Don't get used to it." : "That one's mine. Next.") : LINES[bj.result]);
      await wait(700);
    }
    actions(bj);
  }

  function show() {
    open = true;
    el.classList.remove('asking');
    shown = null;
    line = '';
    el.classList.remove('hidden', 'off');
  }
  async function hide() {
    open = false;
    el.classList.add('off');
    await wait(380);
    if (!open) el.classList.add('hidden');
  }

  function update(state) {
    const bj = state?.bj || null;
    if (bj && JSON.stringify(bj) === JSON.stringify(latest) && bj.phase !== 'bet') return;
    watch.hidden = !bj?.watching;
    if (!bj?.watching || !latest?.watching) el.classList.remove('minimized');
    watch.textContent = t(el.classList.contains('minimized') ? 'Watch Blackjack' : 'Back to map');
    latest = bj;
    if (bj && !open) show();
    chain = chain.then(async () => {
      const cur = latest;
      if (!cur) { if (open) await hide(); return; }
      if (!open) show();
      await step(cur);
    }).catch((e) => console.error(e));
  }

  el.addEventListener('click', async (e) => {
    if (!latest || latest.watching) return;
    const chip = e.target.closest('[data-stake]');
    if (chip) {
      const id = chip.dataset.stake;
      if (chosen.has(id)) chosen.delete(id);
      else if (chosen.size < MAX_STAKE) chosen.add(id);
      if (latest) actions(latest);
      return;
    }
    const rs = e.target.closest('[data-res]');
    if (rs) {
      if (rs.disabled) return;
      chosenRes[rs.dataset.res] = Math.max(0, (chosenRes[rs.dataset.res] || 0) + Number(rs.dataset.d));
      if (latest) actions(latest);
      return;
    }
    const b = e.target.closest('[data-bj]');
    if (!b || b.disabled) return;
    el.querySelectorAll('.bj-actions button').forEach((x) => (x.disabled = true));
    const k = b.dataset.bj;
    const res = k === 'yes' || k === 'no' ? await send('bj:play', { yes: k === 'yes' })
      : k === 'bet' ? await send('bj:bet', { items: [...chosen], res: chosenRes })
      : await send(`bj:${k}`, {});
    if (k === 'bet' && !res?.error) { chosen = new Set(); chosenRes = {}; }
    if (res?.error) el.querySelectorAll('.bj-actions button').forEach((x) => (x.disabled = false));
  });
  onLang(() => { if (open && latest) { scores(latest); actions(latest); if (line) say(line); } });

  // GM: what he pays out and how many hands each player gets
  const cfg = document.createElement('div');
  cfg.className = 'bj-cfg hidden';
  document.body.appendChild(cfg);
  function configure(id) {
    const S = getState();
    const d = S?.tokens?.find((x) => x.id === id);
    if (!d) return;
    const r = d.bj || {};
    const cur = r.prize ? `${r.prize.src}:${r.prize.key}` : '';
    const group = (label, src, list) => `<optgroup label="${esc(t(label))}">${list
      .map((x) => `<option value="${src}:${esc(x.key)}" ${cur === `${src}:${x.key}` ? 'selected' : ''}>${esc(nm(x))}</option>`).join('')}</optgroup>`;
    const played = Object.keys(r.plays || {}).length;
    cfg.innerHTML = `<form class="bj-cfg-box">
      <h3>${t('El Tigre: prize and hands')}</h3>
      <label>${t('When a player wins')}<select name="prize"><option value="">${t('Double the stake')}</option>
        ${group('Gear', 'gear', GEAR)}${group('Artifacts', 'artifact', ARTIFACTS)}${group('Scrap', 'scrap', SCRAP)}</select></label>
      <label>${t('Hands per player (0 = no limit)')}<input name="limit" type="number" min="0" max="99" value="${r.limit ?? 1}"></label>
      <div class="bj-cfg-row">
        <button type="button" class="btn" data-cfg="shuffle" title="${esc(t('Deal to everyone again'))}">${t('Shuffle')}${played ? ` · ${t('{n} played', { n: played })}` : ''}</button>
        <span style="flex:1"></span>
        <button type="button" class="btn" data-cfg="cancel">${t('Cancel')}</button>
        <button class="btn primary">${t('Save')}</button>
      </div></form>`;
    cfg.classList.remove('hidden');
    cfg.querySelector('form').onsubmit = async (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      const res = await send('bj:config', { id, prize: f.get('prize'), limit: Number(f.get('limit')) });
      if (!res?.error) { toast('Saved.'); cfg.classList.add('hidden'); }
    };
    cfg.querySelector('[data-cfg=cancel]').onclick = () => cfg.classList.add('hidden');
    cfg.querySelector('[data-cfg=shuffle]').onclick = async () => {
      const res = await send('bj:reset', { id });
      if (!res?.error) { toast('Shuffle'); cfg.classList.add('hidden'); }
    };
  }
  cfg.addEventListener('click', (e) => { if (e.target === cfg) cfg.classList.add('hidden'); });

  return { update, configure, reset: (id) => send('bj:reset', { id }) };
}
