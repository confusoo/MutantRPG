// Items tab: inventory, the Gearhead's workbench, the GM's loot table and the
// "you found something" reveal.
import { GEAR, RECIPES, ARTIFACTS, SCRAP, RES, SLOTS, slotFits, load } from '/shared/items.js';
import { itemIconSvg } from './item-icons.js';
import { BARREL_SVG, spinReel } from './reel.js';
import { SKILLS, ATTRS } from '/shared/sheet.js';
import { t, getLang, addPT } from './i18n.js';

// Catalog names and notes are written in both languages in items.js; register the PT side.
{
  const pt = {};
  for (const x of [...GEAR, ...RECIPES, ...ARTIFACTS, ...SCRAP]) {
    if (x.pt) pt[x.name] = x.pt;
    if (x.item?.pt) pt[x.item.name] = x.item.pt;
    if (x.need && x.needPt) pt[x.need] = x.needPt;
  }
  addPT(pt);
}
// item notes
addPT({
  "+2 to Find the Path.": "+2 em Encontrar o Caminho.",
  "+3 Move under water. Protection 3 against Rot.": "+3 em Mover-se debaixo d’água. Proteção 3 contra Podridão.",
  "+3 to Find the Path.": "+3 em Encontrar o Caminho.",
  "+3 to Jury-rig, or +2 to Fight.": "+3 em Gambiarra, ou +2 em Lutar.",
  "+3 to Manipulate while playing.": "+3 em Manipular enquanto toca.",
  "A face and a name from the Old Age.": "Um rosto e um nome da Era Antiga.",
  "Also +2 to Intimidate.": "Também +2 para intimidar.",
  "Also +3 to Find the Path.": "Também +3 em Encontrar o Caminho.",
  "Ask the GM.": "Pergunte ao Mestre.",
  "Blast 9. Thrown with Shoot.": "Explosão 9. Arremessada com Atirar.",
  "Blast. Thrown once, then it is gone.": "Explosão. Arremessa uma vez e acabou.",
  "Burns booze or runs on a battery. Light out to Short range.": "Queima birita ou funciona com bateria. Ilumina até o alcance Curto.",
  "Carries five mutants on water.": "Leva cinco mutantes na água.",
  "Carries one.": "Leva um.",
  "Does not count as an item while worn.": "Não conta como item enquanto está vestido.",
  "Drinks one dose of booze a day and gives power.": "Bebe uma dose de birita por dia e dá energia.",
  "Five mutants. Needs fuel.": "Cinco mutantes. Precisa de combustível.",
  "Floats where the wind goes.": "Flutua para onde o vento for.",
  "Four mutants. +2 Move when fleeing on water.": "Quatro mutantes. +2 em Mover-se ao fugir pela água.",
  "Fuel. Or a bomb: Force, Short range, blast 6.": "Combustível. Ou uma bomba: Forçar, alcance Curto, explosão 6.",
  "Full auto.": "Rajada automática.",
  "Hauls cargo. Someone has to pull it.": "Carrega carga. Alguém tem que puxar.",
  "Heals all trauma, even permanent harm.": "Cura todo trauma, até dano permanente.",
  "Heard across the whole sector.": "Dá para ouvir no setor inteiro.",
  "Keeps the cold out for one night.": "Protege do frio por uma noite.",
  "Lets the whole group slip out of a conflict.": "Deixa o grupo todo escapar de um conflito.",
  "Light out to Near range.": "Ilumina até o alcance Próximo.",
  "Light out to Short range. Needs a battery.": "Ilumina até o alcance Curto. Precisa de bateria.",
  "Lights up the sky for the whole sector.": "Ilumina o céu do setor inteiro.",
  "Needs fuel and a Jury-rig roll to run. Carries four.": "Precisa de combustível e de uma rolagem de Gambiarra para andar. Leva quatro.",
  "Needs fuel. Loud.": "Precisa de combustível. Barulhenta.",
  "Needs power. Holds pictures from the Old Age.": "Precisa de energia. Guarda imagens da Era Antiga.",
  "Needs power. Plays music from the Old Age.": "Precisa de energia. Toca música da Era Antiga.",
  "One dose of booze per attack.": "Uma dose de birita por ataque.",
  "One hour of sleep on it heals all confusion.": "Uma hora de sono nele cura toda a confusão.",
  "Powers other artifacts.": "Dá energia a outros artefatos.",
  "Protection 3 against Rot from rain.": "Proteção 3 contra Podridão da chuva.",
  "Protection 3 against Rot.": "Proteção 3 contra Podridão.",
  "Protection 6 against Rot.": "Proteção 6 contra Podridão.",
  "Protects the head only.": "Protege só a cabeça.",
  "Someone from the Old Age wrote their life in it.": "Alguém da Era Antiga escreveu a vida nele.",
  "Too heavy to carry around.": "Pesado demais para carregar por aí.",
  "Two mutants. Needs fuel.": "Dois mutantes. Precisa de combustível.",
  "Two shots, then reload.": "Dois tiros, depois recarrega."
});
addPT({
  'Zone finds': 'Achados da Zona', '☢ Artifact D666': '☢ Artefato D666', '⚙ Scrap D66': '⚙ Sucata D66',
  'Give to': 'Entregar para', 'Or pick it yourself': 'Ou escolha você', 'Quick give': 'Entrega rápida',
  '+1 Grub': '+1 Rango', '+1 Water': '+1 Água', '+1 Bullets': '+1 Balas', '+1 Booze': '+1 Birita',
  'Switch entries off': 'Desligar itens da tabela',
  'Unticked entries never come up in a random roll. Useful when an artifact would break your story.': 'Itens desmarcados nunca saem na rolagem aleatória. Útil quando um artefato estragaria sua história.',
  'Add an item': 'Adicionar item', 'From the lists': 'Das listas', 'Or name your own': 'Ou dê um nome', 'e.g. Lucky rabbit foot': 'ex.: Pé de coelho da sorte',
  Add: 'Adicionar', "Gearhead's workbench": 'Bancada do Engenhoqueiro', Build: 'Construir', Tool: 'Ferramenta', 'Jury-rig it!': 'Fazer a gambiarra!',
  'Roll Wits + Jury-rig. One success builds it. Gadgets last for a single use unless you get a second success. Every extra success makes it better. Fail and the scrap is lost. You may push.':
    'Role Astúcia + Gambiarra. Um sucesso constrói. Engenhocas servem para um só uso, a não ser que você tire um segundo sucesso. Cada sucesso extra deixa melhor. Se falhar, perde a sucata. Dá para forçar.',
  grub: 'rango', water: 'água', bullets: 'balas', booze: 'birita', Grub: 'Rango', Water: 'Água', Bullets: 'Balas', Booze: 'Birita',
  'Load {used}/{max}': 'Carga {used}/{max}', 'Overloaded!': 'Sobrecarregado!',
  'No items yet. Find some in the Zone!': 'Nenhum item ainda. Vá achar na Zona!',
  'Unknown artifact': 'Artefato desconhecido', Broken: 'Quebrado', 'one use': 'uso único',
  '+{n} {skill}': '+{n} {skill}', 'Damage {n}': 'Dano {n}', 'Protection {n}': 'Proteção {n}', 'Doses {n}': 'Doses {n}',
  Heavy: 'Pesado', Light: 'Leve', Tiny: 'Minúsculo', 'Uses bullets': 'Usa balas', 'Jury-rig': 'Gambiarra',
  "Arm's length": 'Braço', Near: 'Próximo', Short: 'Curto', Long: 'Longo',
  tech: 'Tecnologia', culture: 'Cultura', war: 'Guerra', food: 'Comida',
  'Needs {type} {n} to understand': 'Precisa de {type} {n} para entender', 'No knowledge needed': 'Não precisa de conhecimento',
  'Ark: {bonus}': 'Arca: {bonus}', 'The Ark understands it.': 'A Arca entende isso.', "The Ark doesn't know this yet.": 'A Arca ainda não conhece isso.',
  Roll: 'Rolar', 'Armor roll': 'Rolar armadura', Use: 'Usar', 'Figure it out': 'Decifrar', 'Give to the Ark': 'Doar à Arca', Repair: 'Consertar',
  Upgrade: 'Melhorar', Drop: 'Largar', 'Give…': 'Dar para…', Edit: 'Editar', Understood: 'Entendido', Bonus: 'Bônus', Max: 'Máx.', Damage: 'Dano', Protection: 'Proteção', Doses: 'Doses', Save: 'Salvar',
  'Drop {item}?': 'Largar {item}?', 'Give {item} to the Ark? It is gone for good, and the Ark grows.': 'Doar {item} à Arca? Ele some para sempre e a Arca cresce.',
  'Artifacts found this session: {n}. The book suggests one or two.': 'Artefatos achados nesta sessão: {n}. O livro sugere um ou dois.', 'New session': 'Nova sessão',
  Reroll: 'Rolar de novo', 'Give it!': 'Entregar!', Discard: 'Descartar', 'Pick one…': 'Escolha um…', Artifacts: 'Artefatos', Scrap: 'Sucata',
  'Pick a player first.': 'Escolha um jogador primeiro.', 'Players need a sheet first.': 'Os jogadores precisam entrar primeiro.',
  'Scrap: you have {n}, it takes {c}.': 'Sucata: você tem {n}, precisa de {c}.', 'Gadget: one use unless you get a stunt.': 'Engenhoca: uso único, a não ser com um sucesso extra.',
  'Needs: {x}': 'Precisa: {x}', 'Bare hands': 'Mãos nuas', 'Only the Gearhead can jury-rig.': 'Só o Engenhoqueiro faz gambiarras.',
  '{name} is at the bench.': '{name} está na bancada.', 'Only the Gearhead can jury-rig. Pick the Gearhead role on the sheet.': 'Só o Engenhoqueiro faz gambiarras. Escolha esse papel na ficha.',
  'Not enough scrap.': 'Sucata insuficiente.', 'Build: {item}': 'Construir: {item}', 'Repair: {item}': 'Consertar: {item}', 'Upgrade: {item}': 'Melhorar: {item}', 'Figure out: {item}': 'Decifrar: {item}',
  'With {item}': 'Com {item}', Finish: 'Concluir', 'Push first if you want, then finish.': 'Force antes se quiser, depois conclua.',
  'You found something in the Zone…': 'Você achou algo na Zona…', 'Tap to open': 'Toque para abrir', 'Roll Comprehend': 'Rolar Compreender', 'Keep it': 'Guardar',
  'Nobody knows what this is. Roll Comprehend to figure it out, or bring it to someone who knows.': 'Ninguém sabe o que é isso. Role Compreender para descobrir, ou leve a quem saiba.',
  '{name} found something in the Zone!': '{name} achou algo na Zona!', '{name} found {item}!': '{name} achou {item}!',
  '{name} gave {item} to the Ark: {bonus}': '{name} doou {item} à Arca: {bonus}', 'Absorbs {n} damage': 'Absorve {n} de dano', 'protection −{n}': 'proteção −{n}',
  '{from} gave {item} to {to}.': '{from} deu {item} para {to}.', '{name} used {item}.': '{name} usou {item}.', '{name} used up {item}.': '{name} gastou {item}.',
  'Built {item}. It will hold for one use.': 'Construiu {item}. Vai aguentar um uso.', 'Built {item}, and it came out great (+{n}).': 'Construiu {item}, e ficou ótimo (+{n}).',
  'Built {item}. It will last.': 'Construiu {item}. Vai durar.', 'It blows up in your hands! The parts are lost.': 'Explodiu na sua mão! As peças se perderam.',
  'It falls apart. The parts are lost.': 'Desmontou. As peças se perderam.', '{item} is fixed.': '{item} está consertado.', '{item} is beyond saving. It is gone.': '{item} não tem salvação. Já era.',
  '{item} stays as it is, for good.': '{item} fica assim, para sempre.', 'The upgrade fails. The scrap is wasted.': 'A melhoria falhou. A sucata foi desperdiçada.',
  '{item} got better (+1).': '{item} ficou melhor (+1).', 'You figured out {item}!': 'Você decifrou {item}!', 'It is still a mystery.': 'Continua um mistério.', 'The parts are gone.': 'As peças sumiram.',
  'Item not found.': 'Item não encontrado.', 'Inventory is full.': 'Inventário cheio.', 'Every entry is switched off.': 'Todos os itens estão desligados.',
  'Nobody knows how to use that yet.': 'Ninguém sabe usar isso ainda.', 'It is empty.': 'Está vazio.', 'Only artifacts can go to the Ark.': 'Só artefatos vão para a Arca.',
  'No protection to roll.': 'Sem proteção para rolar.', 'Only scrap weapons and armor can be upgraded.': 'Só armas e armaduras de sucata podem ser melhoradas.',
  'This one cannot get any better.': 'Esse aí não melhora mais.', 'Nothing to repair.': 'Nada para consertar.', 'Nothing to figure out.': 'Nada para decifrar.',
  'Only the GM hands out artifacts.': 'Só o Mestre entrega artefatos.', 'Only the roller can do that.': 'Só quem rolou pode fazer isso.', 'Already done.': 'Já foi feito.',
  'Unknown recipe.': 'Receita desconhecida.', 'Only players with a sheet can do that.': 'Só jogadores com ficha podem fazer isso.', 'Unknown item.': 'Item desconhecido.',
  'Main hand': 'Mão principal', 'Off hand': 'Outra mão', Body: 'Corpo', Head: 'Cabeça', 'Take off': 'Tirar', 'Equip…': 'Equipar…',
  'That does not go there.': 'Isso não vai aí.',
  'Weapons and armor': 'Armas e armaduras', Gadgets: 'Engenhocas', 'Custom item': 'Item próprio',
});

export function initItems({ $, $$, esc, send, toast, showTab, getState, socket, loadPool }) {
  const S = () => getState();
  let who = null; // whose inventory we show
  let preview = null; // GM loot preview

  const L = (x) => (getLang() === 'pt' && x.pt ? x.pt : t(x.name));
  const nm = (i) => (i.understood === false ? t('Unknown artifact') : L(i));
  const teaser = (i) => (getLang() === 'pt' ? i.teaserPt || i.teaser : i.teaser);
  const note = (i) => (getLang() === 'pt' ? i.notePt || t(i.note) : i.note);
  const skillName = (k) => (k === 'jury' ? t('Jury-rig') : t(SKILLS.find(([s]) => s === k)?.[1] || ''));
  const SLOT_NAME = { main: 'Main hand', off: 'Off hand', body: 'Body', head: 'Head', tool: 'Tool' };
  const RANGE = { arm: "Arm's length", near: 'Near', short: 'Short', long: 'Long' };
  const KIND_ICON = { weapon: '⚔', armor: '🛡', gear: '🎒', artifact: '☢', scrap: '⚙', consumable: '💊', vehicle: '🛞', gadget: '🔧' };
  const devText = (b) => Object.entries(b || {}).map(([k, v]) => `${t(k)} +${v}`).join(', ');

  function chips(x, catalog) {
    const c = [];
    if (x.skill && (x.bonus || x.bonusMax)) c.push(t('+{n} {skill}', { n: catalog ? x.bonus : `${x.bonus}${x.bonusMax !== x.bonus ? '/' + x.bonusMax : ''}`, skill: skillName(x.skill) }));
    else if (!x.skill && x.bonus) c.push(`${t('Bonus')} +${x.bonus}`);
    if (x.dmg) c.push(t('Damage {n}', { n: x.dmg }));
    if (x.range) c.push(t(RANGE[x.range]));
    if (x.prot || x.protMax) c.push(t('Protection {n}', { n: catalog ? x.prot : `${x.prot}${x.protMax !== x.prot ? '/' + x.protMax : ''}` }));
    if (x.doses !== null && x.doses !== undefined) c.push(t('Doses {n}', { n: x.doses }));
    if (x.weight === 2) c.push(t('Heavy'));
    else if (x.weight === 0.5) c.push(t('Light'));
    else if (x.weight === 0) c.push(t('Tiny'));
    if (x.ammo) c.push(t('Uses bullets'));
    if (x.oneUse) c.push(t('one use'));
    if (!catalog && x.bonusMax > 0 && x.bonus === 0) c.push(`<b class="bad">${t('Broken')}</b>`);
    if (x.upgrades) c.push(`★${x.upgrades}`);
    return c.map((s) => `<span class="chip-s">${s.startsWith('<b') ? s : esc(s)}</span>`).join('');
  }

  // ---------- inventory ----------
  function pcs() { return S().players.filter((p) => !p.isGM && S().sheets[p.id]); }
  function canEdit() { return S().isGM || who === S().me; }

  // the buttons an item offers; the same list feeds the inventory cards and the backpack popup
  function actionsFor(i, owner) {
    const sheet = S().sheets[owner];
    if (!sheet || !(S().isGM || owner === S().me)) return [];
    const a = [];
    const gear = sheet.role === 'Gearhead';
    const others = pcs().filter((p) => p.id !== owner);
    if (i.understood && i.skill && (i.bonus > 0 || i.kind === 'weapon')) a.push(`<button class="btn" data-act="roll" title="${t('Roll')}">🎲 ${t('Roll')}</button>`);
    if (i.kind === 'armor' && i.prot > 0) a.push(`<button class="btn" data-act="armor">🛡 ${t('Armor roll')}</button>`);
    if (i.understood && (i.heal || (i.doses !== null && i.kind !== 'weapon'))) a.push(`<button class="btn" data-act="use">${t('Use')}</button>`);
    if (!i.understood) a.push(`<button class="btn primary" data-act="comprehend">🧠 ${t('Figure it out')}</button>`);
    if (i.src === 'artifact') a.push(`<button class="btn" data-act="donate">🏛 ${t('Give to the Ark')}</button>`);
    if (gear && (i.bonus < i.bonusMax || i.prot < i.protMax)) a.push(`<button class="btn" data-act="repair">🔧 ${t('Repair')}</button>`);
    if (
      gear &&
      ['weapon', 'armor'].includes(i.kind) &&
      i.src !== 'artifact' &&
      i.upgrades < 2 &&
      (!S().table.book || S().table.legacyUpgrade)
    )
      a.push(`<button class="btn" data-act="upgrade">⬆ ${t('Upgrade')}</button>`);
    const fits = SLOTS.filter((sl) => slotFits(i, sl));
    if (i.slot) a.push(`<button class="btn" data-act="unequip">${t('Take off')}</button>`);
    else if (fits.length) a.push(`<select data-act="equip"><option value="">${t('Equip…')}</option>${fits.map((sl) => `<option value="${sl}">${t(SLOT_NAME[sl])}</option>`).join('')}</select>`);
    if (others.length) a.push(`<select data-act="give"><option value="">${t('Give…')}</option>${others.map((p) => `<option value="${p.id}">${esc(S().sheets[p.id].name || p.name)}</option>`).join('')}</select>`);
    return a;
  }
  // run a button or select from actionsFor
  function doAction(act, owner, id, value) {
    const item = S().sheets[owner]?.items.find((i) => i.id === id);
    if (!item) return;
    if (S().table.book && ['comprehend', 'repair'].includes(act)) return $('#mv-bench').click();
    if (act === 'roll' && S().table.book && (S().table.fight || item.oneUse))
      return document.dispatchEvent(new CustomEvent('mesa:open', { detail: S().table.fight ? 'fight' : 'checks' }));
    if (act === 'roll') rollWith(item, null, nm(item), owner);
    if (act === 'armor') send('armor:roll', { playerId: owner, itemId: id, secret: $('#r-secret').checked });
    if (act === 'use') send('item:use', { playerId: owner, itemId: id });
    if (act === 'comprehend') rollWith(item, { type: 'comprehend', itemId: id }, t('Figure out: {item}', { item: nm(item) }), owner);
    if (act === 'donate' && confirm(t('Give {item} to the Ark? It is gone for good, and the Ark grows.', { item: L(item) }))) send('item:donate', { playerId: owner, itemId: id });
    if (act === 'repair') rollWith(item, { type: 'repair', itemId: id }, t('Repair: {item}', { item: nm(item) }), owner);
    if (act === 'upgrade') rollWith(item, { type: 'upgrade', itemId: id }, t('Upgrade: {item}', { item: nm(item) }), owner);
    if (act === 'drop' && confirm(t('Drop {item}?', { item: nm(item) }))) send('item:drop', { playerId: owner, itemId: id });
    if (act === 'unequip') send('item:equip', { playerId: owner, itemId: id, slot: '' });
    if (act === 'equip' && value) send('item:equip', { playerId: owner, itemId: id, slot: value });
    if (act === 'give' && value) send('item:give', { playerId: owner, itemId: id, to: value });
    return item;
  }

  function renderWho() {
    const list = pcs();
    if (!who || !S().sheets[who]) who = S().sheets[S().me] ? S().me : list[0]?.id || null;
    $('#it-who').innerHTML = list.map((p) => `<option value="${p.id}" ${p.id === who ? 'selected' : ''}>${esc(S().sheets[p.id].name || p.name)}${p.id === S().me ? ' ' + t('(you)') : ''}</option>`).join('');
  }

  function renderInventory() {
    $('#it-catalog').hidden = !S().isGM || !S().sheets[who];
    const sheet = S().sheets[who];
    if (!sheet) { $('#it-list').innerHTML = `<li class="muted">${t('Players need a sheet first.')}</li>`; $('#it-res').innerHTML = ''; $('#it-load').textContent = ''; return; }
    const ed = canEdit();
    const { used, max } = load(sheet);
    $('#it-load').innerHTML = `<span class="${used > max ? 'bad' : ''}">${esc(t('Load {used}/{max}', { used, max }))}${used > max ? ' · ' + t('Overloaded!') : ''}</span><span class="bar"><i style="width:${Math.min(100, max ? (used / max) * 100 : 100)}%"></i></span>`;
    $('#it-res').innerHTML = RES.map((k) => `<div class="res res-${k}"><span>${t(k[0].toUpperCase() + k.slice(1))}</span>
      <div class="step">${ed ? `<button data-res="${k}" data-v="-1">−</button>` : ''}<b>${sheet.res[k] || 0}</b>${ed ? `<button data-res="${k}" data-v="1">+</button>` : ''}</div></div>`).join('');
    const gear = sheet.role === 'Gearhead';
    const others = pcs().filter((p) => p.id !== who);
    $('#it-list').innerHTML = sheet.items.length ? sheet.items.map((i) => {
      const a = ed ? actionsFor(i, who) : [];
      const gmEdit = S().isGM ? `<details class="it-edit"><summary>${t('Edit')}</summary><div class="grid3">
        <label>${t('Bonus')}<input type="number" data-e="bonus" value="${i.bonus}" min="0" max="9"></label>
        <label>${t('Max')}<input type="number" data-e="bonusMax" value="${i.bonusMax}" min="0" max="9"></label>
        <label>${t('Damage')}<input type="number" data-e="dmg" value="${i.dmg}" min="0" max="9"></label>
        <label>${t('Protection')}<input type="number" data-e="prot" value="${i.prot}" min="0" max="12"></label>
        <label>${t('Max')}<input type="number" data-e="protMax" value="${i.protMax}" min="0" max="12"></label>
        <label>${t('Doses')}<input type="number" data-e="doses" value="${i.doses ?? ''}" min="0" max="99"></label></div>
        <label class="check"><input type="checkbox" data-e="understood" ${i.understood ? 'checked' : ''}> ${t('Understood')}</label>
        <button class="btn" data-act="save">${t('Save')}</button></details>` : '';
      return `<li class="it ${i.kind} ${i.understood ? '' : 'mystery'} ${i.bonusMax > 0 && i.bonus === 0 ? 'broken' : ''}" data-item="${i.id}">
        <div class="it-head"><span class="it-ic">${itemIconSvg(i, 34)}</span><b class="grow">${esc(nm(i))}${i.slot ? ` <small class="eq-tag">${t(SLOT_NAME[i.slot])}</small>` : ''}</b>${ed ? `<button class="btn ghost" data-act="drop" title="${t('Drop')}">✕</button>` : ''}</div>
        ${!i.understood && teaser(i) ? `<p class="teaser">“${esc(teaser(i))}”</p>` : ''}
        ${i.understood ? `<div class="chips">${i.kind === 'scrap' ? `<span class="chip-s">${t('Scrap')}</span>` : ''}${chips(i)}</div>` : ''}
        ${i.understood && note(i) ? `<p class="muted">${esc(note(i))}</p>` : ''}
        ${a.length ? `<div class="it-act">${a.join('')}</div>` : ''}${gmEdit}</li>`;
    }).join('') : `<li class="muted">${t('No items yet. Find some in the Zone!')}</li>`;
    $('.it-add').classList.toggle('hidden', !ed);
  }

  function catalogOptions(withArtifacts) {
    const g = (label, arr, src) => `<optgroup label="${esc(t(label))}">${arr.map((x) => `<option value="${src}:${x.key}">${esc(L(x))}</option>`).join('')}</optgroup>`;
    return `<option value="">—</option>` + g('Weapons and armor', GEAR, 'gear') + g('Scrap', SCRAP, 'scrap') + (withArtifacts ? g('Artifacts', ARTIFACTS, 'artifact') : '');
  }

  $('#it-catalog').onclick = () => document.dispatchEvent(new CustomEvent('cm:open', { detail: { who, add: true } }));
  $('#it-who').onchange = (e) => { who = e.target.value; renderAll(); };
  $('#it-res').addEventListener('click', (e) => {
    const k = e.target.dataset.res;
    if (!k) return;
    const sheet = S().sheets[who];
    send('res:set', { playerId: who, res: { [k]: Math.max(0, (sheet.res[k] || 0) + Number(e.target.dataset.v)) } });
  });
  $('#it-add').onclick = () => {
    const v = $('#it-cat').value, custom = $('#it-custom').value.trim();
    if (v) { const [src, key] = v.split(':'); send('item:add', { playerId: who, src, key }); }
    else if (custom) send('item:add', { playerId: who, item: { name: custom, kind: 'gear' } });
    $('#it-cat').value = ''; $('#it-custom').value = '';
  };

  function rollWith(item, job, label, owner = who) {
    const sheet = S().sheets[owner];
    const skill = job ? (job.type === 'comprehend' ? 'comprehend' : 'jury') : item.skill;
    const attr = skill === 'jury' ? 'wit' : SKILLS.find(([s]) => s === skill)?.[2] || 'str';
    const skillVal = skill === 'jury' ? (sheet.role === 'Gearhead' ? sheet.roleSkill.value : 0) : sheet.skills[skill] || 0;
    const tool = job && job.type !== 'comprehend' ? (job.tool ? sheet.items.find((i) => i.id === job.tool) : bestTool(sheet)) : item;
    loadPool({
      base: Math.max(0, sheet.attrs[attr] - sheet.dmg[attr]), skill: skillVal, gear: tool?.understood ? tool.bonus : 0, attr,
      label, itemId: tool && tool.bonus > 0 && tool.understood ? tool.id : null, job: job ? { ...job, tool: undefined } : null,
      tag: [tool && tool.bonus > 0 ? t('With {item}', { item: nm(tool) }) : '', label].filter(Boolean).join(' · '),
    });
  }
  const bestTool = (sheet) => sheet.items.filter((i) => i.skill === 'jury' && i.understood && i.bonus > 0).sort((a, b) => b.bonus - a.bonus)[0] || null;

  $('#it-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn || btn.tagName === 'SELECT') return;
    const id = e.target.closest('[data-item]')?.dataset.item;
    const act = btn.dataset.act;
    if (act === 'save') {
      const box = btn.closest('.it-edit');
      const patch = {};
      for (const el of $$('[data-e]', box)) patch[el.dataset.e] = el.type === 'checkbox' ? el.checked : el.value === '' ? null : Number(el.value);
      return send('item:update', { playerId: who, itemId: id, patch });
    }
    doAction(act, who, id);
  });
  $('#it-list').addEventListener('change', (e) => {
    const act = e.target.dataset.act;
    if (!['give', 'equip'].includes(act) || !e.target.value) return;
    doAction(act, who, e.target.closest('[data-item]').dataset.item, e.target.value);
  });

  // ---------- workbench ----------
  function renderBench() {
    const sheet = S().sheets[who];
    const sel = $('#bench-recipe');
    if (!sel.options.length) buildRecipes();
    const r = RECIPES.find((x) => x.key === sel.value) || RECIPES[0];
    const scrap = sheet ? sheet.items.filter((i) => i.kind === 'scrap').length : 0;
    const isGear = sheet?.role === 'Gearhead';
    $('.bench').classList.toggle('hidden', !isGear);
    $('#mv-bench').textContent = isGear ? 'Bancada e artefatos' : 'Equipamentos e artefatos';
    $('#bench-who').textContent = isGear ? t('{name} is at the bench.', { name: sheet.name }) : '';
    $('#bench-info').innerHTML = `<div class="chips">${chips({ ...r.item, doses: r.item.doses ?? null }, true)}</div>
      <p class="${scrap < r.cost ? 'bad' : 'muted'}">${esc(t('Scrap: you have {n}, it takes {c}.', { n: scrap, c: r.cost }))}</p>
      ${r.gadget ? `<p class="muted">${t('Gadget: one use unless you get a stunt.')}</p>` : ''}
      ${r.need ? `<p class="muted">${esc(t('Needs: {x}', { x: t(r.need) }))}</p>` : ''}`;
    const tools = sheet ? sheet.items.filter((i) => i.skill === 'jury' && i.understood) : [];
    const cur = $('#bench-tool').value;
    $('#bench-tool').innerHTML = `<option value="">${t('Bare hands')}</option>` + tools.map((i) => `<option value="${i.id}">${esc(nm(i))} (+${i.bonus})</option>`).join('');
    $('#bench-tool').value = tools.some((i) => i.id === cur) ? cur : tools.sort((a, b) => b.bonus - a.bonus)[0]?.id || '';
    $('#bench-go').disabled = !canEdit() || !isGear || scrap < r.cost;
  }
  function buildRecipes() {
    const cur = $('#bench-recipe').value;
    const g = (label, arr) => `<optgroup label="${esc(t(label))}">${arr.map((r) => `<option value="${r.key}">${esc(L(r))} · ⚙${r.cost}</option>`).join('')}</optgroup>`;
    $('#bench-recipe').innerHTML = g('Weapons and armor', RECIPES.filter((r) => !r.gadget)) + g('Gadgets', RECIPES.filter((r) => r.gadget));
    if (cur) $('#bench-recipe').value = cur;
  }
  $('#bench-recipe').onchange = renderBench;
  $('#bench-go').onclick = () => {
    const sheet = S().sheets[who];
    const r = RECIPES.find((x) => x.key === $('#bench-recipe').value);
    const tool = $('#bench-tool').value;
    const scrap = sheet.items.filter((i) => i.kind === 'scrap' && i.id !== tool).slice(0, r.cost).map((i) => i.id);
    if (scrap.length < r.cost) return toast('Not enough scrap.');
    rollWith(null, { type: 'craft', recipe: r.key, scrap, tool }, t('Build: {item}', { item: L(r) }));
  };

  // ---------- GM loot ----------
  function renderLoot() {
    $('[data-loot-roll="scrap"]').textContent = S().table?.book && !S().table.customScrap ? '⚙ Sucata D666' : '⚙ Scrap D66';
    if (!S().isGM) return;
    const loot = S().campaign.loot || { off: [], scrapOff: [], count: 0 };
    $('#loot-count').innerHTML = `${esc(t('Artifacts found this session: {n}. The book suggests one or two.', { n: loot.count }))} <button class="btn ghost" id="loot-reset">${t('New session')}</button>`;
    const list = pcs();
    const to = $('#loot-to').value;
    $('#loot-to').innerHTML = list.length ? list.map((p) => `<option value="${p.id}">${esc(S().sheets[p.id].name || p.name)}</option>`).join('') : `<option value="">${t('Players need a sheet first.')}</option>`;
    if (list.some((p) => p.id === to)) $('#loot-to').value = to;
    if (!$('#loot-pick').options.length || $('#loot-pick').dataset.lang !== getLang()) {
      $('#loot-pick').innerHTML = `<option value="">${t('Pick one…')}</option>
        <optgroup label="${t('Artifacts')}">${ARTIFACTS.map((a) => `<option value="artifact:${a.key}">${a.lo}–${a.hi} ${esc(L(a))}</option>`).join('')}</optgroup>
        <optgroup label="${t('Scrap')}">${SCRAP.map((s) => `<option value="scrap:${s.key}">${s.roll} ${esc(L(s))}</option>`).join('')}</optgroup>`;
      $('#loot-pick').dataset.lang = getLang();
    }
    const offKey = JSON.stringify([loot.off, loot.scrapOff, getLang()]);
    if ($('#loot-off-list').dataset.k !== offKey) {
      $('#loot-off-list').dataset.k = offKey;
      $('#loot-off-list').innerHTML = `<h4>${t('Artifacts')}</h4>` + ARTIFACTS.map((a) => `<label class="check"><input type="checkbox" data-off="artifact:${a.key}" ${loot.off.includes(a.key) ? '' : 'checked'}> ${esc(L(a))}</label>`).join('')
        + `<h4>${t('Scrap')}</h4>` + SCRAP.map((s) => `<label class="check"><input type="checkbox" data-off="scrap:${s.key}" ${loot.scrapOff.includes(s.key) ? '' : 'checked'}> ${esc(L(s))}</label>`).join('');
    }
    renderPreview();
  }
  function renderPreview() {
    const el = $('#loot-preview');
    if (!preview) return el.classList.add('hidden');
    const x = preview.src === 'artifact' ? ARTIFACTS.find((a) => a.key === preview.key) : SCRAP.find((s) => s.key === preview.key);
    if (!x) return el.classList.add('hidden');
    const ark = S().campaign.ark || {};
    const knows = preview.src !== 'artifact' || !x.dev[0] || (ark[x.dev[0]] || 0) >= x.dev[1];
    el.classList.remove('hidden');
    el.innerHTML = `<div class="lp-roll ${preview.fresh ? 'spin' : ''}">${preview.roll ?? '★'}</div>
      <div class="lp-body"><b><span class="lp-ic">${itemIconSvg({ ...x, src: preview.src }, 30)}</span> ${esc(L(x))}</b>
        ${x.teaser ? `<p class="teaser">“${esc(getLang() === 'pt' ? x.teaserPt : x.teaser)}”</p>` : ''}
        <div class="chips">${chips({ ...x, doses: x.doses ?? null }, true)}</div>
        ${x.note ? `<p class="muted">${esc(note(x))}</p>` : ''}
        ${x.res ? `<p class="muted">${Object.entries(x.res).map(([k, v]) => `+${v} ${t(k)}`).join(', ')}</p>` : ''}
        ${preview.src === 'artifact' ? `<p class="muted">${x.dev[0] ? esc(t('Needs {type} {n} to understand', { type: t(x.dev[0]), n: x.dev[1] })) : t('No knowledge needed')} · ${knows ? t('The Ark understands it.') : t("The Ark doesn't know this yet.")}</p>
          ${Object.keys(x.devBonus).length ? `<p class="muted">${esc(t('Ark: {bonus}', { bonus: devText(x.devBonus) }))}</p>` : ''}` : ''}
        <div class="row"><button class="btn" data-lp="reroll">🎲 ${t('Reroll')}</button><button class="btn primary" data-lp="give">${t('Give it!')}</button><button class="btn ghost" data-lp="discard">${t('Discard')}</button></div>
      </div>`;
    preview.fresh = false;
  }
  async function lootRoll(src) {
    if (src === 'scrap' && S().table.book && !S().table.customScrap)
      return document.dispatchEvent(new CustomEvent('mesa:open', { detail: 'session' }));
    const r = await send('loot:roll', { src });
    if (r?.ok) { preview = { src: r.src, key: r.key, roll: r.roll, fresh: true }; renderPreview(); }
  }
  $$('[data-loot-roll]').forEach((b) => (b.onclick = () => lootRoll(b.dataset.lootRoll)));
  $('#loot-pick').onchange = (e) => {
    if (!e.target.value) return;
    const [src, key] = e.target.value.split(':');
    preview = { src, key, roll: null, fresh: true };
    e.target.value = '';
    renderPreview();
  };
  $('#loot-preview').addEventListener('click', async (e) => {
    const a = e.target.closest('[data-lp]')?.dataset.lp;
    if (a === 'reroll') lootRoll(preview.src);
    if (a === 'discard') { preview = null; renderPreview(); }
    if (a === 'give') {
      const to = $('#loot-to').value;
      if (!to) return toast('Pick a player first.');
      const r = await send('loot:give', { src: preview.src, key: preview.key, roll: preview.roll, to });
      if (r?.ok) { preview = null; renderPreview(); }
    }
  });
  $('.loot-card').addEventListener('click', (e) => {
    if (e.target.id === 'loot-reset') send('loot:settings', { resetCount: true });
    const k = e.target.dataset.resGive;
    if (k) {
      const to = $('#loot-to').value;
      if (!to) return toast('Pick a player first.');
      send('loot:res', { to, res: { [k]: 1 } });
    }
  });
  $('#loot-off-list').addEventListener('change', () => {
    const off = [], scrapOff = [];
    for (const el of $$('[data-off]', $('#loot-off-list'))) {
      if (el.checked) continue;
      const [src, key] = el.dataset.off.split(':');
      (src === 'artifact' ? off : scrapOff).push(key);
    }
    send('loot:settings', { off, scrapOff });
  });

  // ---------- reveal ----------
  let revealItem = null;
  $('#rv-crate').innerHTML = BARREL_SVG;
  socket.on('loot:reveal', ({ item, src, roll, res }) => {
    revealItem = { item, src, roll, res };
    $('#rv-crate').className = 'barrel shake' + (src === 'artifact' ? ' glow' : '');
    $('#rv-crate').classList.remove('hidden');
    $('#rv-reel').classList.add('hidden');
    $('#rv-hint').innerHTML = `${t('You found something in the Zone…')}<br><small>${t('Tap to open')}</small>`;
    $('#rv-item').classList.add('hidden');
    $('#rv-actions').innerHTML = '';
    $('#reveal').classList.remove('hidden');
  });
  $('#rv-crate').onclick = () => {
    if (!revealItem || $('#rv-crate').classList.contains('open')) return;
    const { item, src, roll, res } = revealItem;
    $('#rv-crate').className = 'barrel open';
    $('#rv-hint').textContent = '';
    setTimeout(() => {
      $('#rv-crate').classList.add('hidden');
      spinReel($('#rv-reel'), item, { src, label: esc(nm(item)) }, () => {
        $('#rv-item').innerHTML = `${roll ? `<div class="rv-roll">${roll}</div>` : ''}<h2>${esc(nm(item))}</h2>
          ${!item.understood ? `<p class="teaser">“${esc(teaser(item))}”</p><p>${t('Nobody knows what this is. Roll Comprehend to figure it out, or bring it to someone who knows.')}</p>`
            : `<div class="chips">${chips(item)}</div>${note(item) ? `<p class="muted">${esc(note(item))}</p>` : ''}`}
          ${res ? `<p class="big-res">${Object.entries(res).map(([k, v]) => `+${v} ${t(k)}`).join(' · ')}</p>` : ''}`;
        $('#rv-item').classList.remove('hidden');
        $('#rv-actions').innerHTML = (!item.understood ? `<button class="btn primary" data-rv="comprehend">🧠 ${t('Roll Comprehend')}</button>` : '') + `<button class="btn" data-rv="close">${t('Keep it')}</button>`;
      });
    }, 700);
  };
  $('#rv-actions').addEventListener('click', (e) => {
    const a = e.target.dataset.rv;
    if (!a) return;
    $('#reveal').classList.add('hidden');
    if (a === 'comprehend') {
      if (S().table.book) return $('#mv-bench').click();
      who = S().me;
      const it = S().sheets[who]?.items.find((i) => i.id === revealItem.item.id);
      if (it) rollWith(it, { type: 'comprehend', itemId: it.id }, t('Figure out: {item}', { item: nm(it) }));
    }
    revealItem = null;
  });

  // ---------- log entries ----------
  function logEntry(e, diceHtml, fresh) {
    const style = `style="--c:${e.color || 'var(--line)'}"`;
    if (e.type === 'loot') {
      const shown = e.item.understood ? L(e.item) : t('Unknown artifact');
      return `<div class="entry loot-entry" ${style}><span class="loot-ic">${e.src === 'artifact' ? '☢' : '⚙'}</span> ${esc(t('{name} found {item}!', { name: e.name, item: shown }))}${e.roll ? ` <small class="muted">(${e.roll})</small>` : ''}</div>`;
    }
    if (e.type === 'donate')
      return `<div class="entry loot-entry" ${style}><span class="loot-ic">🏛</span> ${esc(t('{name} gave {item} to the Ark: {bonus}', { name: e.name, item: L(e.item), bonus: devText(e.gains) || '—' }))}</div>`;
    if (e.type === 'armor')
      return `<div class="entry${e.secret ? ' secret' : ''}" ${style}><div class="roll-head"><span class="by">${esc(e.name)}</span><span class="roll-label">🛡 ${esc(t(e.item))}</span><span class="succ ${e.sixes ? '' : 'zero'}">${e.sixes}</span></div>
        <div class="dice">${diceHtml(e.vals, 'gear', fresh)}</div><div class="roll-foot"><span>${t('Absorbs {n} damage', { n: e.sixes })}${e.ones ? ' · ' + t('protection −{n}', { n: e.ones }) : ''}</span></div></div>`;
    return null;
  }
  // extra footer for a workbench roll
  function jobFoot(e) {
    if (!e.job) return '';
    if (e.job.done) {
      const r = e.job.result || {};
      const args = { ...(r.args || {}) };
      for (const k of r.tr || []) args[k] = t(args[k]);
      return `<div class="job-res ${r.ok ? 'ok' : 'bad'}">${r.ok ? '✔' : '✖'} ${esc(t(r.text || '', args))}</div>`;
    }
    if (e.by === S().me || S().isGM) return `<div class="job-res"><span class="muted">${t('Push first if you want, then finish.')}</span> <button class="btn primary" data-finish="${e.id}">${t('Finish')}</button></div>`;
    return '';
  }
  $('#log').addEventListener('click', (e) => {
    const id = e.target.closest('[data-finish]')?.dataset.finish;
    if (id) send('job:finish', { id });
  });

  function renderAll() {
    if (!S()) return;
    renderWho();
    renderInventory();
    renderBench();
    renderLoot();
  }
  return { actionsFor, doAction, chips, nm, note, teaser, SLOT_NAME, setWho: (id) => { who = id; renderAll(); }, render: renderAll, rebuild: () => { $('#bench-recipe').innerHTML = ''; $('#it-cat').innerHTML = catalogOptions(S()?.isGM); $('#loot-pick').dataset.lang = ''; }, logEntry, jobFoot, setCatalog: (gm) => ($('#it-cat').innerHTML = catalogOptions(gm)) };
}
