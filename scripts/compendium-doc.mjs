// Writes docs/compendio-zona-1.md from ARC_LORE (compendium-lore.js), the same
// guide the GM opens in the game with 📜 Roteiro do Compêndio.
import { writeFileSync } from 'node:fs';
import { ARC_LORE } from '../compendium-lore.js';

const out = [
  '# Compêndio da Zona I · guia do Mestre', '',
  'Quatro locais especiais para a campanha, no espírito do primeiro Compêndio da Zona do livro: um submarino encalhado com um povo de lagartos, um ovo de prata com um oráculo dentro, uma semente do mal na horta da Arca e uma família feliz demais. Todo nome, fala, mapa e arte aqui são desta mesa; nada foi copiado do livro.', '',
  '## Como usar na mesa', '',
  '- Abra o local pelo **Atlas** (aba Zona, filtro **Compêndio I**). Os NPCs entram no mapa já com ficha e diálogo; os inimigos que podem lutar usam os números do painel Cena (🎭), aba de inimigos.',
  '- No cartão do local, **📜 Roteiro do Compêndio** mostra este guia dentro do jogo, só para o Mestre.',
  '- Eventos novos no painel Cena: **Rede de pesca**, **Vapor do reator**, **Nuvem de pólen**, **Maré subindo**.',
  '- Cada local tem 8 achados escritos na superfície e mais achados nos andares de baixo, além de objetos para examinar e segredos (✦) nas salas.',
  '- As pistas do Éden destes locais apontam para os três artefatos do livro que levam ao Centro de Comando Delta (Toca-fitas, Câmera de Vídeo, Cartão de Identificação).', '',
];
for (const L of Object.values(ARC_LORE)) {
  const g = L.gm;
  out.push(`## ${L.name}`, '', `*${L.arrival}*`, '', `**Objetivo:** ${L.goal}`, '', '### Passos dos jogadores', '', ...L.objectives.map((o) => `- ${o}`), '',
    '### O que está acontecendo', '', g.situation, '', '### Quem está lá', '', ...g.npcs.map((n) => `- **${n.name}** (${n.role}, ${n.where}): ${n.wants}`), '',
    '### Eventos', '', ...g.events.map((e) => `- ${e}`), '', '### Finais possíveis', '', ...g.endings.map((e) => `- ${e}`), '',
    '### Pista do Éden', '', g.eden, '', '### Rumores', '', ...L.rumors.map((r) => `- ${r.text}`), '');
}
writeFileSync('docs/compendio-zona-1.md', out.join('\n'));
console.log('docs/compendio-zona-1.md written');
