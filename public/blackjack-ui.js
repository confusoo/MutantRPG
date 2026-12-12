// The Dealer's desk: a full-screen scene that opens when your token walks up to
// the Dealer. He rises behind his desk, shuffles and deals; you hit or stand.
// The server holds the cards; this file only animates what it is told.
import { t, addPT, onLang } from './i18n.js';
import { FRAMES, HAND, paint } from './dealer-art.js';

addPT({
  'The Dealer': 'O Crupiê', 'The Dealer (blackjack)': 'O Crupiê (vinte-e-um)', You: 'Você',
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
  "🃏 {name} sits at the Dealer's desk.": '🃏 {name} senta na mesa do Crupiê.',
  '🃏 Blackjack! {name} beat the Dealer.': '🃏 Vinte-e-um! {name} venceu o Crupiê.',
  '🃏 {name} beat the Dealer.': '🃏 {name} venceu o Crupiê.', '🃏 {name} tied with the Dealer.': '🃏 {name} empatou com o Crupiê.',
  '🃏 The Dealer beat {name}.': '🃏 O Crupiê venceu {name}.', '🃏 {name} went bust.': '🃏 {name} estourou.',
});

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

export function initBlackjack({ $, send, toast, getState }) {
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
      <div class="bj-dealer"><canvas class="bj-sprite"></canvas></div>
      <div class="bj-desk">
        <canvas class="bj-hand l"></canvas><canvas class="bj-hand r"></canvas>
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
  const sprite = q('.bj-sprite');
  paint(sprite, FRAMES.idle);
  paint(q('.bj-hand.l'), HAND);
  paint(q('.bj-hand.r'), HAND);

  let shown = null; // what the screen shows now: { id, p, d, hole }
  let latest = null;
  let chain = Promise.resolve();
  let open = false;
  let line = '';

  // the dealer blinks and glances now and then
  let idleTimer = null;
  function idle() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      if (!open) return;
      const f = Math.random() < 0.7 ? FRAMES.blink : FRAMES.glance;
      paint(sprite, f);
      setTimeout(() => { paint(sprite, FRAMES.idle); idle(); }, f === FRAMES.blink ? 140 : 900);
    }, 1800 + Math.random() * 2600);
  }

  function say(text) {
    line = text;
    const p = q('.bj-bubble p');
    p.textContent = '';
    q('.bj-name').textContent = t('The Dealer');
    const full = t(text);
    let i = 0;
    clearInterval(say.timer);
    say.timer = setInterval(() => {
      p.textContent = full.slice(0, ++i);
      if (i >= full.length) clearInterval(say.timer);
    }, 22);
  }

  function scores(bj) {
    q('.bj-score.red small').textContent = t('The Dealer');
    q('.bj-score.blue small').textContent = t('You');
    q('[data-v=d]').textContent = shown?.d ? (bj.d.slice(0, shown.d).some((c) => c.hidden) ? `${bj.dv}+?` : bj.dv) : 0;
    q('[data-v=p]').textContent = shown?.p ? bj.pv : 0;
  }

  // fly one card from the deck into its row
  async function dealCard(row, card, { face = true } = {}) {
    const hand = q('.bj-hand.r');
    hand.classList.add('deal');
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
    hand.classList.remove('deal');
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

  function actions(bj) {
    const a = q('.bj-actions');
    if (bj.phase === 'play') {
      a.innerHTML = `<button class="bj-btn blue" data-bj="hit">${t('Hit')}</button><button class="bj-btn red" data-bj="stand">${t('Stand')}</button>
        <button class="bj-link" data-bj="leave">${t('Stand up (lose the hand)')}</button>`;
    } else if (bj.phase === 'choose') {
      a.innerHTML = `<p class="bj-pick">${t('Pick your prize')}</p>
        <button class="bj-btn red big" data-prize="weapon"><em>⚔</em>${t('Weapons')}<small>${t('A weapon from the Zone')}</small></button>
        <button class="bj-btn blue big" data-prize="artifact"><em>☢</em>${t('Artifacts')}<small>${t('Something from the Old Age')}</small></button>
        <button class="bj-btn gold big" data-prize="random"><em>?</em>${t('Random item')}<small>${t('Whatever is in the sack')}</small></button>`;
    } else if (bj.result === 'push') {
      a.innerHTML = `<button class="bj-btn blue" data-bj="again">${t('Deal again')}</button>`;
    } else {
      a.innerHTML = `<button class="bj-btn red" data-bj="leave">${t('Stand up')}</button>`;
    }
  }

  const BANNER = { blackjack: 'BLACKJACK!', win: 'YOU WIN!', bust: 'BUST!', lose: 'HOUSE WINS', push: 'PUSH' };
  const LINES = {
    blackjack: "Twenty-one on the deal?! Pick, quick, before I change my mind.", win: 'Hmph. You win. Pick your prize.',
    bust: 'Over 21. The Zone always collects.', lose: "House wins. Come back when you're luckier.", push: 'A tie. Nobody leaves on a tie. Again.',
  };

  async function step(bj) {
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
      } else say('Cards are cards. Even after the end of the world.');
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
      b.textContent = t(BANNER[bj.result]);
      b.className = `bj-banner ${bj.phase === 'choose' ? 'good' : bj.result === 'push' ? 'meh' : 'bad'}`;
      chime(bj.phase === 'choose');
      say(LINES[bj.result]);
      await wait(700);
    }
    actions(bj);
  }

  function show() {
    open = true;
    shown = null;
    line = '';
    el.classList.remove('hidden', 'off');
    paint(sprite, FRAMES.idle);
    idle();
  }
  async function hide() {
    open = false;
    clearTimeout(idleTimer);
    el.classList.add('off');
    await wait(380);
    if (!open) el.classList.add('hidden');
  }

  function update(state) {
    const bj = state?.bj || null;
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
    const b = e.target.closest('[data-bj], [data-prize]');
    if (!b || b.disabled) return;
    el.querySelectorAll('.bj-actions button').forEach((x) => (x.disabled = true));
    const res = b.dataset.prize ? await send('bj:choose', { prize: b.dataset.prize }) : await send(`bj:${b.dataset.bj}`, {});
    if (res?.error) el.querySelectorAll('.bj-actions button').forEach((x) => (x.disabled = false));
  });
  onLang(() => { if (open && latest) { scores(latest); actions(latest); if (line) say(line); } });

  return { update, reset: (id) => send('bj:reset', { id }) };
}
