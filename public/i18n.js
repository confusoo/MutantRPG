// Tiny translation layer. English text is the key; PT-BR is the default language.
// t('Hello {name}', { name }) returns the text in the current language.
// translateDom() swaps static page text, placeholders and titles in place.

const PT = {
  // ---- login / join ----
  'A table for mutants, scrap and bad decisions.': 'Uma mesa para mutantes, sucata e más decisões.',
  'Your name': 'Seu nome', 'e.g. Vanja': 'ex.: Vanja', 'Game code': 'Código do jogo', '5 letters': '5 letras',
  'Join the game': 'Entrar no jogo', or: 'ou', 'Start a new game as GM': 'Criar um jogo novo como Mestre',
  'Back to {code} as {name}': 'Voltar para {code} como {name}', ' (GM)': ' (Mestre)',
  'Pick a name first.': 'Escolha um nome primeiro.', 'Type the game code your GM gave you.': 'Digite o código que o Mestre passou.',
  'No game with that code.': 'Nenhum jogo com esse código.',
  'This game was closed by the admin.': 'Este jogo foi fechado pelo administrador.', 'New games are closed for now. Ask the admin.': 'A criação de novos jogos está bloqueada. Fale com o administrador.',
  // ---- top / tools / tabs ----
  'Toggle 3D map': 'Alternar mapa 3D', 'Rotate left (Q)': 'Girar à esquerda (Q)', 'Rotate right (E)': 'Girar à direita (E)',
  'Show building interiors': 'Mostrar interiores dos edifícios',
  '3D detail':'Detalhes 3D', Automatic:'Automático', Low:'Baixo', Medium:'Médio', High:'Alto',
  '3D unavailable. Switched to 2D.':'3D indisponível. Mapa em 2D.',
  'Copy invite link': 'Copiar link de convite', 'Code ': 'Código ', 'Move and pan': 'Mover e arrastar', 'Ping a spot': 'Marcar um ponto',
  'Reveal fog': 'Revelar névoa', 'Cover with fog': 'Cobrir com névoa', 'Fit map to screen': 'Ajustar mapa à tela', 'Buildings in perspective': 'Prédios em perspectiva',
  Rolls: 'Dados', Sheet: 'Ficha', Zone: 'Zona', GM: 'Mestre', Table: 'Mesa', Map: 'Mapa', Items: 'Itens',
  'Invite link copied': 'Link de convite copiado', 'Invite link:': 'Link de convite:',
  // ---- dice ----
  Base: 'Básicos', Skill: 'Perícia', Gear: 'Equip.', 'What are you rolling?': 'O que você está rolando?',
  'Only you and the GM see it': 'Só você e o Mestre veem', secret: 'secreto', Roll: 'Rolar', 'Reset pool': 'Zerar dados',
  'Say something…': 'Diga algo…', Send: 'Enviar', Push: 'Forçar', Pushed: 'Forçada',
  '{n} damage to {attr}, +{n} MP': '{n} de trauma em {attr}, +{n} PM', '{n} damage, +{n} MP': '{n} de trauma, +{n} PM',
  'gear bonus −{n}': 'bônus de equipamento −{n}', '{item} bonus −{n}': '{item}: bônus −{n}',
  'Dice loaded. Add gear dice, then Roll.': 'Dados carregados. Adicione equipamento e role.',
  'Add some dice first.': 'Adicione dados primeiro.', 'Roll not found.': 'Rolagem não encontrada.',
  'Only the roller can push.': 'Só quem rolou pode forçar.', 'Already pushed.': 'Já foi forçada.',
  'Rot point taken': 'Ponto de Podridão recebido', '{n} Strength damage': '{n} de dano em Força', 'No damage': 'Sem dano',
  'Threat roll': 'Rolagem de ameaça', '{n} dice': '{n} dados', ' · night': ' · noite', ' · secret': ' · secreto',
  'Threat! ({n} × 1, the more the worse)': 'Ameaça! ({n} × 1, quanto mais, pior)', 'No threat': 'Sem ameaça',
  '{n} artifact(s)': '{n} artefato(s)', 'no artifacts': 'sem artefatos', 'Threat type': 'Tipo de ameaça',
  Humanoid: 'Humanoide', Monster: 'Monstro', Phenomenon: 'Fenômeno', Artifact: 'Artefato',
  // ---- system log ----
  '{name} opened the table.': '{name} abriu a mesa.', '{name} entered the Zone.': '{name} entrou na Zona.',
  '{name} left the table.': '{name} saiu da mesa.', 'Phase: {phase}.': 'Fase: {phase}.', 'Initiative: {list}.': 'Iniciativa: {list}.',
  'The GM cleared the log.': 'O Mestre limpou o histórico.',
  // ---- sheet ----
  Mutant: 'Mutante', Name: 'Nome', Role: 'Papel', 'Big dream': 'Grande sonho', Attributes: 'Atributos', Rating: 'Valor', Damage: 'Trauma',
  Skills: 'Perícias', 'Role skill': 'Perícia do papel', 'Role skill uses': 'A perícia do papel usa', Points: 'Pontos', Mutation: 'Mutação',
  Rot: 'Podridão', 'Perm. rot': 'Podr. perm.', XP: 'XP', Mutations: 'Mutações', Talents: 'Talentos', 'Gear & grub': 'Equipamento e grude',
  Relationships: 'Relacionamentos', Notes: 'Anotações', 'read only': 'somente leitura', 'No players yet.': 'Nenhum jogador ainda.',
  'Load into dice pool': 'Carregar nos dados', '(you)': '(você)', 'Weapons (bonus, damage), armor, grub, water, bullets…': 'Anotações livres sobre equipamento…',
  Strength: 'Força', Agility: 'Agilidade', Wits: 'Astúcia', Empathy: 'Empatia',
  Endure: 'Suportar', Force: 'Impelir', Fight: 'Lutar', Sneak: 'Esgueirar', Move: 'Mover', Shoot: 'Atirar', Scout: 'Observar',
  Comprehend: 'Compreender', 'Know the Zone': 'Conhecer a Zona', 'Sense Emotion': 'Sentir Emoções', Manipulate: 'Manipular', Heal: 'Curar',
  Enforcer: 'Brutamonte', Gearhead: 'Engenhoqueiro', Stalker: 'Batedor', Fixer: 'Negociante', 'Dog Handler': 'Adestrador de Cães',
  Chronicler: 'Cronista', Boss: 'Chefão', Slave: 'Escravo', Other: 'Outro',
  Starving: 'Faminto', Dehydrated: 'Desidratado', Sleepless: 'Insone', Hypothermic: 'Hipotérmico',
  'Not your sheet.': 'Essa ficha não é sua.', 'No such sheet.': 'Ficha não encontrada.', 'No sheet.': 'Sem ficha.',
  // ---- zone tab ----
  'Where are we?': 'Onde estamos?', Sector: 'Setor', 'e.g. The drowned mall': 'ex.: O shopping alagado', 'Rot level': 'Nível de Podridão',
  '0 · Rot oasis': '0 · Oásis', '1 · Weak': '1 · Fraca', '2 · Strong': '2 · Forte', '3 · Rot hotspot': '3 · Foco de Podridão',
  "GM notes (players can't see)": 'Notas do Mestre (jogadores não veem)', 'Take a Rot point': 'Receber Ponto de Podridão',
  'Threat level': 'Nível de Ameaça', 'Night (+3)': 'Noite (+3)', 'Artifacts possible': 'Pode ter artefatos',
  'Roll threat (secret)': 'Rolar ameaça (secreto)', '1-2 humanoid, 3-5 monster, 6 phenomenon': '1-2 humanoide, 3-5 monstro, 6 fenômeno',
  Initiative: 'Iniciativa', 'Add every token on the map': 'Adicionar todos os tokens do mapa', 'Add tokens': 'Adicionar tokens',
  'Roll initiative': 'Rolar iniciativa', 'Next ▶': 'Próximo ▶', 'End fight': 'Fim do combate', '· round {n}': '· rodada {n}',
  'No fight going on.': 'Nenhum combate agora.', 'Add fighters first.': 'Adicione combatentes primeiro.', 'No mutant picked.': 'Nenhum mutante escolhido.',
  'The Ark': 'A Arca', Food: 'Comida', Culture: 'Cultura', Tech: 'Tecnologia', Warfare: 'Guerra', 'New project': 'Novo projeto',
  'Work needed': 'Trabalho necessário', Add: 'Adicionar',
  'Rot oasis: no Rot here.': 'Oásis: sem Podridão aqui.', 'Weak Rot: one Rot point per day.': 'Podridão fraca: um ponto por dia.',
  'Strong Rot: one Rot point per hour.': 'Podridão forte: um ponto por hora.', 'Rot hotspot: one Rot point per minute.': 'Foco de Podridão: um ponto por minuto.',
  'Taking a Rot point rolls one die per Rot point you carry; each 1 is Strength damage.': 'Ao receber um ponto, role um dado por Ponto de Podridão; cada 1 é dano em Força.',
  'In the Ark': 'Na Arca', 'Into the Zone': 'Rumo à Zona', Exploring: 'Explorando', Encounter: 'Encontro', Combat: 'Combate', 'Back home': 'De volta',
  // ---- GM tab ----
  'Your rulebook': 'Seu livro de regras', 'Upload PDF': 'Enviar PDF', 'Open book': 'Abrir livro', Remove: 'Remover',
  'Upload the PDF you own. It stays on this server, only you can open it, and it is never shared with players.': 'Envie o PDF que você comprou. Ele fica só neste servidor, só você abre e nunca é mostrado aos jogadores.',
  'Your book is uploaded. Only you can open it. Search, bookmark pages, and link guide steps to pages.': 'Seu livro está no servidor e só você abre. Busque, marque páginas e ligue os passos do guia às páginas.',
  'Search the rules (e.g. pushing)': 'Buscar nas regras (ex.: forçar)', Find: 'Buscar', Bookmarks: 'Marcadores', Label: 'Rótulo', Save: 'Salvar',
  'Session guide': 'Guia da sessão', Reset: 'Zerar', 'No bookmarks yet. Use ★ while reading.': 'Nenhum marcador. Use ★ enquanto lê.',
  'Nothing found.': 'Nada encontrado.', 'Reading page {i} of {n}…': 'Lendo página {i} de {n}…', 'Opening your book…': 'Abrindo seu livro…',
  'Upload your PDF first.': 'Envie seu PDF primeiro.', 'Could not open the book.': 'Não foi possível abrir o livro.', 'Uploading {n} MB…': 'Enviando {n} MB…',
  'Upload failed.': 'Falha no envio.', 'Book uploaded.': 'Livro enviado.', 'Which page?': 'Qual página?',
  'Type the page number from your book first.': 'Digite primeiro o número da página.', 'Remove the rulebook from the server?': 'Remover o livro do servidor?',
  'Bookmark page {n} as:': 'Marcar a página {n} como:', 'Untick every step for a new session?': 'Desmarcar todos os passos para uma nova sessão?',
  'Bookmark this page': 'Marcar esta página', Close: 'Fechar', 'Open that page': 'Abrir essa página', page: 'pág.',
  'PDF page in your book': 'Página do PDF no seu livro', 'Only the GM can upload the book.': 'Só o Mestre pode enviar o livro.', 'That is not a PDF.': 'Isso não é um PDF.',
  // ---- table tab ----
  Players: 'Jogadores', Tokens: 'Tokens', 'Place my token': 'Colocar meu token', 'Label (e.g. Zone ghoul)': 'Nome (ex.: Carniçal)',
  'No owner': 'Sem dono', 'Size 1': 'Tamanho 1', 'Size 2': 'Tamanho 2', 'Size 3': 'Tamanho 3', 'Hidden from players': 'Escondido dos jogadores',
  'Add token': 'Adicionar token', 'Upload map image': 'Enviar imagem do mapa', 'Cell px': 'Célula px', Columns: 'Colunas', Rows: 'Linhas',
  'Night at the Ark': 'Noite na Arca', 'Night on the map': 'Noite no mapa', 'Night on the map (everyone)': 'Noite no mapa (para todos)',
  'Dynamic lighting': 'Iluminação dinâmica', 'Radius (cells)': 'Raio (casas)',
  'Each player sees only around their token. Walls block sight. Previous fog is restored when switched off.': 'Cada jogador vê apenas ao redor da própria peça. Paredes bloqueiam a visão. Ao desligar, a névoa anterior volta.',
  'Fog of war': 'Névoa de guerra', 'Reveal all': 'Revelar tudo', 'Cover all': 'Cobrir tudo', 'Show a handout': 'Mostrar uma imagem',
  'Title (optional)': 'Título (opcional)', 'Pick image & show': 'Escolher imagem e mostrar', 'Close for everyone': 'Fechar para todos',
  Housekeeping: 'Manutenção', 'Clear roll log': 'Limpar histórico', 'Leave this game': 'Sair deste jogo', 'Log out': 'Sair da conta',
  ' · GM': ' · Mestre', ' · you': ' · você', Show: 'Mostrar', Hide: 'Esconder', '(hidden)': '(escondido)', 'Uploading map…': 'Enviando mapa…',
  'Remove {name} and their sheet?': 'Remover {name} e a ficha?', 'Clear the whole roll log?': 'Limpar todo o histórico?',
  'Leave this game on this device? You can rejoin with the code.': 'Sair do jogo neste aparelho? Você pode voltar com o código.',
  'You already have a token.': 'Você já tem um token.', 'Not your token.': 'Esse token não é seu.', 'That square is taken.': 'Esse espaço já está ocupado.', 'Image too big or not an image.': 'Imagem grande demais ou inválida.',
  'Cannot remove that player.': 'Não dá para remover esse jogador.', 'Only the GM can do that.': 'Só o Mestre pode fazer isso.',
  'Not in a game.': 'Fora de um jogo.', 'Something went wrong.': 'Algo deu errado.', 'Unknown phase.': 'Fase desconhecida.',
  Icon: 'Ícone', 'Token look': 'Aparência do token', 'Upload a picture': 'Enviar uma foto', 'Use role icon': 'Usar ícone do papel',
  'Pick an icon': 'Escolha um ícone', Roles: 'Papéis', Threats: 'Ameaças', People: 'Pessoas', Phenomena: 'Fenômenos', Markers: 'Marcadores',
  'My token picture': 'Imagem do meu token', Change: 'Trocar',
  STR: 'FOR', AGI: 'AGI', WIT: 'AST', EMP: 'EMP', '(you)': '(você)',
  'Gate for authorized mutants only.': 'Só mutantes autorizados passam deste portão.', Login: 'Login', Password: 'Senha', 'Enter': 'Entrar',
  // ---- token icons ----
  Roles: 'Papéis', 'Zone threats': 'Ameaças da Zona', People: 'Pessoas', Phenomena: 'Fenômenos', Markers: 'Marcadores', Look: 'Visual', 'Token look': 'Visual do token',
  'Upload a picture': 'Enviar uma foto', 'Remove picture': 'Tirar foto', Close: 'Fechar',
  'Zone ghoul': 'Carniçal da Zona', Cultist: 'Cultista', Helldriver: 'Motoqueiro do Inferno', Morlock: 'Morlock', 'Zone dog': 'Cão da Zona',
  'Rot ants': 'Formigas da Podridão', 'Zone rats': 'Ratos da Zona', 'Killer tree': 'Árvore assassina', Automaton: 'Autômato', 'Zone wasps': 'Vespas da Zona',
  'Mutant beast': 'Fera mutante', Cannibal: 'Canibal', Nomad: 'Nômade', 'Exiled mutant': 'Mutante exilado', 'Ark mutant (NPC)': 'Mutante da Arca (PNJ)',
  'Water trader': 'Mercador de água', 'Acid rain': 'Chuva ácida', 'Rot hotspot': 'Foco de Podridão', 'Zone storm': 'Tempestade da Zona', Artifact: 'Artefato',
  'Grub & water': 'Rango e água', Ruin: 'Ruína', 'Dice loaded. Roll when ready.': 'Dados carregados. Role quando quiser.',
  // ---- soundboard ----
  Soundboard: 'Mesa de sons', 'Everyone hears it': 'Todos ouvem', 'Off: only you hear it': 'Desligado: só você ouve', Volume: 'Volume', '■ Stop all': '■ Parar tudo',
  'Add a sound': 'Adicionar som', 'Name (e.g. Gunshot)': 'Nome (ex.: Tiro)', 'Emoji 💥': 'Emoji 💥', 'Loop (ambience)': 'Repetir (ambiente)',
  'Pick a sound file and add': 'Escolher arquivo de som e adicionar', 'MP3, OGG or WAV, up to 5 MB. Tap a button to play, long-press to remove.': 'MP3, OGG ou WAV, até 5 MB. Toque para tocar, segure para remover.',
  'No sounds yet. Add your first one below.': 'Nenhum som ainda. Adicione o primeiro abaixo.', 'Remove the sound {name}?': 'Remover o som {name}?', 'Uploading sound…': 'Enviando som…',
  'That file is too big (max 5 MB).': 'Arquivo grande demais (máx. 5 MB).', 'Give the sound a name.': 'Dê um nome ao som.', 'Tap anywhere to let the GM play sounds.': 'Toque em qualquer lugar para liberar os sons do Mestre.',
  'Wrong login or password.': 'Login ou senha incorretos.', 'Too many tries. Wait a few minutes.': 'Muitas tentativas. Espere alguns minutos.', 'No connection to the server.': 'Sem conexão com o servidor.',
};

const DICTS = { pt: PT, en: {} };
let lang = localStorage.getItem('zt:lang') || 'pt';
const listeners = new Set();

export const getLang = () => lang;
export const addPT = (obj) => Object.assign(PT, obj);
export function t(key, vars) {
  let s = (DICTS[lang] && DICTS[lang][key]) ?? key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m));
  return s;
}
export function setLang(l) {
  lang = l === 'en' ? 'en' : 'pt';
  localStorage.setItem('zt:lang', lang);
  document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
  translateDom();
  listeners.forEach((fn) => fn(lang));
}
export const onLang = (fn) => listeners.add(fn);

// Remember each node's English original so we can switch back and forth.
const orig = new WeakMap();
const ATTRS = ['placeholder', 'title'];
export function translateDom(root = document.body) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n.parentElement?.closest('[data-noi18n], script, style')) continue;
    if (!orig.has(n)) {
      const raw = n.nodeValue, key = raw.trim();
      if (!key || !(key in PT)) continue;
      orig.set(n, { raw, key });
    }
    const { raw, key } = orig.get(n);
    n.nodeValue = raw.replace(key, t(key));
  }
  for (const el of root.querySelectorAll('[placeholder], [title]')) {
    for (const a of ATTRS) {
      if (!el.hasAttribute(a)) continue;
      const k = `zt_${a}`;
      if (!el.dataset[k]) {
        const v = el.getAttribute(a);
        if (!(v in PT)) continue;
        el.dataset[k] = v;
      }
      el.setAttribute(a, t(el.dataset[k]));
    }
  }
  for (const b of document.querySelectorAll('[data-lang]')) b.classList.toggle('on', b.dataset.lang === lang);
}

export function langSwitchHtml() {
  return `<span class="lang" data-noi18n><button data-lang="pt">PT</button><button data-lang="en">EN</button></span>`;
}
document.addEventListener('click', (e) => {
  const l = e.target.closest('[data-lang]')?.dataset.lang;
  if (l) setLang(l);
});

addPT({
  'Adjust image': 'Ajustar imagem', 'Show grid lines': 'Mostrar linhas da grade',
  'Map image': 'Imagem do mapa', 'Stretch to grid': 'Preencher a grade',
  'Maintain aspect ratio': 'Manter proporções', 'Manual adjustment': 'Ajuste manual',
  'Lock proportions': 'Travar proporções', 'Drag to move. Drag a corner to resize.': 'Arraste para mover. Arraste um canto para redimensionar.',
  'Move tokens inside the new grid first.': 'Mova as peças para dentro da nova grade primeiro.',
  'Invalid image placement.': 'Posição da imagem inválida.', Reset: 'Redefinir', Apply: 'Aplicar'
});
