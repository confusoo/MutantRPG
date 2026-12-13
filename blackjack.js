// El Tigre (the Dealer): an NPC token (icon 'dealer') the GM drops on the map. When a
// player's token stands within one square of it, that player sits at his desk
// and he asks if they want to play. Yes: they put items from their bag on the
// table and he deals a hand of blackjack. Win: the stake comes back doubled, or
// with the prize the GM set on him. Lose: he keeps the stake. The GM also sets
// how many hands each player may play with him. All cards live on the server;
// the dealer's face-down card and the deck never reach the browser.
import { randomInt } from 'node:crypto';
import { GEAR, ARTIFACTS, SCRAP } from './items.js';
import { tokenOnMap } from './sectors.js';

export const SUITS = ['S', 'H', 'D', 'C'];
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const CATALOG = { gear: GEAR, artifact: ARTIFACTS, scrap: SCRAP };
export const MAX_STAKE = 5;
// resources on the table: water, grub and booze up to 4 each, bullets without limit.
// Any bullets in the stake and he plays best of three.
export const RES_CAP = { water: 4, grub: 4, booze: 4, bullets: Infinity };
const RES_PT = { water: 'água', grub: 'grude', booze: 'birita', bullets: 'balas' };
const resText = (res) => Object.entries(res || {}).filter(([, n]) => n > 0).map(([k, n]) => `${n} ${RES_PT[k]}`);
const stakeText = (items, res) => [...items.map((i) => i.pt || i.name), ...resText(res)].join(', ');
const MAX_ITEMS = 60;

// the GM's settings on one dealer token: prize (null = double the stake) and
// how many hands each player gets (0 = no limit)
export function dealerRules(d) {
  const r = (d.bj ||= {});
  r.limit ??= 1;
  r.prize ??= null;
  r.plays ??= {};
  return r;
}
export function prizeFrom(v) {
  const [src, key] = String(v || '').split(':');
  const it = CATALOG[src]?.find((x) => x.key === key);
  return it ? { src, key, name: it.name, pt: it.pt || it.name } : null;
}
export const handsLeft = (d, pid) => {
  const r = dealerRules(d);
  return r.limit ? Math.max(0, r.limit - (r.plays[pid] || 0)) : Infinity;
};

export function newDeck(rand = randomInt) {
  const deck = SUITS.flatMap((s) => RANKS.map((r) => ({ r, s })));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// best total: aces count 11 while that doesn't bust
export function handValue(cards) {
  let total = 0, aces = 0;
  for (const c of cards) {
    if (c.r === 'A') { aces++; total += 11; } else total += ['J', 'Q', 'K'].includes(c.r) ? 10 : Number(c.r);
  }
  while (total > 21 && aces) { total -= 10; aces--; }
  return total;
}
const natural = (cards) => cards.length === 2 && handValue(cards) === 21;

// a token is the Dealer if it wears his icon, or if the GM named it after him
// (an icon picked twice in the grid gets unpicked, leaving only the name)
const DEALER_NAME = /tigre|tiger|crupi[eê]|dealer|vinte-e-um|blackjack/i;
export function isDealer(tok) {
  if (tok.icon === 'dealer') return true;
  if (tok.owner || !DEALER_NAME.test(tok.label || '')) return false;
  if (!tok.icon && !tok.img) tok.icon = 'dealer'; // and from now on he looks the part
  return true;
}

// squares between two tokens, counting diagonals (0 = touching... overlapping)
export function gap(a, b) {
  const dx = Math.max(0, a.x - (b.x + b.size - 1), b.x - (a.x + a.size - 1));
  const dy = Math.max(0, a.y - (b.y + b.size - 1), b.y - (a.y + a.size - 1));
  return Math.max(dx, dy);
}

// ---- one hand of blackjack, as plain state changes (tested on its own) ----
export function deal(rand = randomInt) {
  const deck = newDeck(rand);
  const g = { deck, p: [deck.pop()], d: [deck.pop()], phase: 'play', result: null };
  g.p.push(deck.pop());
  g.d.push(deck.pop());
  if (natural(g.p) || natural(g.d)) settle(g);
  return g;
}
export function hit(g) {
  if (g.phase !== 'play') return g;
  g.p.push(g.deck.pop());
  const v = handValue(g.p);
  if (v > 21) { g.phase = 'done'; g.result = 'bust'; } else if (v === 21) stand(g);
  return g;
}
export function stand(g) {
  if (g.phase !== 'play') return g;
  // the dealer draws to 17 and stands on every 17
  while (handValue(g.d) < 17) g.d.push(g.deck.pop());
  return settle(g);
}
function settle(g) {
  const p = handValue(g.p), d = handValue(g.d);
  if (natural(g.p) && !natural(g.d)) g.result = 'blackjack';
  else if (natural(g.d) && !natural(g.p)) g.result = 'lose';
  else if (d > 21 || p > d) g.result = 'win';
  else if (p === d) g.result = 'push';
  else g.result = 'lose';
  g.phase = 'done';
  return g;
}

// what one player is allowed to see of their own game
export function bjView(room, p) {
  const g = room.bj?.[p.id];
  if (!g) return null;
  const d = room.tokens[g.dealer];
  const rules = d ? dealerRules(d) : { prize: null };
  const left = d ? handsLeft(d, p.id) : 0;
  const base = { id: g.id, dealer: g.dealer, phase: g.phase, prize: rules.prize, left: left === Infinity ? null : left, stake: g.stake || [], stakeRes: g.stakeRes || {}, won: g.won || [], wonRes: g.wonRes || {}, bo3: g.bo3 || null, match: g.match || null };
  if (g.phase === 'ask' || g.phase === 'bet') return { ...base, p: [], d: [], pv: 0, dv: 0, result: null };
  const hide = g.phase === 'play';
  return {
    ...base,
    result: g.result,
    p: g.p,
    d: hide ? [g.d[0], { hidden: true }] : g.d,
    pv: handValue(g.p),
    dv: hide ? handValue([g.d[0]]) : handValue(g.d),
  };
}

export function registerBlackjack(on, { broadcast, addLog, uid, giveLoot }) {
  const nameOf = (room, pid) => room.players[pid]?.name || '?';
  const log = (room, text, pid, extra = {}) => addLog(room, { type: 'system', text, args: { name: nameOf(room, pid), ...extra } });

  // walking up to him: he asks first, and deals only once a stake is on the table
  function ask(room, pid, dealer) {
    room.bj ||= {};
    room.bj[pid] = { id: uid(), dealer: dealer.id, phase: 'ask', stake: [] };
  }

  // after a move: anyone whose token now stands next to a dealer is asked to play.
  // Saying no (or running out of hands) holds until they walk away from him.
  function onMove(room, tok) {
    const pid = tok.owner;
    if (!pid || !room.sheets[pid]) return;
    for (const d of Object.values(room.tokens)) {
      if (!isDealer(d) || d.hidden || d.id === tok.id || !tokenOnMap(room, d)) continue;
      const near = gap(tok, d) <= 1;
      if (!near) { if (d.asked) delete d.asked[pid]; continue; }
      if (room.bj?.[pid] || d.asked?.[pid]) continue;
      (d.asked ||= {})[pid] = true;
      return ask(room, pid, d);
    }
  }

  // a hand that ended: log it and settle the stake
  function finish(room, pid) {
    const g = room.bj[pid];
    if (!g || g.phase === 'play' || g.paid) return;
    if (g.logged !== g.result) {
      g.logged = g.result;
      const text = { blackjack: '🃏 Blackjack! {name} beat El Tigre.', win: '🃏 {name} beat El Tigre.', push: '🃏 {name} tied with El Tigre.', lose: '🃏 El Tigre beat {name}.', bust: '🃏 {name} went bust.' }[g.result];
      log(room, text, pid);
    }
    if (g.result === 'push') return; // the stake stays on the table for the re-deal
    const handWon = g.result === 'win' || g.result === 'blackjack';
    if (g.bo3 && !g.bo3.counted) {
      g.bo3.counted = true;
      g.bo3[handWon ? 'p' : 'd']++;
      if (g.bo3.p < 2 && g.bo3.d < 2) { g.phase = 'next'; return; } // on to the next hand
    }
    g.paid = true;
    const won = g.bo3 ? g.bo3.p >= 2 : handWon;
    g.match = won ? 'win' : 'lose';
    const sheet = room.sheets[pid];
    const d = room.tokens[g.dealer];
    if (!won) return; // he keeps the stake
    // the stake comes back, and on top of it: twice the resources, plus a copy of
    // each item or the GM's prize
    for (const it of g.stake) sheet?.items.push(it);
    g.wonRes = {};
    for (const [k, n] of Object.entries(g.stakeRes || {})) if (n > 0 && sheet) {
      sheet.res[k] = Math.min(999, (sheet.res[k] || 0) + 2 * n);
      g.wonRes[k] = n;
    }
    const prize = d && dealerRules(d).prize;
    if (prize) {
      const res = giveLoot(room, pid, prize.src, prize.key);
      g.won = res?.item ? [res.item.understood === false && room.table?.book ? { name: 'Unknown artifact', pt: 'Artefato misterioso' } : res.item] : [];
    } else {
      g.won = g.stake.map((it) => ({ ...structuredClone(it), id: uid() }));
      for (const it of g.won) if (sheet && sheet.items.length < MAX_ITEMS) sheet.items.push(it);
    }
    log(room, '🃏 El Tigre pays {name}: {items}.', pid, { items: stakeText(g.won, g.wonRes) });
  }

  const mine = (room, p) => room.bj?.[p.id] || null;

  on('bj:hit', {}, (room, p) => {
    const g = mine(room, p);
    if (!g || g.phase !== 'play') return { error: 'No hand to play.' };
    hit(g);
    finish(room, p.id);
    broadcast(room);
  });
  on('bj:stand', {}, (room, p) => {
    const g = mine(room, p);
    if (!g || g.phase !== 'play') return { error: 'No hand to play.' };
    stand(g);
    finish(room, p.id);
    broadcast(room);
  });
  // a tie: the dealer shuffles and deals again
  on('bj:again', {}, (room, p) => {
    const g = mine(room, p);
    if (!g || (g.result !== 'push' && g.phase !== 'next')) return { error: 'No hand to play.' };
    Object.assign(g, deal(), { id: uid(), logged: null });
    if (g.bo3) { g.bo3.counted = false; g.bo3.round++; }
    finish(room, p.id);
    broadcast(room);
  });
  // the answer to his question: no, or yes and then which items to stake
  on('bj:play', {}, (room, p, { yes }) => {
    const g = mine(room, p);
    if (!g || g.phase !== 'ask') return { error: 'No hand to play.' };
    const d = room.tokens[g.dealer];
    if (!yes || !d) { delete room.bj[p.id]; broadcast(room); return; }
    if (!handsLeft(d, p.id)) return { error: 'El Tigre won\'t deal to you again.' };
    g.phase = 'bet';
    broadcast(room);
  });
  on('bj:bet', {}, (room, p, { items, res }) => {
    const g = mine(room, p);
    const sheet = room.sheets[p.id];
    const d = g && room.tokens[g.dealer];
    if (!g || g.phase !== 'bet' || !sheet || !d) return { error: 'No hand to play.' };
    if (!handsLeft(d, p.id)) return { error: 'El Tigre won\'t deal to you again.' };
    const ids = [...new Set(Array.isArray(items) ? items.map(String) : [])];
    const stakeRes = {};
    for (const [k, cap] of Object.entries(RES_CAP)) {
      const n = Math.floor(Number(res?.[k]) || 0);
      if (n < 0) return { error: 'Put at least one item on the table.' };
      if (n > cap) return { error: 'At most {n} of each.', args: { n: cap } };
      if (n > (sheet.res?.[k] || 0)) return { error: 'You do not have that much.' };
      if (n) stakeRes[k] = n;
    }
    if (!ids.length && !Object.keys(stakeRes).length) return { error: 'Put at least one item on the table.' };
    if (ids.length > MAX_STAKE) return { error: 'At most {n} items.', args: { n: MAX_STAKE } };
    const stake = ids.map((id) => sheet.items.find((i) => i.id === id));
    if (stake.some((i) => !i)) return { error: 'Item not found.' };
    if (!dealerRules(d).prize && sheet.items.length + stake.length > MAX_ITEMS) return { error: 'Inventory is full.' };
    sheet.items = sheet.items.filter((i) => !ids.includes(i.id));
    for (const i of stake) i.slot = '';
    for (const [k, n] of Object.entries(stakeRes)) sheet.res[k] -= n;
    const r = dealerRules(d);
    r.plays[p.id] = (r.plays[p.id] || 0) + 1;
    Object.assign(g, deal(), { id: uid(), stake, stakeRes, bo3: stakeRes.bullets ? { p: 0, d: 0, round: 1, counted: false } : null });
    log(room, '🃏 {name} bets {items} at El Tigre\'s table.', p.id, { items: stakeText(stake, stakeRes) });
    finish(room, p.id);
    broadcast(room);
  });
  // stand up: walking away mid-hand loses it (and the stake)
  on('bj:leave', {}, (room, p) => {
    const g = mine(room, p);
    if (!g) return;
    if (g.phase === 'play' || g.phase === 'next') {
      g.phase = 'done'; g.result = 'lose';
      if (g.bo3) Object.assign(g.bo3, { d: 2, counted: true }); // walking out forfeits the match
      finish(room, p.id);
    }
    delete room.bj[p.id];
    broadcast(room);
  });
  // GM: the prize he offers and how many hands each player gets
  on('bj:config', { gm: true }, (room, _p, { id, prize, limit }) => {
    const d = room.tokens[id];
    if (!d || !isDealer(d)) return { error: 'Not a dealer.' };
    const r = dealerRules(d);
    if (prize !== undefined) {
      r.prize = prize ? prizeFrom(prize) : null;
      if (prize && !r.prize) return { error: 'Unknown item.' };
    }
    if (limit !== undefined) r.limit = Math.max(0, Math.min(99, Math.floor(Number(limit)) || 0));
    broadcast(room);
  });
  // GM: the dealer shuffles up and deals to everybody again
  on('bj:reset', { gm: true }, (room, _p, { id }) => {
    const d = room.tokens[id];
    if (!d || !isDealer(d)) return { error: 'Not a dealer.' };
    dealerRules(d).plays = {};
    d.asked = {};
    broadcast(room);
  });

  return { onMove };
}
