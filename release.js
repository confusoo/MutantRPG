import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

// Update these notes when shipping a feature. A code-only deploy still gets
// a distinct build ID and a summary of the areas changed since the last visit.
const notes = [
  [
    'Criação guiada',
    'Escolha um dos oito papéis, distribua pontos e descubra sua mutação. A mesa rola os recursos e preenche sua ficha.',
  ],
  [
    'Tokens da Zona',
    'Cada papel tem seu próprio sprite. O Adestrador também pode nomear e colocar seu cão no mapa.',
  ],
  ['Mesa assistida', 'Em Ações, encontre a Feira, a Bancada, as trocas e o combate por turnos.'],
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
