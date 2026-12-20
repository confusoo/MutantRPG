import { getLang } from './i18n.js';

export function quickActions(view, state, character, send, inspect) {
  const box = document.createElement('div');
  box.className = 'token-actions';
  box.hidden = true;
  document.body.append(box);
  const close = () => { box.hidden = true; };
  document.addEventListener('pointerdown', e => { if (!box.contains(e.target)) close(); }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  const label = (en, pt) => getLang() === 'pt' ? pt : en;
  function button(text, fn) {
    const b = document.createElement('button');
    b.className = 'btn';
    b.textContent = text;
    b.onclick = () => { close(); fn(); };
    box.append(b);
  }
  let frame;
  return tk => {
    const s = state();
    if (s.table?.fight || tk.veh || tk.handler || (!s.isGM && tk.owner !== s.me)) return inspect(tk);
    box.replaceChildren();
    if (tk.owner) {
      button(label('Open inventory','Abrir mochila'), () => character.open('inv', tk.owner));
      const locked = !s.isGM && s.table?.book && (s.table.started || s.table.ended);
      button(locked ? label('Mutations','Mutações') : label('Edit mutations','Editar mutações'), () => character.open('mut', tk.owner));
    } else {
      const act = (action, target) => send('npc:action', { id: tk.id, action, target });
      button(label('Start fight','Iniciar conflito'), () => {
        const players = state().tokens.filter(t => t.owner && !t.hidden);
        if (players.length === 1) return act('fight', players[0].id);
        box.replaceChildren();
        box.hidden = false;
        box.textContent = players.length ? label('Choose opponent','Escolha o oponente') : label('No mutants on this floor','Nenhum mutante neste andar');
        for (const p of players) button(p.label, () => act('fight', p.id));
      });
      button(label('Flee','Fugir'), () => act('run'));
      button(label('Vanish','Sumir'), () => act('vanish'));
    }
    button(label('More options','Mais opções'), () => inspect(tk));
    box.hidden = false;
    cancelAnimationFrame(frame);
    function follow() {
      if (box.hidden) return;
      const t = state()?.tokens.find(t => t.id === tk.id);
      if (!t || document.querySelector('#bj:not(.hidden):not(.minimized)') || state().table?.fight || !view.c.clientWidth) return close();
      const p = view.glidePos(t.id) || t;
      const at = view.cellToScreen(p.x + (t.size-1)/2, p.y + (t.size-1)/2);
      const h = view.g * view.cam.z * t.size * (view.world ? 1.4 : .8);
      const top = at.y - h - box.offsetHeight;
      box.style.left = Math.max(4, Math.min(innerWidth-box.offsetWidth-4, at.x-box.offsetWidth/2))+'px';
      box.style.top = Math.max(4, Math.min(innerHeight-box.offsetHeight-4, top < 4 ? at.y+h : top))+'px';
      frame = requestAnimationFrame(follow);
    }
    follow();
  };
}
