export async function initNews() {
  const button = document.querySelector('#whats-new');
  const key = 'zt:release';
  let data, last;
  try {
    const res = await fetch('/release.json', { cache: 'no-store', signal: AbortSignal.timeout(4500) });
    if (!res.ok) return;
    data = await res.json();
  } catch {
    return;
  }
  try {
    last = JSON.parse(localStorage.getItem(key));
  } catch {}
  const dlg = document.createElement('dialog');
  dlg.className = 'az az-news';
  dlg.dataset.noi18n = '';
  dlg.setAttribute('aria-labelledby', 'az-news-title');
  document.body.append(dlg);
  const changed = Object.keys(data.areas).filter((area) => last?.areas?.[area] !== data.areas[area]);
  const summary =
    last?.edition === data.edition && last.id !== data.id
      ? [
          [
            'Atualização da mesa',
            changed.length
              ? 'Áreas atualizadas desde sua última visita: ' + changed.join(', ') + '.'
              : 'Nova publicação com a mesma versão do jogo.',
          ],
        ]
      : data.notes;
  const notes = last?.id === data.id && Array.isArray(last.summary) ? last.summary : summary;
  dlg.innerHTML =
    '<header><div><small></small><h2 id="az-news-title">Novidades da Zona</h2></div></header><main></main><footer><button class="az-hot">Continuar</button></footer>';
  dlg.querySelector('small').textContent = 'ZONE TABLE / VERSÃO ' + data.id.slice(0, 8).toUpperCase();
  for (const [title, desc] of notes) {
    const card = document.createElement('div');
    card.className = 'az-card';
    const heading = document.createElement('b');
    heading.textContent = title;
    card.append(heading, document.createTextNode(desc));
    dlg.querySelector('main').append(card);
  }
  const acknowledge = () => {
    try {
      localStorage.setItem(key, JSON.stringify({ ...data, summary: notes }));
    } catch {}
  };
  dlg.oncancel = acknowledge;
  dlg.querySelector('button').onclick = () => {
    acknowledge();
    dlg.close();
  };
  button.hidden = false;
  button.onclick = () => dlg.showModal();
  if (
    last?.id !== data.id &&
    !document.querySelector('#join').classList.contains('hidden') &&
    !document.querySelector('dialog[open]')
  ) {
    dlg.showModal();
    await new Promise(resolve => dlg.addEventListener('close', resolve, { once: true }));
  }
}
