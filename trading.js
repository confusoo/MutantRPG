import { nextRelic } from './public/relics.js';
import { goods, resources } from './public/livro.js';
import { RES, COMMISSIONS, sanitizeItem } from './items.js';
import { id, num, fail, text, change, take, getItem, give, teachable } from './mesa-core.js';
function part(offer, s) {
  const res = Object.fromEntries(RES.map((k) => [k, num(offer?.res?.[k] || 0, 0, s.res[k])]));
  const item = offer?.item ? getItem(s, offer.item) : null;
  return {
    res,
    item: item?.id || '',
    title: item?.understood ? item.pt || item.name : item ? 'Objeto desconhecido' : '',
    condition: item ? JSON.stringify([item.id, item.bonus, item.prot, item.doses, item.spent]) : '',
  };
}
function report(x) {
  return (
    [x.title, ...RES.filter((k) => x.res[k]).map((k) => x.res[k] + ' ' + resources[k])]
      .filter(Boolean)
      .join(', ') || 'favor'
  );
}
function pay(r, key, n) {
  const s = r.sheets[key];
  change(s, 'bullets', -n);
}
export function commerce(r, p, z) {
  const m = r.table,
    a = r.campaign.ark,
    who = p.id,
    s = r.sheets[who],
    gs = goods(a);
  const home = ['ark', 'home'].includes(r.campaign.phase);
  const product = gs.find((g) => g.key === z.key);
  if (z.op === 'reforge' || z.op === 'commission') {
    fail(s && home && !m.fight && !m.jobs[who], 'Volte à Arca e termine a ação.');
    const crafting = z.op === 'commission';
    const item = crafting ? null : getItem(s, z.item);
    const next = crafting ? COMMISSIONS.find(x => x.key === z.key) : nextRelic(item);
    fail(next && (crafting || (item.understood && !item.spent && item.src === 'gear')), 'Peça indisponível.');
    const [parts, currency] = next.price;
    fail(Array.isArray(z.scrap), 'Selecione as sucatas.');
    const ids = new Set(z.scrap);
    fail(ids.size === parts && z.scrap.length === parts, 'Escolha exatamente ' + parts + ' sucatas.');
    for (const k of ids) {
      const part = getItem(s, k);
      fail(part.kind === 'scrap' && !part.slot && !part.spent, 'Sucata indisponível.');
    }
    fail(
      !Object.values(m.offers).some((o) =>
        [o.from?.item, o.to?.item].some((k) => (item && k === item.id) || ids.has(k)),
      ),
      'Conclua a troca antes de usar a bancada.',
    );
    change(s, 'bullets', -currency);
    for (const k of ids) take(s, k);
    if (crafting) {
      const made = sanitizeItem({ ...next.item, key: next.key, src: 'craft', pt: next.pt, name: next.name }, id());
      made.maker = 'Engenhoqueiro da Arca';
      give(s, made);
      return made.maker + ' fabricou ' + made.pt + ' • −' + parts + ' sucata(s), −' + currency + ' bala(s)';
    }
    const upgraded = sanitizeItem({ ...next, slot: item.slot, upgrades: next.tier }, item.id);
    // Keep wear on the new tier; repair still belongs to the Gearhead.
    upgraded.bonus = Math.max(0, upgraded.bonusMax - (item.bonusMax - item.bonus));
    upgraded.prot = Math.max(0, upgraded.protMax - (item.protMax - item.prot));
    s.items[s.items.indexOf(item)] = upgraded;
    return item.pt + ' → ' + next.pt + ' · ' + next.note;
  }
  if (z.op === 'price') {
    fail(p.isGM && product);
    m.stock[z.key] = { price: num(z.price, 1, 999), left: num(z.left), vendor: text(z.vendor || 'Arca', 35) };
    return 'Oferta atualizada • ' + product.name;
  }
  if (z.op === 'order' || z.op === 'answer') {
    if (z.op === 'order') {
      fail(s && product && home, 'Volte à Arca.');
      const stock = m.stock[z.key],
        lots = num(z.lots || 1, 1, 25);
      fail(
        !product.requires || a.projects.some((x) => x.done && x.name === product.requires),
        'Falta projeto.',
      );
      if (z.key === 'flashlight')
        fail(
          s.items.some((i) => i.key === 'battery'),
          'Precisa de bateria.',
        );
      const price = (stock?.price || product.cost) * lots;
      fail(price === z.cost && s.res.bullets >= price, 'Saldo insuficiente ou preço alterado.');
      fail((stock?.left ?? Infinity) >= lots, 'Sem estoque.');
      const order = {
        id: id(),
        key: z.key,
        who,
        lots,
        price,
        n: product.n * lots,
        note: text(z.note),
        vendor: stock?.vendor || 'Arca',
      };
      if (!stock || order.note || product.note.startsWith('serviço')) {
        fail(!m.orders[who], 'Você já tem uma proposta aguardando decisão.');
        m.orders[who] = order;
        return 'Proposta enviada ao Mestre • ' + product.name;
      }
      return sell(order);
    }
    const order = m.orders[z.who];
    fail(p.isGM && order && order.id === z.id);
    delete m.orders[z.who];
    if (!z.accept) return 'Proposta recusada';
    fail(home);
    return sell(order);
  }
  function sell(o) {
    const g = gs.find((x) => x.key === o.key),
      buyer = r.sheets[o.who],
      stock = m.stock[o.key];
    fail(buyer && g.n * o.lots === o.n, 'O lote mudou. Faça uma nova proposta.');
    if (g.requires) fail(a.projects.some((x) => x.done && x.name === g.requires));
    if (g.key === 'flashlight') fail(buyer.items.some((i) => i.key === 'battery'));
    if (stock) {
      fail(stock.left >= o.lots, 'Estoque esgotado.');
      stock.left -= o.lots;
    }
    pay(r, o.who, o.price);
    if (RES.includes(g.key)) change(buyer, g.key, o.n);
    else if (g.note.startsWith('serviço')) (buyer.services ??= []).push(g.name + ' × ' + o.n);
    else
      for (let j = 0; j < o.n; j++)
        give(
          buyer,
          sanitizeItem(
            {
              ...g,
              pt: g.name,
              kind: g.kind || 'gear',
              prot: g.key === 'suit' ? 3 : g.prot || 0,
              notePt: g.note,
              oneUse: g.key === 'torch',
            },
            id(),
          ),
        );
    return (
      buyer.name +
      ' • ' +
      o.n +
      ' × ' +
      g.name +
      ' de ' +
      o.vendor +
      ' por ' +
      o.price +
      ' bala(s)' +
      (o.note ? ' • ' + o.note : '')
    );
  }
  fail(s && !m.fight, 'Conclua o conflito primeiro.');
  if (z.op === 'offer') {
    fail(Object.hasOwn(r.sheets, z.to));
    const other = r.sheets[z.to];
    fail(other && z.to !== who && !m.jobs[z.to] && !m.jobs[who]);
    const from = part(z.from, s),
      to = part(z.want, other);
    fail(from.item || to.item || RES.some((k) => from.res[k] || to.res[k]), 'Inclua algo na troca.');
    const old = m.offers[z.to];
    fail(!old || old.fromId === who, 'Este jogador já recebeu outra oferta.');
    if (z.counter) {
      fail(m.offers[who]?.id === z.counter && m.offers[who].fromId === z.to);
      delete m.offers[who];
    }
    m.offers[z.to] = { id: id(), fromId: who, toId: z.to, from, to, note: text(z.note) };
    return 'Proposta para ' + other.name;
  }
  if (z.op === 'trade') {
    const o = m.offers[z.to];
    fail(o && o.id === z.id && [o.fromId, o.toId].includes(who), 'Proposta expirada.');
    delete m.offers[z.to];
    if (!z.accept) return 'Troca cancelada';
    fail(o.toId === who && !m.jobs[who] && !m.jobs[o.fromId]);
    const left = r.sheets[o.fromId];
    fail(
      left &&
        JSON.stringify(o.from) === JSON.stringify(part(o.from, left)) &&
        JSON.stringify(o.to) === JSON.stringify(part(o.to, s)),
      'Inventário alterado.',
    );
    const x = o.from.item && take(left, o.from.item),
      y = o.to.item && take(s, o.to.item);
    if (x) {
      teachable(x, who, a);
      give(s, x);
    }
    if (y) {
      teachable(y, o.fromId, a);
      give(left, y);
    }
    for (const k of RES) {
      const d = o.from.res[k] - o.to.res[k];
      change(s, k, d);
      change(left, k, -d);
    }
    return left.name + ' (' + report(o.from) + ') ⇄ ' + s.name + ' (' + report(o.to) + ')';
  }
  if (z.op === 'store') {
    fail(!m.jobs[who]);
    const k = z.where;
    fail(['home', 'shared', 'transport'].includes(k));
    fail(
      k === 'transport'
        ? Object.values(r.sheets).some((x) => x.items.some((i) => i.kind === 'vehicle' && !i.spent))
        : home,
      'Sem transporte ou fora da Arca.',
    );
    const bin = (m.lockers[k === 'home' ? who : k] ??= {
      res: { grub: 0, water: 0, booze: 0, bullets: 0 },
      items: [],
    });
    const [src, dest] = z.back ? [bin, s] : [s, bin];
    let label = '';
    if (z.item) {
      const i = take(src, z.item);
      teachable(i, who, a);
      give(dest, i);
      label = i.understood ? i.pt || i.name : 'Objeto desconhecido';
    } else {
      const n = num(z.n, 1);
      change(src, z.key, -n);
      change(dest, z.key, n);
      label = n + ' ' + resources[z.key];
    }
    return (z.back ? 'Retirou ' : 'Guardou ') + label;
  }
  fail(false);
}
