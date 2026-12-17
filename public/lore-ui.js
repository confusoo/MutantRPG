// The story of the place the table is in (zone-lore.js on the server):
// - the first time the group arrives somewhere, everyone gets an arrival card
//   (what they see from afar, the read-aloud text, the goal);
// - the 📜 button opens the place's journal at any time: goal, objectives and
//   the rumours that point to other places; the GM also sees the situation,
//   the people, the events, the Éden trail and the place's moments;
// - each place has its own ambient sound (ambience.js); the GM's moments play
//   for everyone.
import { setPlace, setPlaceVolume, playMoment } from './ambience.js';
import { setArcVolume } from './compendium-anim.js';

const PLACE_NAMES = {
  arca: 'Arca do Povo', esp_estacao: 'A Estação Pura', esp_outra_arca: 'A Outra Arca', esp_culto_nova: 'O Culto Nova', esp_helldrivers: 'Os Helldrivers', esp_castelo: 'Castelo da Ferrugem', esp_delta: 'Centro de Comando Delta',
  campo: 'Campo', cratera: 'Cratera Enorme', deserto: 'Deserto de Cinzas', fabricas: 'Fábricas Abandonadas', mata_densa: 'Mata Densa', mata_morta: 'Mata Morta', matagal: 'Matagal', pantano: 'Pântano', povoado: 'Povoado',
  ruinas_desabando: 'Ruínas Desabando', ruinas_deterioradas: 'Ruínas Deterioradas', ruinas_encobertas: 'Ruínas Encobertas', ruinas_intactas: 'Ruínas Intactas',
};

export function initLore({ $, esc, send, toast, getState, socket, getCode }) {
  const wrap = $('#mapwrap');
  wrap.insertAdjacentHTML('beforeend', `
    <div id="lore-arrive" class="lore-arrive" data-noi18n hidden></div>
    <aside id="lore" class="lore-panel" data-noi18n hidden>
      <header><h2>📜 <span class="lore-title"></span></h2><button type="button" data-lx="close" aria-label="Fechar">✕</button></header>
      <div class="lore-body"></div>
    </aside>`);
  $('#tools').insertAdjacentHTML('beforeend', '<button id="lore-open" class="tool" title="Diário do lugar: objetivo, rumores e o que se sabe daqui">📜</button>');
  const card = $('#lore-arrive'), panel = $('#lore'), body = panel.querySelector('.lore-body');
  let env = null, sector = null, cache = {};

  const fetchLore = (e) => cache[e] ? Promise.resolve(cache[e]) : send('lore:get', { env: e }).then((r) => (r?.lore ? (cache[e] = r) : null));
  const seenKey = (id) => `zt:lore:${getCode?.() || ''}:${id}`;
  const list = (items) => items.map((x) => `<li>${esc(x)}</li>`).join('');

  function arrive(r) {
    const l = r.lore, gm = getState().isGM;
    card.innerHTML = `
      <div class="la-box" role="dialog" aria-label="Chegada">
        <p class="la-kicker">Vocês chegam a</p>
        <h2>${esc(l.name)}</h2>
        <p class="la-seen">${esc(l.landmark.seen)}</p>
        <blockquote>${esc(l.arrival)}</blockquote>
        <p class="la-goal"><b>Objetivo:</b> ${esc(l.goal)}</p>
        <div class="la-row"><button class="btn" data-lx="journal">📜 Diário do lugar</button><button class="btn on" data-lx="go">${gm ? 'Começar' : 'Explorar'}</button></div>
        ${gm ? '<p class="la-note">Só você vê este botão de roteiro; os jogadores veem a mesma chegada.</p>' : ''}
      </div>`;
    card.hidden = false;
  }

  function render(r) {
    const l = r.lore, gm = getState().isGM;
    panel.querySelector('.lore-title').textContent = l.name;
    const rumors = l.rumors.map((x) => `<li>${esc(x.text)}${x.points && x.points !== r.env ? ` <span class="lore-point">→ ${esc(PLACE_NAMES[x.points] || x.points)}</span>` : ''}</li>`).join('');
    let html = `
      <section class="lore-box"><h3>🗼 ${esc(l.landmark.name)}</h3><p>${esc(l.landmark.seen)}</p></section>
      <section class="lore-box"><h3>🎯 Objetivo</h3><p>${esc(l.goal)}</p><ul class="lore-check">${list(l.objectives)}</ul></section>
      <section class="lore-box"><h3>👂 Rumores</h3><ul>${rumors}</ul></section>`;
    if (gm && l.gm) {
      const g = l.gm;
      html += `
      <section class="lore-box gm"><h3>🗝️ Situação (só o mestre)</h3><p>${esc(g.situation)}</p></section>
      ${g.npcs.length ? `<section class="lore-box gm"><h3>👥 Quem está aqui</h3><ul class="lore-npcs">${g.npcs.map((n) => `<li><b>${esc(n.name)}</b> · ${esc(n.role)}<br><small>📍 ${esc(n.where)} · quer: ${esc(n.wants)}</small></li>`).join('')}</ul>${r.env.startsWith('esp_') ? '<p class="lore-hint">Eles já estão no mapa, escondidos dos jogadores. Revele cada um quando for encontrado.</p>' : ''}</section>` : ''}
      ${g.events.length ? `<section class="lore-box gm"><h3>⚡ Eventos</h3><ol>${list(g.events)}</ol></section>` : ''}
      ${g.eden ? `<section class="lore-box gm eden"><h3>🧬 Trilha do Éden</h3><p>${esc(g.eden)}</p></section>` : ''}
      ${r.moments?.length ? `<section class="lore-box gm"><h3>🎬 Momentos (som e efeito para todos)</h3><div class="lore-moments">${r.moments.map((m) => `<button class="btn" data-moment="${esc(m.id)}">${esc(m.label)}</button>`).join('')}</div></section>` : ''}
      <section class="lore-box gm"><button class="btn" data-lx="arrive">📣 Mostrar a chegada de novo</button></section>`;
    }
    body.innerHTML = html;
  }

  function open() {
    if (!env) return toast('Nenhum lugar no mapa agora.');
    fetchLore(env).then((r) => { if (!r) return toast('Este lugar ainda não tem diário.'); render(r); panel.hidden = false; });
  }

  $('#lore-open').onclick = () => (panel.hidden ? open() : (panel.hidden = true));
  wrap.addEventListener('click', (e) => {
    const b = e.target.closest('[data-lx],[data-moment]');
    if (!b) return;
    if (b.dataset.moment) return send('lore:moment', { id: b.dataset.moment }).then((r) => r?.error && toast(r.error));
    const x = b.dataset.lx;
    if (x === 'close') panel.hidden = true;
    if (x === 'go') card.hidden = true;
    if (x === 'journal') { card.hidden = true; open(); }
    if (x === 'arrive') fetchLore(env).then((r) => r && arrive(r));
  });
  socket.on('lore:moment', ({ id }) => playMoment(id));

  return {
    update() {
      const s = getState().sector;
      const next = s?.env || null;
      setPlaceVolume(s?.ambVol ?? 100);
      setArcVolume(s?.ambVol ?? 100);
      if (next !== env) { env = next; setPlace(env); panel.hidden = true; }
      if (s?.id && s.id !== sector) {
        sector = s.id;
        // the arrival card once per place and browser
        if (env && !localStorage.getItem(seenKey(s.id))) {
          fetchLore(env).then((r) => { if (r && sector === s.id) { localStorage.setItem(seenKey(s.id), '1'); arrive(r); } });
        }
      }
      if (!s) sector = null;
    },
  };
}
