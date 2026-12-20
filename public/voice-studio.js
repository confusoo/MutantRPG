import { controls, PRESETS, settings } from './voice-presets.js';

const storageKey = 'vox-studio-v1';

export function readLibrary(raw) {
  const saved = [], favorites = [];
  try {
    const data = JSON.parse(raw);
    for (const p of data.saved) {
      if (!/^npc-[a-z0-9-]+$/.test(p.id) || saved.some(v => v.id === p.id) ||
          !PRESETS.some(v => v.id === p.base) || !p.name?.trim()) continue;
      saved.push({ id:p.id, name:p.name.slice(0, 40), icon:String(p.icon || '🎭').slice(0, 12),
        base:p.base, values:settings(p.values) });
    }
    for (const id of data.favorites) {
      if (!favorites.includes(id) && [...saved, ...PRESETS].some(p => p.id === id)) favorites.push(id);
    }
  } catch { /* empty or outdated storage */ }
  return { saved, favorites };
}

export function createStudio({ esc, toast, change, adjust }) {
  const library = readLibrary(localStorage.getItem(storageKey));
  const { saved, favorites } = library;
  const find = id => PRESETS.find(p => p.id === id) || saved.find(p => p.id === id);
  const el = document.createElement('section');
  el.className = 'vox-studio';
  const get = selector => el.querySelector(selector);
  let current = find('monstro'), category = current.category, values = { ...current.values };
  const groups = ['⭐ Favoritas', 'Salvas', ...new Set(PRESETS.map(p => p.category))];

  function persist() {
    try { localStorage.setItem(storageKey, JSON.stringify(library)); }
    catch { toast('Não foi possível salvar neste navegador.'); }
  }

  function select(p) {
    current = p;
    values = { ...p.values };
    change(p.base || p.id, values);
    draw();
  }

  function slider([key, [title, min = 0, max = 100]]) {
    const unit = max === 100 ? '%' : ' st';
    return `<label class="vox-row">${title}<input type="range" min="${min}" max="${max}" value="${values[key]}" data-param="${key}"><small>${values[key]}${unit}</small></label>`;
  }

  function save(copy) {
    const name = prompt('Nome da voz', current.name + (copy ? ' (cópia)' : ''))?.trim().slice(0, 40);
    if (!name) return;
    const icon = prompt('Ícone da voz', current.icon);
    if (icon === null) return;
    const p = copy ? { id:'npc-' + crypto.randomUUID(), base:current.base || current.id } : current;
    Object.assign(p, { name, icon:icon.trim().slice(0, 12) || '🎭', values:{ ...values } });
    if (copy) saved.push(p);
    persist();
    category = 'Salvas';
    select(p);
  }

  function draw() {
    const expanded = get('details')?.open;
    const list = category === groups[0] ? favorites.map(find) : category === 'Salvas' ? saved :
      PRESETS.filter(p => p.category === category);
    const favorite = favorites.includes(current.id);
    const rows = Object.entries(controls);
    el.innerHTML = `
      <div class="vox-actions">
        <select aria-label="Categoria de voz">${groups.map(g => `<option ${g === category ? 'selected' : ''}>${g}</option>`).join('')}</select>
        <strong>${esc(current.name)}</strong>
        <button data-star aria-label="Favorita" aria-pressed="${favorite}">${favorite ? '★' : '☆'}</button>
      </div>
      <div class="vox-presets">${list.map(p => {
        const slot = favorites.indexOf(p.id) + 1;
        return `<button class="vox-p${p === current ? ' on' : ''}" data-p="${p.id}" aria-pressed="${p === current}"><span>${esc(p.icon)}</span>${esc(p.name)}${slot && slot <= 9 ? `<small>Alt+${slot}</small>` : ''}</button>`;
      }).join('')}</div>
      ${list.length ? '' : `<p class="vox-hint">${category === 'Salvas' ? 'Salve uma voz neste navegador para usar depois.' : 'Marque uma voz com ☆ para criar um atalho.'}</p>`}
      ${rows.slice(0, 4).map(slider).join('')}
      <details ${expanded ? 'open' : ''}><summary>Ajustes avançados</summary>${rows.slice(4).map(slider).join('')}</details>
      <div class="vox-actions">
        <button data-reset>Restaurar</button>
        <button data-save>${current.base ? 'Editar e salvar' : 'Salvar voz'}</button>
        ${current.base ? '<button data-copy>Duplicar</button><button data-delete>Excluir</button>' : ''}
      </div>`;
    get('select').onchange = e => { category = e.target.value; draw(); };
    for (const b of el.querySelectorAll('[data-p]')) b.onclick = () => select(find(b.dataset.p));
    for (const input of el.querySelectorAll('[data-param]')) input.oninput = () => {
      values[input.dataset.param] = +input.value;
      input.nextElementSibling.textContent = input.value + (input.max === '100' ? '%' : ' st');
      adjust(values);
    };
    get('[data-star]').onclick = () => {
      if (favorite) favorites.splice(favorites.indexOf(current.id), 1);
      else favorites.push(current.id);
      persist();
      draw();
    };
    get('[data-reset]').onclick = () => select(current);
    get('[data-save]').onclick = () => save(!current.base);
    if (current.base) {
      get('[data-copy]').onclick = () => save(true);
      get('[data-delete]').onclick = () => {
        if (!confirm('Excluir a voz ' + current.name + '?')) return;
        saved.splice(saved.indexOf(current), 1);
        if (favorite) favorites.splice(favorites.indexOf(current.id), 1);
        persist();
        select(find(current.base));
      };
    }
  }

  draw();
  return {
    el, get values() { return values; },
    shortcut(e) {
      if (!e.altKey || e.ctrlKey || e.metaKey || !/^Digit[1-9]$/.test(e.code)) return;
      const p = find(favorites[Number(e.code.slice(-1)) - 1]);
      if (!p) return;
      e.preventDefault();
      category = groups[0];
      select(p);
    },
  };
}
