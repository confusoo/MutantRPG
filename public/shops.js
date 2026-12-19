// Shops of the Ark (and of any map whose props carry `shop: '<id>'`).
// A shop is only a window on the existing economy: it picks a subset of the
// goods in livro.js goods(a) and of the existing table operations (order,
// reforge, clinic, offer/trade). Prices, stock and the GM's confirmation stay
// exactly as in the Ações → Feira list. Shared by the server (which checks
// that an order made at a counter is for something that counter sells) and
// by the overlay (public/shop-ui.js).

// goods(a) keys by shelf. Anything not listed falls under 'outros'.
export const CATEGORIES = [
  ['comida', 'Mantimentos', ['water', 'grub', 'booze']],
  ['ferramentas', 'Ferramentas', ['toolbox', 'rope', 'hook', 'hoe', 'pot', 'lighter', 'scrapbino']],
  ['luz', 'Luz', ['torch', 'lamp', 'flashlight']],
  ['roupa', 'Roupa e abrigo', ['blanket', 'jacket', 'boots', 'tarp', 'suit']],
  ['bichos', 'Bichos', ['dog', 'mount', 'pig']],
  ['servicos', 'Serviços', ['guide', 'poet', 'medic', 'mechanic', 'guard']],
  ['reliquias', 'Relíquias', ['echo1', 'rift1', 'dawn1', 'trace1']],
];
export function categoryOf(key) {
  return CATEGORIES.find(([, , keys]) => keys.includes(key))?.[0] || 'outros';
}

// keeper.icon is a sprite id from public/sprites.js (tokens.js ICONS)
export const SHOPS = {
  feira: {
    name: 'Feira do Mercante',
    sign: 'TROCAS',
    keeper: { name: 'Mercante', icon: 'merchant', title: 'mascate da Arca' },
    goods: 'all',
    extras: ['trade'],
    accent: '#58cabb',
    greet: [
      'Chega mais! Tudo com garantia de “funcionava quando eu achei”.',
      'Bala na mão, mercadoria no saco. Simples assim.',
      'Hoje tem novidade… ou coisa velha que você ainda não viu.',
      'Não aceito fiado. Nem promessa. Nem promessa de fiado.',
      'Se quebrar no caminho, foi a Zona. Nunca o produto.',
    ],
    bye: 'Volta sempre. De preferência com balas.',
  },
  birita: {
    name: 'Bar da Brasa',
    sign: 'BIRITA',
    keeper: { name: 'Dona Brasa', icon: 'arkmutant', title: 'dona do balcão' },
    goods: ['booze', 'water', 'grub'],
    extras: [],
    accent: '#e3a03b',
    greet: [
      'Senta aí. A birita de hoje desce queimando, como deve ser.',
      'Paga uma dose e eu te conto o que ouvi atrás do balcão.',
      'Copo limpo é luxo. Copo cheio é serviço.',
      'Quem bebe calado escuta mais. Quem paga a rodada, escuta tudo.',
    ],
    bye: 'Cuidado com a escada. E com quem te seguir.',
    // buying booze here earns a rumour from the notice board's list
    rumourFor: 'booze',
  },
  oficina: {
    name: 'Oficina do Engenhoqueiro',
    sign: 'OFICINA',
    keeper: { name: 'Engenhoqueiro', icon: 'mechanic', title: 'mãos de graxa' },
    goods: ['toolbox', 'rope', 'hook', 'lighter', 'torch', 'lamp', 'flashlight', 'hoe', 'mechanic', 'echo1', 'rift1', 'dawn1', 'trace1'],
    extras: ['commission', 'reforge'],
    accent: '#ff8643',
    greet: [
      'Encosta aí. Se não tem conserto, tem gambiarra.',
      'Trouxe sucata? Sucata vira coisa. Coisa vira coisa melhor.',
      'Não mexe na bancada. Ela morde.',
      'Isso aqui ainda tem uns três dias de vida. Talvez quatro.',
    ],
    bye: 'Se explodir, não fui eu que montei.',
  },
  enfermaria: {
    name: 'Enfermaria',
    sign: 'CURA',
    keeper: { name: 'Médico', icon: 'medic', title: 'costura o que a Zona rasga' },
    goods: ['medic', 'blanket', 'suit'],
    extras: ['clinic'],
    accent: '#9fe0c9',
    greet: [
      'Senta. Onde dói? Não, não precisa mostrar tudo.',
      'Ferve a água, lava a mão, reza pro fio aguentar.',
      'Podridão a gente não cura. A gente adia.',
      'Já vi gente pior sair andando. Já vi gente melhor não sair.',
    ],
    bye: 'Troca o curativo amanhã. Se tiver amanhã.',
  },
  sucata: {
    name: 'Ferro-Velho do Ferrugem',
    sign: 'SUCATA',
    keeper: { name: 'Ferrugem', icon: 'gearhead', title: 'garimpeiro de lixo' },
    goods: ['scrapbino', 'boots', 'jacket', 'blanket', 'tarp', 'pot', 'rope', 'hook', 'lighter', 'torch'],
    extras: ['trade'],
    accent: '#c18948',
    greet: [
      'Tudo usado, tudo testado. Pelo antigo dono, que não reclamou.',
      'Lixo de um é tesouro de outro. Eu sou o outro.',
      'Tem coisa aqui que nem eu sei o que é. Por isso é barato.',
      'Mexe à vontade. Se cortar, é tétano de brinde.',
    ],
    bye: 'Achou sucata boa? Sabe onde me achar.',
  },
  agua: {
    name: 'Bica da Tia Cacimba',
    sign: 'ÁGUA',
    keeper: { name: 'Tia Cacimba', icon: 'trader', title: 'guardiã da bica' },
    goods: ['water'],
    extras: [],
    accent: '#41d6cf',
    greet: [
      'Água fervida, coada no pano e benzida. Sem gosto de ferrugem. Quase.',
      'Um gole de graça pra provar. O segundo é pago.',
      'Quem controla a água controla a Arca. Eu só cobro o balde.',
    ],
    bye: 'Não desperdiça. A Zona tem sede.',
  },
};

export const shopIds = Object.keys(SHOPS);

// does this shop sell that goods(a) key?
export function sells(shopId, key) {
  const shop = SHOPS[shopId];
  if (!shop) return false;
  return shop.goods === 'all' || shop.goods.includes(key);
}

// the goods(a) entries a shop shows, in its own order
export function shopGoods(shopId, all) {
  const shop = SHOPS[shopId];
  if (!shop) return [];
  if (shop.goods === 'all') return all;
  return shop.goods.map((k) => all.find((g) => g.key === k)).filter(Boolean);
}
