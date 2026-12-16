import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

// Update these notes when shipping a feature. A code-only deploy still gets
// a distinct build ID and a summary of the areas changed since the last visit.
const notes = [
  ['Menu do mutante', 'Tecla C (ou o retrato no canto do mapa no celular): inventário com o personagem e o que ele veste, árvore de perícias e talentos, mutações, bancada e ficha, tudo numa janela no meio da tela.'],
  ['Dados na tela e animações', 'Os dados rolam em 3D na tela (☣ no 1, ☢ no 6). Ataques corpo a corpo e à distância, e cada mutação, têm animação e som. Asas de Inseto faz o personagem voar até pousar.'],
  ['Dados de Mutante', 'No combate e no histórico, os dados exibem os símbolos do livro junto do valor numérico.'],
  ['Noite na Arca', 'Em Mesa → Mapa, acenda as tochas, as fogueiras e os refletores da arena. A noite pode ser usada com ou sem iluminação dinâmica.'],
  ['Iluminação dinâmica', 'Em Mesa → Mapa, o mestre pode limitar a visão de cada jogador a um raio de 1 a 30 casas. O caminho volta a escurecer ao sair de vista.'],
  ['Controles do mapa', 'Os andares ficam abaixo de Ações, mesmo quando a barra de combate ocupa mais de uma linha.'],
  [
    'Arena do Povo',
    'Em Ações → Arca, veja a arena ou anuncie um evento como mestre. Explore os novos detalhes entre as barracas.',
  ],
  [
    'Arca do Povo • Acampamento',
    'As barracas, bancas de feira e os objetos do acampamento agora seguem a escala dos personagens. O ajuste também vale para assentamentos já salvos.',
  ],
  [
    'Feira do Mercante',
    'Na Arca, clique ou toque no Mercante no mapa para comprar. O mestre pode colocá-lo em Ações → Estoque.',
  ],
  [
    'Combate ao vivo',
    'Acompanhe os atributos, os dados de ataque, a proteção e os recursos no canto inferior esquerdo. No conflito, veja também a ação e a manobra restantes.',
  ],
  ['Primeira vez na Arca?', 'O guia de criação ajuda a distribuir pontos, sortear mutações e montar sua mochila.'],
];
const hash = (s) => createHash('sha256').update(s).digest('hex').slice(0, 12);
const categories = [
  [/character|livro|sheet|portraits/, 'Criação e fichas'],
  [/tokens|sprites|map|tiles|sector/, 'Mapa e tokens'],
  [/trading|items|bag-|salvage/, 'Itens e comércio'],
  [/conflict|checks|dice/, 'Combate e testes'],
  [/\.css$|\.html$|app\.js|i18n|news/, 'Interface'],
];
export function releaseInfo(dir, deployId = '') {
  const groups = {};
  const files = readdirSync(dir).filter((f) =>
    /\.js$|^package.*\.json$|^Dockerfile$|^docker-compose.yml$/.test(f),
  );
  function assets(folder) {
    for (const f of readdirSync(path.join(dir, folder), { withFileTypes: true })) {
      const name = folder + '/' + f.name;
      if (f.isDirectory()) assets(name);
      else if (f.isFile()) files.push(name);
    }
  }
  assets('public');
  for (const file of files.sort()) {
    const group = categories.find(([re]) => re.test(file))?.[1] || 'Mesa e servidor';
    (groups[group] ??= []).push(file + ':' + hash(readFileSync(path.join(dir, file))));
  }
  const areas = Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, hash(JSON.stringify(v))]));
  return { id: hash(JSON.stringify([areas, deployId])), areas, notes, edition: hash(JSON.stringify(notes)) };
}
