// GM soundboard: stream-deck style buttons. The GM uploads sounds; a tap plays
// it for everyone at the table (or only for the GM).
import { t } from './i18n.js';

export function initSounds({ $, esc, send, toast, getState, getSeat, getCode, socket }) {
  const cache = new Map(); // id -> HTMLAudioElement
  const playing = new Set();
  const blocked = new Set();
  function start(a) {
    blocked.delete(a);
    a.play().catch((err) => {
      if (!playing.has(a) || err.name === 'AbortError') return;
      if (err.name === 'NotAllowedError') {
        blocked.add(a);
        toast('Tap anywhere to let the GM play sounds.');
      } else {
        playing.delete(a);
        toast('Não foi possível reproduzir o áudio.');
      }
    });
  }
  for (const event of ['touchend', 'click', 'keydown'])
    addEventListener(event, () => blocked.forEach(start), { capture: true, passive: true });
  const url = (id) => {
    const seat = getSeat() || {};
    return `/api/rooms/${getCode()}/sounds/${id}?pid=${encodeURIComponent(seat.playerId || '')}&key=${encodeURIComponent(seat.key || '')}`;
  };
  function play({ id, loop, vol }) {
    let a = cache.get(id);
    if (!a) { a = new Audio(url(id)); a.preload = 'auto'; cache.set(id, a); }
    a.loop = !!loop;
    a.volume = vol ?? 0.8;
    a.currentTime = 0;
    playing.add(a);
    a.onended = () => playing.delete(a);
    start(a);
    const btn = document.querySelector(`[data-snd="${id}"]`);
    if (btn) { btn.classList.remove('hit'); void btn.offsetWidth; btn.classList.add('hit'); }
  }
  function stopAll() {
    for (const a of playing) { a.pause(); a.currentTime = 0; }
    blocked.clear();
    playing.clear();
  }
  socket.on('sound:play', play);
  socket.on('sound:stop', stopAll);

  let lastKey = '';
  function render() {
    const S = getState();
    if (!S?.isGM) return;
    const list = S.campaign.sounds || [];
    const key = JSON.stringify(list) + t('Soundboard');
    if (key === lastKey) return;
    lastKey = key;
    $('#sb-grid').innerHTML = list.length
      ? list.map((x, i) => `<button class="sb ${x.loop ? 'loop' : ''}" data-snd="${x.id}" style="--h:${(i * 47) % 360}"><span class="sb-e">${esc(x.emoji || '🔊')}</span><span class="sb-n">${esc(x.name)}</span>${x.loop ? '<span class="sb-l">↻</span>' : ''}</button>`).join('')
      : `<p class="muted">${t('No sounds yet. Add your first one below.')}</p>`;
    // warm the cache so the first tap is instant
    for (const x of list) if (!cache.has(x.id)) { const a = new Audio(url(x.id)); a.preload = 'auto'; cache.set(x.id, a); }
  }

  // tap = play, long press = remove
  let pressTimer = null, longPressed = false;
  $('#sb-grid').addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-snd]');
    if (!b) return;
    longPressed = false;
    pressTimer = setTimeout(async () => {
      longPressed = true;
      const snd = getState().campaign.sounds.find((x) => x.id === b.dataset.snd);
      if (snd && confirm(t('Remove the sound {name}?', { name: snd.name }))) {
        const seat = getSeat();
        await fetch(`/api/rooms/${getCode()}/sounds/${snd.id}`, { method: 'DELETE', headers: { 'x-player-id': seat.playerId, 'x-key': seat.key } });
      }
    }, 650);
  });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) $('#sb-grid').addEventListener(ev, () => clearTimeout(pressTimer));
  $('#sb-grid').addEventListener('contextmenu', (e) => e.preventDefault());
  $('#sb-grid').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-snd]');
    if (!b || longPressed) return;
    const res = await send('sound:play', { id: b.dataset.snd, all: $('#sb-all').checked, vol: $('#sb-vol').value / 100 });
    if (res?.ok) play(res);
  });
  $('#sb-stop').onclick = () => { stopAll(); send('sound:stop', {}); };
  $('#sb-file').onchange = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return toast('That file is too big (max 5 MB).');
    const name = $('#sb-name').value.trim() || file.name.replace(/\.[^.]+$/, '').slice(0, 24);
    if (!name) return toast('Give the sound a name.');
    toast('Uploading sound…');
    const seat = getSeat();
    const q = new URLSearchParams({ name, emoji: $('#sb-emoji').value.trim(), loop: $('#sb-loop').checked ? '1' : '0' });
    const res = await fetch(`/api/rooms/${getCode()}/sounds?${q}`, {
      method: 'POST', body: file,
      headers: { 'content-type': file.type || 'audio/mpeg', 'x-player-id': seat.playerId, 'x-key': seat.key },
    }).then((r) => r.json()).catch(() => ({ error: 'No connection to the server.' }));
    if (res.error) return toast(res.error);
    $('#sb-name').value = ''; $('#sb-emoji').value = ''; $('#sb-loop').checked = false;
  };
  return { render };
}
