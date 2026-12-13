// GM panel for Zone sectors: generate pixel-art sector maps, switch the table
// between them as the group advances, paint tiles and hide finds.
import { TILE_INFO, tileSwatch, itemIcon } from './tiles.js';
import { t, addPT, onLang } from './i18n.js';

// Interface text goes through t() with English keys; these are its pt-BR strings.
const PT = {
  'Zone sectors': 'Setores da Zona',
  'Generate the Zone pack (one sector of each environment)': 'Gerar o pacote da Zona (um setor de cada ambiente)',
  'Environment': 'Ambiente', 'Size': 'Tamanho', 'Name (optional)': 'Nome (opcional)', 'Seed (optional)': 'Semente (opcional)',
  'Generate': 'Gerar', 'Generate & open': 'Gerar e abrir', 'Small': 'Pequeno', 'Medium': 'Médio', 'Large': 'Grande', 'Huge': 'Enorme',
  'No sectors yet. Generate one, or the whole pack.': 'Nenhum setor ainda. Gere um, ou o pacote inteiro.',
  'On the table': 'Na mesa', 'Open': 'Abrir', 'Next sector ▶': 'Próximo setor ▶', '◀ Previous': '◀ Anterior',
  'Free map (image)': 'Mapa livre (imagem)', 'New terrain': 'Novo terreno', 'Delete': 'Excluir',
  'Delete this sector, its fog and its finds?': 'Excluir este setor, a névoa e os achados dele?',
  'Make new terrain and new finds for this sector?': 'Gerar novo terreno e novos achados para este setor?',
  'Sector name': 'Nome do setor', 'Rot level': 'Nível de Podridão',
  'Reveal fog as player tokens walk': 'Revelar a névoa conforme os tokens dos jogadores andam', 'Sight (cells)': 'Visão (casas)',
  'Clear sight (cells)': 'Visão nítida (casas)', 'Dim sight (cells)': 'Visão fraca (casas)', 'Move per drag (0 = free)': 'Movimento por arrasto (0 = livre)',
  'Walls, fences and bedrock block both walking and sight. Players only see past a wall once they go through a door or gap.': 'Paredes, cercas e rocha bloqueiam o movimento e a visão. Os jogadores só veem além de uma parede depois de passar por uma porta ou brecha.',
  'Too far: up to {n} squares per move.': 'Longe demais: até {n} casas por movimento.',
  'A wall is in the way: going around it takes more than {n} squares.': 'Uma parede está no caminho: contornar leva mais de {n} casas.',
  "You can't stand there: a wall or obstacle is in the way.": 'Não dá para ficar aí: há uma parede ou obstáculo.',
  'There is no way through: walls block every path.': 'Não há passagem: paredes bloqueiam todos os caminhos.',
  'Break a wall (click a wall block)': 'Quebrar parede (clique num bloco de parede)',
  'Wall or not: click or drag to switch': 'Parede ou não: clique ou arraste para trocar',
  'Use 🧱 to decide what counts as a wall: click a wall to make it walkable, or anything else to make it a wall (drag to mark many). Red ✕ = wall, green square = walkable. Only you see the marks.': 'Use 🧱 para decidir o que conta como parede: clique numa parede para liberar a passagem, ou em qualquer outra casa para virar parede (arraste para marcar várias). ✕ vermelho = parede, quadrado verde = livre. Só você vê as marcas.',
  'Clear wall marks': 'Limpar marcas de parede',
  'Only walls, fences and rock can be broken.': 'Só paredes, cercas e rocha podem ser quebradas.',
  '🔨 The wall gives way: there is a breach now.': '🔨 A parede cede: agora há uma brecha.',
  'Use 🔨 on a wall block when a player breaks through it (e.g. a Force roll). It turns into rubble that can be walked and seen through.': 'Use 🔨 num bloco de parede quando um jogador conseguir quebrá-lo (ex.: teste de Força Bruta). Ele vira entulho, por onde dá para andar e ver.', 'Bedrock': 'Rocha maciça',
  'Entry here (map center)': 'Entrada aqui (centro do mapa)', 'Entry set.': 'Entrada definida.',
  'Hidden finds': 'Achados escondidos', 'found': 'achados',
  'Pick a kind, then use the ◆ tool and click the map to hide it. Players find it by moving a token next to it.': 'Escolha o tipo, use a ferramenta ◆ e clique no mapa para esconder. Os jogadores acham movendo um token ao lado.',
  'Kind': 'Tipo', 'Name': 'Nome', 'Found': 'Achado', 'Hidden': 'Escondido', 'Show on map': 'Mostrar no mapa', 'Remove': 'Remover',
  'Rename': 'Renomear', 'GM note': 'Nota do Mestre',
  'Brush': 'Pincel', 'Pick a tile, then use the 🖌 tool and drag on the map.': 'Escolha um tile, use a ferramenta 🖌 e arraste no mapa.',
  'Artifact': 'Artefato', 'Scrap': 'Sucata', 'Grub': 'Grude', 'Water': 'Água', 'Bullets': 'Balas', 'Threat': 'Ameaça', 'Marker': 'Marcador',
  'Paint tiles': 'Pintar tiles', 'Hide a find': 'Esconder um achado', 'Sector made.': 'Setor criado.',
  'Players found': 'Os jogadores acharam',
  '🔎 {name} found: {item}.': '🔎 {name} achou: {item}.', '🔎 Found: {item}.': '🔎 Achado: {item}.',
  '🗺 The group enters: {sector}.': '🗺 O grupo entra em: {sector}.', '🗺 Back to the free map.': '🗺 De volta ao mapa livre.', 'Creating the Zone pack…': 'Criando o pacote da Zona…', 'Zone pack ready.': 'Pacote da Zona pronto.',
  'Rot 0 · oasis': 'Podridão 0 · oásis', 'Rot 1 · weak': 'Podridão 1 · fraca', 'Rot 2 · strong': 'Podridão 2 · forte', 'Rot 3 · hotspot': 'Podridão 3 · foco',
  'Dirt': 'Terra', 'Dry grass': 'Capim seco', 'Green grass': 'Grama', 'Brush ': 'Mato', 'Tree': 'Árvore', 'Dead tree': 'Árvore morta', 'Log / planks': 'Tronco / tábuas',
  'Shallow water': 'Água rasa', 'Deep water': 'Água funda', 'Mud': 'Lama', 'Reeds': 'Junco', 'Ash': 'Cinzas', 'Scorched ground': 'Chão queimado', 'Rocks': 'Pedras',
  'Rubble': 'Entulho', 'Concrete wall': 'Parede de concreto', 'Brick wall': 'Parede de tijolo', 'Wall with vines': 'Parede com trepadeiras', 'Scrap wall': 'Parede de sucata',
  'Sidewalk': 'Calçada', 'Cracked earth': 'Terra rachada', 'Mushrooms': 'Cogumelos', 'Bones': 'Ossada', 'Broken glass': 'Cacos de vidro', 'Oil slick': 'Mancha de óleo',
  'Wooden floor': 'Assoalho', 'Tiled floor': 'Piso de ladrilho', 'Thorns': 'Espinheiro', 'Rail tracks': 'Trilhos', 'Barrels': 'Barris', 'Sandbags': 'Sacos de areia',
  'Power pole': 'Poste caído', 'Sinkhole': 'Buraco no chão', 'Crates': 'Caixotes', 'Shelves': 'Estantes', 'Plank wall': 'Parede de tábuas', 'Container': 'Contêiner',
  'Floor': 'Piso', 'Metal floor': 'Piso de metal', 'Furniture': 'Móveis', 'Asphalt': 'Asfalto', 'Road marking': 'Faixa de estrada', 'Car wreck': 'Carcaça de carro',
  'Zone environments': 'Ambientes da Zona', 'Special Zone Sectors': 'Setores Especiais da Zona',
  'Add the 5 Special Zone Sectors': 'Adicionar os 5 Setores Especiais da Zona', 'Special sectors ready.': 'Setores especiais prontos.',
  'Special sectors are always 64×48. Their key places are labeled on the map for the GM only.': 'Os setores especiais têm sempre 64×48. Os locais importantes aparecem escritos no mapa, só para o Mestre.',
  'Floors': 'Andares', 'Go': 'Ir', '+ Floor above': '+ Andar de cima', '+ Basement': '+ Subsolo', 'Floor made.': 'Andar criado.',
  'Delete this floor, its fog and its finds?': 'Excluir este andar, a névoa e os achados dele?',
  'New floors are drawn over the buildings of the ground floor, with stairs (▤) in the same spot on both. Each floor keeps its own fog, finds and NPC tokens; player tokens go along.': 'Os andares novos são desenhados sobre os prédios do térreo, com a escada no mesmo lugar nos dois. Cada andar tem a própria névoa, achados e PNJs; os tokens dos jogadores vão junto.',
  'Open air / void': 'Vazio (ar livre)', 'This sector has no buildings to stack a floor on.': 'Este setor não tem prédios para ganhar um andar.',
  'Eight floors is the limit.': 'O limite é de oito andares.', 'The ground floor stays.': 'O térreo não pode ser excluído.',
  '🪜 {from} → {to}.': '🪜 {from} → {to}.',
  'Stairs / ladder': 'Escada', 'Hatch / well': 'Escotilha / poço', 'Rusty hull': 'Casco enferrujado', 'Chimney / tower': 'Chaminé / torre',
  'Machinery': 'Maquinário', 'Pipes': 'Canos', 'Fence': 'Cerca', 'Rot pool': 'Poça de Podridão', 'Campfire': 'Fogueira', 'Tent': 'Barraca',
};
addPT(PT);

// environments, in the order of the Zone table (keys match sectors.js)
export const ENVS = [
  ['campo', 'Campo'], ['cratera', 'Cratera Enorme'], ['deserto', 'Deserto de Cinzas'], ['fabricas', 'Fábricas Abandonadas'],
  ['mata_densa', 'Mata Densa'], ['mata_morta', 'Mata Morta'], ['matagal', 'Matagal'], ['pantano', 'Pântano'], ['povoado', 'Povoado'],
  ['ruinas_desabando', 'Ruínas Desabando'], ['ruinas_deterioradas', 'Ruínas Deterioradas'], ['ruinas_encobertas', 'Ruínas Encobertas'], ['ruinas_intactas', 'Ruínas Intactas'],
];
// the Special Zone Sectors of the book (chapter 15), laid out by hand
export const SPECIALS = [
  ['esp_estacao', 'A Estação Pura'], ['esp_outra_arca', 'A Outra Arca'], ['esp_culto_nova', 'O Culto Nova'],
  ['esp_helldrivers', 'Os Helldrivers'], ['esp_castelo', 'Castelo da Ferrugem'],
];
const ENV_NAME = Object.fromEntries([...ENVS, ...SPECIALS, ['arca','Arca do Povo']]);
// fixed seeds for the ready-made pack, so every table gets the same Zone
const PACK_SEEDS = { campo: 1101, cratera: 1202, deserto: 1303, fabricas: 1404, mata_densa: 1505, mata_morta: 1606, matagal: 1707, pantano: 1808, povoado: 1909, ruinas_desabando: 2010, ruinas_deterioradas: 2111, ruinas_encobertas: 2212, ruinas_intactas: 2313 };
const KINDS = [['artifact', 'Artifact'], ['scrap', 'Scrap'], ['grub', 'Grub'], ['water', 'Water'], ['bullets', 'Bullets'], ['threat', 'Threat'], ['note', 'Marker']];

export function initSectors({ $, $$, esc, send, toast, mapView, getState, setTool }) {
  const S = () => getState();
  let itemKind = 'artifact';
  let selectedItem = null;
  let scrolledTo = null;

  // map tools (GM only, shown while a sector is on the table)
  const tools = $('#tools');
  const fitBtn = $('#fit');
  const mk = (tool, label, title) => {
    const b = document.createElement('button');
    b.className = 'tool gm-only sector-only';
    b.dataset.tool = tool;
    b.textContent = label;
    b.title = t(title);
    tools.insertBefore(b, fitBtn);
    b.onclick = () => setTool(tool);
    return b;
  };
  mk('paint', '🖌', 'Paint tiles');
  mk('item', '◆', 'Hide a find');
  mk('break', '🔨', 'Break a wall (click a wall block)');
  mk('wall', '🧱', 'Wall or not: click or drag to switch');

  const badge = document.createElement('div');
  badge.id = 'sector-badge';
  badge.className = 'sector-badge hidden';
  $('#map-status').prepend(badge);
  // floor switcher on the map (GM): one button per floor, top floor first
  const floorBar = document.createElement('div');
  floorBar.id = 'floor-bar';
  floorBar.className = 'floor-bar gm-only hidden';
  $('#map-controls').appendChild(floorBar);
  floorBar.addEventListener('click', (e) => {
    const b = e.target.closest('[data-floor]');
    if (b) send('sector:floor', { op: 'switch', index: Number(b.dataset.floor) });
  });

  // the GM card, at the top of the Zone tab
  const card = document.createElement('section');
  card.className = 'card gm-only';
  card.id = 'sectors-card';
  const zone = $('#tab-zone');
  zone.insertBefore(card, zone.children[1] || null);

  const buildCard = () => {
  card.innerHTML = `
    <h3>${t('Zone sectors')}</h3>
    <div class="grid2">
      <label>${t('Environment')}<select id="sg-env"><option value="arca">Arca do Povo · 128×96</option><optgroup label="${t('Zone environments')}">${ENVS.map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join('')}</optgroup>
        <optgroup label="${t('Special Zone Sectors')}">${SPECIALS.map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join('')}</optgroup></select></label>
      <label>${t('Size')}<select id="sg-size">
        <option value="p">${t('Small')} 32×24</option><option value="m">${t('Medium')} 48×36</option>
        <option value="g" selected>${t('Large')} 64×48</option><option value="gg">${t('Huge')} 96×72</option></select></label>
      <label>${t('Name (optional)')}<input id="sg-name" maxlength="40" /></label>
      <label>${t('Seed (optional)')}<input id="sg-seed" type="number" min="1" /></label>
    </div>
    <div class="row"><button id="sg-gen" class="btn">${t('Generate')}</button><button id="sg-open" class="btn primary">${t('Generate & open')}</button></div>
    <div class="row"><button id="sg-pack" class="btn">${t('Generate the Zone pack (one sector of each environment)')}</button></div>
    <div class="row"><button id="sg-special" class="btn">${t('Add the 5 Special Zone Sectors')}</button></div>
    <p class="muted">${t('Special sectors are always 64×48. Their key places are labeled on the map for the GM only.')}</p>
    <ul id="sg-list" class="sector-list"></ul>
    <div class="row"><button id="sg-prev" class="btn">${t('◀ Previous')}</button><button id="sg-next" class="btn primary">${t('Next sector ▶')}</button><button id="sg-free" class="btn">${t('Free map (image)')}</button></div>
    <div id="sg-current"></div>`;

  const gen = async (open) => {
    const res = await send('sector:generate', {
      env: $('#sg-env').value,
      size: $('#sg-size').value,
      name: $('#sg-name').value,
      seed: Number($('#sg-seed').value) || undefined,
      open,
    });
    if (res?.ok) { toast(t('Sector made.')); $('#sg-name').value = ''; $('#sg-seed').value = ''; }
  };
  $('#sg-size').insertAdjacentHTML('beforeend','<option value="ark" disabled>128×96</option>');
  $('#sg-env').onchange=()=>{
    const ark=$('#sg-env').value==='arca';
    $('#sg-size').disabled=ark;
    $('#sg-size').value=ark?'ark':'g';
  };
  $('#sg-env').onchange();
  $('#sg-gen').onclick = () => gen(false);
  $('#sg-open').onclick = () => gen(true);
  $('#sg-pack').onclick = async () => {
    toast(t('Creating the Zone pack…'));
    for (const [env, name] of ENVS) await send('sector:generate', { env, size: 'g', seed: PACK_SEEDS[env], name });
    toast(t('Zone pack ready.'));
  };
  $('#sg-special').onclick = async () => {
    for (const [env, name] of SPECIALS) await send('sector:generate', { env, seed: 1500, name });
    toast(t('Special sectors ready.'));
  };
  const step = (d) => {
    const list = S().sectors || [];
    if (!list.length) return;
    const i = list.findIndex((s) => s.id === S().sector?.id);
    const j = i < 0 ? 0 : Math.max(0, Math.min(list.length - 1, i + d));
    if (j !== i) send('sector:switch', { id: list[j].id });
  };
  $('#sg-next').onclick = () => step(1);
  $('#sg-prev').onclick = () => step(-1);
  $('#sg-free').onclick = () => send('sector:switch', { id: null });
  };
  buildCard();
  onLang(() => {
    buildCard();
    const titles = { paint: 'Paint tiles', item: 'Hide a find', break: 'Break a wall (click a wall block)', wall: 'Wall or not: click or drag to switch' };
    for (const b of tools.querySelectorAll('.sector-only')) b.title = t(titles[b.dataset.tool]);
    render();
  });

  card.addEventListener('click', (e) => {
    const b = e.target.closest('[data-sg]');
    if (!b) return;
    const id = b.dataset.id;
    const act = b.dataset.sg;
    if (act === 'open') send('sector:switch', { id });
    else if (act === 'up' || act === 'down') send('sector:move', { id, dir: act === 'up' ? -1 : 1 });
    else if (act === 'reroll' && confirm(t('Make new terrain and new finds for this sector?'))) send('sector:reroll', { id });
    else if (act === 'del' && confirm(t('Delete this sector, its fog and its finds?'))) send('sector:delete', { id });
    else if (act === 'entry') {
      const c = mapView.c, g = S().map.grid;
      const x = Math.floor((c.clientWidth / 2 - mapView.cam.x) / mapView.cam.z / g), y = Math.floor((c.clientHeight / 2 - mapView.cam.y) / mapView.cam.z / g);
      send('sector:update', { id: S().sector.id, start: { x, y } }).then(() => toast(t('Entry set.')));
    } else if (act === 'walls-clear') {
      const cells = Object.keys(S().sector.walls || {}).map((k) => k.split(',').map(Number));
      send('sector:walls', { cells, mode: 'clear' });
    } else if (act === 'kind') { itemKind = b.dataset.kind; setTool('item'); render(); }
    else if (act === 'tile') { mapView.brush = b.dataset.tile; setTool('paint'); render(); }
    else if (act === 'fl-go') send('sector:floor', { op: 'switch', index: Number(b.dataset.i) });
    else if (act === 'fl-up' || act === 'fl-down') send('sector:floor', { op: 'add', dir: act === 'fl-up' ? 'up' : 'down' }).then((r) => r?.ok && toast(t('Floor made.')));
    else if (act === 'fl-ren') {
      const f = S().sector.floors[Number(b.dataset.i)];
      const name = f && prompt(t('Rename'), f.name);
      if (name) send('sector:floor', { op: 'rename', index: Number(b.dataset.i), name });
    } else if (act === 'fl-del' && confirm(t('Delete this floor, its fog and its finds?'))) send('sector:floor', { op: 'remove', index: Number(b.dataset.i) });
    else if (act === 'found') send('sector:item', { op: 'set', id, found: b.dataset.v === '1' });
    else if (act === 'rm') send('sector:item', { op: 'remove', id });
    else if (act === 'goto') {
      const it = S().sector.items.find((x) => x.id === id);
      if (it) { centerOn(it.x, it.y); mapView.addPing(it.x + 0.5, it.y + 0.5, '#f2c14e'); }
    } else if (act === 'rename') {
      const it = S().sector.items.find((x) => x.id === id);
      const name = it && prompt(t('Rename'), it.name);
      if (name) send('sector:item', { op: 'set', id, name });
    } else if (act === 'note') {
      const it = S().sector.items.find((x) => x.id === id);
      const note = it && prompt(t('GM note'), it.note || '');
      if (note !== null && note !== undefined) send('sector:item', { op: 'set', id, note });
    }
  });
  card.addEventListener('change', (e) => {
    const f = e.target.dataset.sf;
    if (!f || !S().sector) return;
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    send('sector:update', { id: S().sector.id, [f]: ['rot', 'sight', 'glimpse', 'moveLimit'].includes(f) ? Number(v) : v });
  });

  function centerOn(x, y) {
    const g = S().map.grid, c = mapView.c;
    mapView.cam.x = c.clientWidth / 2 - (x + 0.5) * g * mapView.cam.z;
    mapView.cam.y = c.clientHeight / 2 - (y + 0.5) * g * mapView.cam.z;
    mapView.dirty = true;
  }

  // the ◆ tool: click an empty cell to hide a find there, or a find to select it
  mapView.api.itemClick = (x, y, existing) => {
    if (existing) { selectedItem = existing.id; render(); return; }
    send('sector:item', { op: 'add', kind: itemKind, x, y }).then((r) => { if (r?.id) { selectedItem = r.id; render(); } });
  };
  mapView.api.paintTiles = (cells, tile) => send('sector:paint', { cells, tile });
  mapView.api.breakWall = (x, y) => send('sector:break', { x, y });
  mapView.api.markWalls = (cells, mode) => send('sector:walls', { cells, mode });

  const swatches = new Map();
  const swatch = (ch) => {
    if (!swatches.has(ch)) swatches.set(ch, tileSwatch(ch, 28).toDataURL());
    return swatches.get(ch);
  };
  const icon = (k) => {
    if (!swatches.has('i:' + k)) swatches.set('i:' + k, itemIcon(k).toDataURL());
    return swatches.get('i:' + k);
  };

  function render() {
    const st = S();
    if (!st) return;
    const sec = st.sector;
    document.body.classList.toggle('has-sector', !!sec);
    badge.classList.toggle('hidden', !sec);
    const floors = sec?.floors || [];
    const floorName = floors.length > 1 ? ` · ${floors[sec.floor]?.name || ''}` : '';
    if (sec) badge.textContent = `${sec.name}${floorName} · ${t('Rot level')} ${sec.rot}`;
    floorBar.classList.toggle('hidden', !sec || floors.length < 2);
    floorBar.innerHTML = floors.map((f, i) => `<button class="tool ${i === sec.floor ? 'on' : ''}" data-floor="${i}" title="${esc(f.name)}">${f.level > 0 ? '+' : ''}${f.level}</button>`).join('');
    if (!st.isGM) return;

    const list = st.sectors || [];
    $('#sg-list').innerHTML = list.length
      ? list.map((s, i) => `<li class="${s.id === sec?.id ? 'on' : ''}">
          <span class="grow"><b>${i + 1}. ${esc(s.name)}</b><br><span class="muted">${esc(ENV_NAME[s.env] || s.env)} · ${s.cols}×${s.rows} · ${s.found}/${s.total} ${t('found')}</span></span>
          ${s.id === sec?.id ? `<span class="pill">${t('On the table')}</span>` : `<button class="btn primary" data-sg="open" data-id="${s.id}">${t('Open')}</button>`}
          <button class="btn" data-sg="up" data-id="${s.id}" title="↑">↑</button><button class="btn" data-sg="down" data-id="${s.id}" title="↓">↓</button>
          <button class="btn" data-sg="reroll" data-id="${s.id}" title="${t('New terrain')}">🎲</button>
          <button class="btn" data-sg="del" data-id="${s.id}" title="${t('Delete')}">✕</button></li>`).join('')
      : `<li class="muted">${t('No sectors yet. Generate one, or the whole pack.')}</li>`;

    const cur = $('#sg-current');
    if (!sec) { cur.innerHTML = ''; return; }
    // keep typing focus while state updates arrive
    if (cur.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;
    const persistent = st.map.dynamicLight ? 'disabled' : '';
    const found = sec.items.filter((i) => i.found).length;
    cur.innerHTML = `
      <h4>${esc(sec.name)}</h4>
      <div class="grid2">
        <label>${t('Sector name')}<input data-sf="name" value="${esc(sec.name)}" maxlength="40" /></label>
        <label>${t('Rot level')}<select data-sf="rot">${['Rot 0 · oasis', 'Rot 1 · weak', 'Rot 2 · strong', 'Rot 3 · hotspot'].map((n, i) => `<option value="${i}" ${i === sec.rot ? 'selected' : ''}>${t(n)}</option>`).join('')}</select></label>
      </div>
      <div class="row">
        <label class="check"><input type="checkbox" data-sf="autoReveal" ${persistent} ${sec.autoReveal ? 'checked' : ''} /> ${t('Reveal fog as player tokens walk')}</label>
        <label>${t('Clear sight (cells)')}<input data-sf="sight" ${persistent} type="number" min="1" max="12" value="${sec.sight || 5}" style="width:60px" /></label>
        <label>${t('Dim sight (cells)')}<input data-sf="glimpse" ${persistent} type="number" min="0" max="20" value="${sec.glimpse ?? 10}" style="width:60px" /></label>
        <label>${t('Move per drag (0 = free)')}<input data-sf="moveLimit" type="number" min="0" max="30" value="${sec.moveLimit ?? 4}" style="width:60px" /></label>
        <p class="muted">${t('Walls, fences and bedrock block both walking and sight. Players only see past a wall once they go through a door or gap.')}</p>
        <p class="muted">${t('Use 🔨 on a wall block when a player breaks through it (e.g. a Force roll). It turns into rubble that can be walked and seen through.')}</p>
        <p class="muted">${t('Use 🧱 to decide what counts as a wall: click a wall to make it walkable, or anything else to make it a wall (drag to mark many). Red ✕ = wall, green square = walkable. Only you see the marks.')}</p>
        ${Object.keys(sec.walls || {}).length ? `<div class="row"><button class="btn" data-sg="walls-clear">${t('Clear wall marks')} (${Object.keys(sec.walls).length})</button></div>` : ''}
      </div>
      <div class="row"><button class="btn" data-sg="entry">${t('Entry here (map center)')}</button></div>
      <h4>${t('Floors')}</h4>
      <ul class="sector-list">${(sec.floors || []).map((f, i) => `<li class="${i === sec.floor ? 'on' : ''}">
          <span class="grow"><b>${f.level > 0 ? '+' : ''}${f.level}</b> ${esc(f.name)}</span>
          ${i === sec.floor ? `<span class="pill">${t('On the table')}</span>` : `<button class="btn primary" data-sg="fl-go" data-i="${i}">${t('Go')}</button>`}
          <button class="btn" data-sg="fl-ren" data-i="${i}" title="${t('Rename')}">✎</button>
          ${f.level !== 0 ? `<button class="btn" data-sg="fl-del" data-i="${i}" title="${t('Delete')}">✕</button>` : ''}</li>`).join('')}</ul>
      <div class="row"><button class="btn" data-sg="fl-up">${t('+ Floor above')}</button><button class="btn" data-sg="fl-down">${t('+ Basement')}</button></div>
      <p class="muted">${t('New floors are drawn over the buildings of the ground floor, with stairs (▤) in the same spot on both. Each floor keeps its own fog, finds and NPC tokens; player tokens go along.')}</p>
      <h4>${t('Hidden finds')} <span class="muted">${found}/${sec.items.length} ${t('found')}</span></h4>
      <p class="muted">${t('Pick a kind, then use the ◆ tool and click the map to hide it. Players find it by moving a token next to it.')}</p>
      <div class="row kinds">${KINDS.map(([k, n]) => `<button class="btn ${k === itemKind ? 'on' : ''}" data-sg="kind" data-kind="${k}"><img src="${icon(k)}" alt="" class="px" /> ${t(n)}</button>`).join('')}</div>
      <ul class="find-list">${sec.items.map((it) => `<li class="${it.found ? 'found' : ''} ${it.id === selectedItem ? 'sel' : ''}">
          <img src="${icon(it.kind)}" alt="" class="px" />
          <span class="grow">${esc(it.name)} <span class="muted">(${it.x},${it.y})</span>${it.note ? `<br><span class="muted">${esc(it.note)}</span>` : ''}</span>
          <button class="btn" data-sg="goto" data-id="${it.id}" title="${t('Show on map')}">◎</button>
          <button class="btn" data-sg="rename" data-id="${it.id}" title="${t('Rename')}">✎</button>
          <button class="btn" data-sg="note" data-id="${it.id}" title="${t('GM note')}">🗒</button>
          <button class="btn" data-sg="found" data-id="${it.id}" data-v="${it.found ? 0 : 1}">${it.found ? t('Hidden') : t('Found')}</button>
          <button class="btn" data-sg="rm" data-id="${it.id}" title="${t('Remove')}">✕</button></li>`).join('')}</ul>
      <h4>${t('Brush')}</h4>
      <p class="muted">${t('Pick a tile, then use the 🖌 tool and drag on the map.')}</p>
      <div class="palette">${TILE_INFO.map(([ch, n]) => `<button class="sw ${ch === mapView.brush ? 'on' : ''}" data-sg="tile" data-tile="${esc(ch)}" title="${esc(t(n === 'Brush' ? 'Brush ' : n))}"><img src="${swatch(ch)}" alt="${esc(n)}" class="px" /></button>`).join('')}</div>`;
    if(sec.env==='arca') {
      cur.querySelector('[data-sg=fl-up]').parentElement.nextElementSibling.remove();
      cur.querySelector('[data-sg=fl-up]').parentElement.remove();
      cur.querySelectorAll('[data-sg=fl-del]').forEach(x=>x.remove());
    }
    const sel = cur.querySelector('.find-list .sel');
    if (sel && scrolledTo !== selectedItem) { sel.scrollIntoView({ block: 'nearest' }); scrolledTo = selectedItem; }
  }

  return { render };
}
