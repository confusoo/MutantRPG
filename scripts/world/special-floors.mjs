// The special sectors, inside: every floor above and below the surface, drawn
// by hand from the rulebook's description of the place (texts are our own).
// Each floor is a whole map layer; the group arrives on its stairs ('L'),
// which stand on the same square of the floor it came from (the surface for
// level ±1, the floor before it otherwise). Rooms carry things to look at,
// finds (secrets) that tell the place's story, and the dangers the book puts
// there (spear traps, cages, the missile, the worm swarm).
import { makeMap, reconcile, tidy } from './kit.mjs';
import { openUp } from '../../sector-rules.js';

const BLOCKERS = '#BvhWUCXSgKeyFDmcQJOfE';

// a small drawing kit for one floor of bedrock 'X'
function kit(m, env, level, name) {
  const secrets = [];
  let n = 0;
  // a room: walls only where there is still rock, so rooms that touch merge
  const room = (x, y, w, h, fl = 'x', wall = '#') => {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) {
      const edge = xx === x || yy === y || xx === x + w - 1 || yy === y + h - 1;
      if (!edge) m.put(xx, yy, fl);
      else if (m.get(xx, yy) === 'X') m.put(xx, yy, wall);
    }
  };
  const hall = (pts, w = 3, fl = 'x', wall = '#') => {
    m.stroke(pts, w + 2, (x, y) => { if (m.get(x, y) === 'X') m.put(x, y, wall); });
    m.stroke(pts, w, (x, y) => m.put(x, y, fl));
  };
  const disc = (cx, cy, r, paint) => {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++)
      if (Math.hypot(x - cx, y - cy) <= r) typeof paint === 'function' ? paint(x, y) : m.put(x, y, paint);
  };
  const P = (type, x, y, v) => m.prop(type, x, y, undefined, undefined, v);
  const look = (type, x, y, t, d, act) => m.spot(type, x, y, { look: { t, d }, act });
  const clue = (x, y, text) => secrets.push({ id: `${env}-f${level}-${n++}`, x, y, title: 'Achado · ' + name, secret: true, text });
  const label = (x, y, text) => m.label(x, y, text);
  return { room, hall, disc, P, look, clue, label, secrets };
}

// ------------------------------------------------------------------ floors
// level, name, start (the landing), build(k, m)
export const SPECIAL_FLOORS = {
  esp_estacao: [
    {
      level: 1, name: 'Topo da chaminé', start: { x: 151, y: 56 },
      build(k, m) {
        // a ring of rusted grating round the mouth of the chimney, 35 m up
        k.disc(150, 50, 8.5, '#');
        k.disc(150, 50, 7.4, 'x');
        k.disc(150, 49, 3, 'N');
        k.label(146, 41, 'Ninho do Gavião do Lixo');
        k.look('skeleton', 148, 48, 'Esqueleto sem mutações', 'Os ossos de uma mulher, limpos pelo vento e pelo bico do gavião. Retos, inteiros, sem nada a mais: ninguém da Zona é assim. Ela abraçava alguma coisa contra o peito.');
        k.clue(149, 49, 'Entre as costelas, um caderno com capa de plástico, inteiro. Na capa, uma árvore estilizada e um nome gasto: MIMIR. As páginas falam de um lugar chamado Éden e de "crianças que vão herdar a Terra".');
        k.look('skeleton', 152, 51, 'O corpo de Vorhan', 'O líder da primeira expedição, rasgado pelas garras. Ainda segura o fuzil sucateado de dois canos. Na mochila: balas, comida seca e água.');
        k.look('crate', 153, 48, 'Tralha do ninho', 'Fios, latas, ossos e coisas brilhantes que o gavião juntou durante anos. Alguma coisa ali ainda funciona.');
        for (const [x, y] of [[147, 51], [151, 47], [146, 49]]) k.P('bone', x, y);
        k.P('skull', 154, 50);
        k.look('scope', 143, 50, 'Vista do alto', 'Daqui se vê o lago inteiro, a névoa, a margem e, muito longe, uma torre acesa à noite.', 'scope');
        k.look('vent', 156, 52, 'Boca da chaminé', 'Um bafo quente sobe lá de baixo, cheirando a ferrugem e água parada. Lá embaixo, no escuro, alguma coisa ecoa.');
        k.P('rope', 150, 56);
        k.P('flag', 157, 47, 2);
      },
    },
    {
      level: -1, name: 'Reservatórios dos Puros', start: { x: 131, y: 73 },
      build(k, m) {
        // the well house above, the great cistern, the camp of the Pure, the bath, the tunnel to the control room
        k.room(126, 68, 20, 14, 'x');
        k.label(130, 69, 'Poços');
        k.hall([[126, 76], [118, 84]], 3);
        k.room(80, 82, 50, 26, 'x');
        k.label(96, 83, 'Cisterna grande');
        for (const [cx, cy] of [[90, 94], [105, 99], [120, 92]]) { k.disc(cx, cy, 5.5, '~'); k.disc(cx, cy, 3, 'w'); }
        k.look('valve', 84, 86, 'Comportas da cisterna', 'Volantes de ferro do tamanho de uma roda de carroça. Os Puros as giram todo dia, na mesma hora, cantando números.');
        for (const [x, y] of [[98, 86], [112, 104], [84, 104]]) k.P('pipe', x, y);
        k.P('pump', 127, 85);
        k.hall([[146, 76], [150, 86]], 3, 'N');
        k.room(136, 86, 30, 22, 'N');
        k.label(140, 87, 'Acampamento dos Puros');
        for (const [x, y] of [[140, 90], [143, 90], [146, 90], [140, 100], [143, 100], [146, 100], [152, 104], [156, 104]]) k.P('bedroll', x, y);
        k.P('firebarrel', 152, 95);
        for (const [t, x, y] of [['pan', 154, 92], ['kettle', 150, 92], ['bucket', 160, 90], ['bone', 158, 98], ['candle', 162, 100], ['rope', 160, 94]]) k.P(t, x, y);
        k.look('rope', 157, 89, 'Varal de papéis', 'Tiras de papel colorido penduradas para secar, cada uma com uma data rabiscada. Todas da mesma cor: a água está boa.');
        k.look('table', 148, 98, 'Mesa das medições', 'Potes numerados, papéis indicadores e um caderno de contas. Os Puros medem a água todo dia, sem falhar um, há gerações.');
        k.clue(149, 99, 'No caderno das medições, uma regra repetida em cada página: "Quem não se lavar no 3A à noite não come amanhã." A última linha está em branco: o dia em que vocês chegaram.');
        k.clue(141, 104, 'Debaixo de um colchão, um colar de dentes humanos com cinquenta nomes riscados num pedaço de couro. Lutrell tem o nome no topo.');
        // the nightly bath
        k.hall([[146, 74], [152, 72]], 3);
        k.room(150, 64, 20, 16, '~');
        k.disc(160, 72, 3.5, 'w');
        k.label(154, 65, 'Banho do Tanque 3A');
        k.look('bucket', 167, 66, 'Baldes do banho', 'Baldes de lata com o nome de cada Puro. A água do tanque é morna e cheira a sabão de cinza.');
        // the tunnel to the control room, closed by a steel door
        k.hall([[136, 68], [136, 58], [110, 58], [110, 52]], 3);
        k.room(98, 42, 24, 11, 'x');
        k.label(102, 43, 'Porão da Sala de Controle');
        k.look('locker', 110, 53, 'Porta de aço', 'Uma porta de cofre no fim do túnel, trancada pelo lado de cima. Riscos de unhas e de facas na tinta. Os Puros querem passar; os de cima não deixam.');
        k.clue(111, 55, 'Na porta de aço, riscos contados de cinco em cinco: alguém do lado de cá marca há quantos dias a primeira expedição está trancada lá em cima.');
        for (const [t, x, y] of [['crate', 100, 44], ['battery', 103, 44], ['radio', 118, 44], ['barrel', 120, 50], ['lamp', 106, 44]]) k.P(t, x, y);
        // the filter chamber
        k.hall([[98, 47], [92, 52]], 3);
        k.room(70, 46, 24, 14, 'x');
        k.label(74, 47, 'Câmara dos filtros');
        for (const [t, x, y] of [['fan', 72, 48], ['valve', 76, 48], ['gauge', 80, 48], ['pipe', 84, 48], ['pump', 88, 48], ['vent', 72, 56], ['sink', 80, 57], ['barrel', 90, 56]]) k.P(t, x, y);
        k.clue(85, 52, 'Os filtros grossos estão quase entupidos de lodo verde. Sem a limpeza diária dos Puros, em poucas semanas a água sai podre de novo.');
        k.look('mushroom', 90, 51, 'Lodo nos filtros', 'Um tapete verde e mole que pulsa quando a água corre. Os Puros o raspam toda manhã, com as mãos.');
        k.label(120, 101, '▼ Saguão dos poços');
      },
    },
    {
      level: -2, name: 'Saguão do Profundo', start: { x: 121, y: 103 },
      build(k, m) {
        // a drowned hall under the cistern; the worm swarm lives in its dark water
        m.blob(104, 104, 30, 18, (x, y, d) => m.put(x, y, d < 0.12 ? 'X' : d < 0.22 ? '.' : m.noise(x, y, 4) > 0.62 ? 'w' : '~'), 0.3, 5);
        k.room(112, 96, 16, 12, 'x');
        k.label(80, 90, 'Saguão do Profundo');
        k.disc(92, 106, 6, 'w');
        k.look('skull', 86, 100, 'Ninho do Profundo', 'Ossos de bicho e de gente amontoados na beira da água funda. A superfície treme sozinha, como se a água respirasse.');
        for (const [x, y] of [[84, 104], [88, 112], [98, 98], [80, 108]]) k.P(m.pick(['bone', 'skull', 'bone']), x, y);
        for (const [x, y] of [[100, 114], [108, 112], [76, 100]]) k.P('mushroom', x, y);
        m.put(96, 112, 'R'); m.put(97, 112, 'R');
        k.look('generator', 116, 98, 'Bomba principal', 'A bomba que puxa a água dos poços fundos. Parada há anos; os Puros acham que se ela voltar a girar, o Profundo acorda.');
        k.P('valve', 120, 98); k.P('gauge', 123, 98);
        k.clue(118, 100, 'Uma placa de manutenção ainda legível: "Profundidade do poço 3: 210 m. Proibido descer sem escolta." Embaixo, à faca: "NÃO DESÇA."');
        k.look('skeleton', 104, 96, 'O mergulhador', 'Um esqueleto com uma roupa de borracha rasgada e uma lanterna sem pilha. Morreu tentando chegar a algum lugar mais fundo.');
        k.clue(103, 97, 'Na roupa do mergulhador, um saco estanque com três pilhas ainda boas e um bilhete: "O Profundo dorme quando a bomba está parada."');
      },
    },
  ],

  esp_outra_arca: [
    {
      level: 1, name: 'Andares da torre (2º ao 24º)', start: { x: 88, y: 50 },
      build(k, m) {
        // every floor of the tower looks alike: a core with the manual lift, a ring corridor, four wings
        k.room(84, 46, 32, 32, 'N');
        k.room(96, 58, 8, 8, 'x');
        k.disc(99.5, 61.5, 1.6, 'O');
        k.label(95, 57, 'Poço do elevador');
        k.look('rope', 98, 59, 'O elevador manual', 'Uma plataforma pendurada em cabos grossos. Lá embaixo, homens giram uma roda para subir e descer. A plataforma range a cada andar.');
        for (let x = 85; x < 115; x++) { if (x < 93 || x > 106) { m.put(x, 57, '#'); m.put(x, 66, '#'); } }
        for (let y = 47; y < 77; y++) { if (y < 55 || y > 68) { m.put(93, y, '#'); m.put(106, y, '#'); } }
        k.label(86, 47, 'Dormitório das mulheres');
        for (const [x, y] of [[86, 49], [86, 52], [90, 49], [90, 52]]) k.P('bed', x, y);
        k.P('cabinet', 91, 55); k.P('lamp', 85, 55);
        k.label(108, 47, 'Berçário');
        for (const [x, y] of [[108, 50], [111, 50], [108, 53]]) k.P('bed', x, y);
        k.look('teddy', 113, 53, 'Bonecos de pano', 'Bonecos costurados com retalhos de roupa da Velha Era. Cada um tem o nome de uma criança e o nome do mesmo pai.');
        k.P('swing', 109, 55); k.P('lamp', 114, 48);
        k.label(86, 67, 'Cozinha do andar');
        for (const [t, x, y] of [['stove', 86, 69], ['pan', 88, 69], ['kettle', 90, 69], ['table', 88, 73], ['plate', 90, 74], ['barrel', 91, 75]]) k.P(t, x, y);
        k.look('cabinet', 86, 75, 'Despensa trancada', 'Um armário com cadeado. Pelas frestas: carne seca, muita carne seca. Ninguém aqui planta nada.');
        k.clue(87, 74, 'Uma lista de cardápio pregada na parede: "carne", "carne", "caldo de carne". Ao lado, contas de quantos "doadores" ainda restam. O número está diminuindo.');
        k.label(108, 67, 'Posto das vigias');
        for (const [t, x, y] of [['locker', 108, 69], ['locker', 109, 69], ['radio', 113, 69], ['chair', 111, 72], ['lamp', 114, 75]]) k.P(t, x, y);
        k.look('scope', 113, 74, 'Janela das vigias', 'Uma luneta apontada para a estrada. Daqui elas veem quem chega horas antes do portão.', 'scope');
        k.clue(110, 74, 'Num caderno de vigia: "Grupo estranho na estrada do leste. Não são Carniçais. Avisar a Beca." Uma descrição que bate com vocês.');
        k.label(111, 59, '▲ Cobertura');
      },
    },
    {
      level: 2, name: 'Cobertura do Presidente (25º)', start: { x: 112, y: 60 },
      build(k, m) {
        k.room(84, 46, 32, 32, 'I');
        k.room(84, 46, 20, 20, 'N');
        k.label(86, 47, 'Aposentos do Presidente');
        for (const [t, x, y] of [['bed', 86, 49], ['rug', 92, 54], ['sofa', 96, 50], ['clock', 100, 48], ['piano', 86, 60], ['bath', 100, 61], ['lamp', 102, 56]]) k.P(t, x, y);
        k.look('photo', 89, 48, 'Retrato antigo', 'Uma foto desbotada: um menino cinzento, sem pelos, cercado de adultos de jaleco branco. Todos sorriem. O menino não.');
        k.clue(90, 49, 'Atrás do retrato, uma etiqueta: "Paciente 7, controle. Projeto Éden." O Presidente não é um mutante como vocês. Foi criado pelos cientistas.');
        k.look('books', 94, 48, 'Livros da Velha Era', 'Livros de verdade, de capa dura, sobre genética e reprodução. Ele lê devagar, com o dedo nas linhas.');
        // the roof terrace and the lamps that light the tower at night
        k.label(106, 67, 'Terraço');
        for (const [x, y] of [[106, 70], [110, 70], [106, 74], [110, 74], [88, 72], [94, 72]]) k.P('planter', x, y);
        for (const [x, y] of [[86, 76], [114, 76], [114, 48], [86, 68]]) k.P('lamp', x, y);
        k.look('generator', 108, 50, 'O farol da torre', 'Um gerador ligado a dezenas de lâmpadas. É ele que acende a torre toda noite, para que toda a Zona saiba quem manda aqui.');
        k.look('radio', 98, 69, 'Alto-falante', 'O microfone que fala com o pátio inteiro. A voz do Presidente desce por canos até lá embaixo.');
        k.look('scope', 114, 64, 'Beiral', 'Vinte e cinco andares de queda. Lá embaixo, o muro de carros, o holofote e, além dele, o escuro.', 'scope');
      },
    },
    {
      level: -1, name: 'Porão da torre', start: { x: 88, y: 74 },
      build(k, m) {
        k.room(84, 46, 32, 32, 'x');
        k.label(86, 47, 'Jaulas dos doadores');
        // five cages of bars along the west wall
        for (let i = 0; i < 4; i++) k.room(85, 48 + i * 5, 9, 5, 'x', 'f');
        for (let i = 0; i < 4; i++) { m.put(93, 50 + i * 5, 'f'); k.P(i % 2 ? 'chain' : 'bedroll', 88, 50 + i * 5); }
        k.look('chain', 90, 55, 'Os doadores', 'Homens magros, barbudos, em silêncio. Quando a porta abre, todos olham para o chão. Um deles sussurra um nome de mulher.');
        k.clue(87, 60, 'Riscado no chão da jaula: nomes, e embaixo de cada nome uma data. Os mais antigos estão cortados com uma linha. Cada linha é um homem levado lá para cima.');
        // the wheel that turns the lift and the generator
        k.label(98, 55, 'Roda do elevador');
        k.disc(102, 62, 4.6, '#'); k.disc(102, 62, 3.6, 'x');
        k.look('generator', 101, 61, 'A roda dos homens', 'Uma roda de madeira enorme que homens acorrentados giram andando dentro dela. Faz subir o elevador e carrega as baterias do farol.');
        k.P('chain', 103, 63);
        // slaughterhouse and cold room
        k.room(104, 46, 12, 12, 'I');
        k.label(106, 47, 'Sala fria');
        for (const [x, y] of [[106, 49], [109, 49], [112, 49], [106, 53], [109, 53]]) k.P('chain', x, y);
        k.room(104, 66, 12, 12, 'I');
        k.label(106, 67, 'Matadouro');
        k.look('table', 108, 70, 'A mesa', 'Uma mesa de pedra com calhas nas bordas. Facas penduradas em ordem de tamanho. Tudo limpo demais.');
        for (const [t, x, y] of [['bucket', 106, 74], ['chain', 112, 69], ['crate', 113, 74]]) k.P(t, x, y);
        m.put(110, 72, 'P'); m.put(111, 72, 'P');
        k.clue(111, 75, 'Um avental pendurado com um nome bordado: Jiló. Ela trabalha aqui. No bolso, um bilhete de amor sem assinatura.');
        // the tunnel to the garage under the ramp
        k.hall([[100, 77], [100, 92]], 3, '_');
        k.room(84, 92, 40, 22, '_');
        k.label(88, 93, 'Garagem dos ônibus blindados');
        for (let x = 88; x < 120; x += 2) if (x % 6) m.put(x, 103, '-');
        k.look('toolbox', 115, 95, 'Bancada da Naphta', 'Ferramentas organizadas por tamanho, esquemas desenhados a carvão nas paredes. A Engenheira passa as noites aqui.');
        k.clue(116, 97, 'Na bancada da Naphta, uma câmera de vídeo da Velha Era aberta pela metade. A fita lá dentro tem um rótulo: "Centro de Comando Delta". Ela não conseguiu fazer a imagem voltar.');
        k.look('crate', 120, 108, 'Caixas lacradas', 'Quatro ou cinco caixas com coisas que ninguém aqui entende. A Naphta as trata como ouro.');
        for (const [t, x, y] of [['engine', 110, 95], ['tire', 106, 96], ['barrel', 121, 96], ['battery', 119, 100]]) k.P(t, x, y);
      },
    },
  ],

  esp_culto_nova: [
    {
      level: -1, name: 'Templo subterrâneo', start: { x: 70, y: 56 },
      build(k, m) {
        // the hatch drops into a ring round the missile shaft; the cult lives in the rooms off it
        k.room(64, 51, 14, 10, 'x');
        k.label(65, 52, 'Pé da escotilha');
        k.hall([[76, 58], [86, 63]], 3);
        k.disc(96, 70, 13.5, '#');
        k.disc(96, 70, 12, 'x');
        k.disc(96, 70, 8.5, 'm');
        k.disc(96, 70, 7.5, 'O');
        k.label(90, 56, 'Anel do silo');
        k.look('vent', 96, 81, 'O poço do míssil', 'Um poço redondo que desce no escuro. Lá embaixo, uma ponta branca e lisa, maior que uma casa. Os cultistas não olham para ela: rezam para ela.');
        // rooms off the ring
        k.hall([[96, 58], [96, 52]], 3); k.room(86, 40, 20, 13, 'x');
        k.label(88, 41, 'Capela do Míssil');
        k.look('altar', 94, 44, 'Altar da Nova', 'Um altar feito de uma ogiva vazia, cercado de velas. No metal, alguém pintou um sol explodindo e as palavras "A LUZ NOVA".');
        for (const [x, y] of [[90, 44], [101, 44], [90, 49], [101, 49]]) k.P('candle', x, y);
        k.P('statue', 88, 47); k.P('mannequin', 103, 47);
        k.clue(97, 45, 'Debaixo do altar, uma pilha de cartas de convertidos: "Quando a luz vier, seremos limpos." Todas pedem para estar perto do míssil no dia.');
        k.hall([[84, 70], [80, 70]], 3); k.room(62, 63, 19, 15, 'N');
        k.label(64, 64, 'Dormitório dos cultistas');
        for (let i = 0; i < 8; i++) k.P('bedroll', 64 + (i % 4) * 4, i < 4 ? 66 : 74);
        k.P('candle', 79, 70); k.P('bucket', 64, 70);
        k.hall([[96, 82], [96, 86]], 3); k.room(86, 86, 20, 12, 'N');
        k.label(88, 87, 'Quarto da Plutônia');
        for (const [t, x, y] of [['bed', 88, 89], ['rug', 94, 92], ['books', 100, 88], ['candle', 103, 92], ['lamp', 88, 95]]) k.P(t, x, y);
        k.look('cabinet', 102, 95, 'Cofre da Plutônia', 'Uma caixinha de metal trancada, sempre presa à corrente que ela usa no pescoço. Ninguém mais pode tocar.');
        k.clue(97, 90, 'Num livro de orações, seis números escritos e riscados várias vezes, como se a dona tivesse medo de esquecer. O último está inteiro.');
        k.hall([[108, 70], [112, 70]], 3); k.room(112, 64, 14, 11, 'x');
        k.label(113, 65, 'Cela do Verter');
        for (const [t, x, y] of [['bed', 114, 67], ['chain', 119, 67], ['bucket', 123, 72]]) k.P(t, x, y);
        k.look('journal', 120, 71, 'Rabiscos do Verter', 'Contagens, desenhos de crianças e uma frase repetida: "Eu sou o último homem de verdade." Ele é humano, sem mutação, e ela o mantém preso aqui.');
        k.hall([[104, 79], [112, 82]], 3); k.room(110, 78, 14, 10, 'N');
        k.label(111, 79, 'Quarto da Abbetina');
        for (const [t, x, y] of [['bed', 112, 81], ['teddy', 118, 81], ['candle', 121, 85], ['rug', 115, 84]]) k.P(t, x, y);
        k.clue(120, 84, 'Um enxoval pequeno, costurado com cuidado. Uma carta inacabada: "Se a Plutônia apertar o botão, meu filho nunca vai nascer."');
        k.hall([[104, 60], [112, 54]], 3); k.room(110, 46, 14, 10, 'x');
        k.label(111, 47, 'Depósito');
        for (const [t, x, y] of [['crate', 112, 49], ['crate', 114, 49], ['battery', 118, 49], ['barrel', 121, 52], ['sack', 113, 53]]) k.P(t, x, y);
        k.label(93, 83, '▼ Sala de lançamento');
      },
    },
    {
      level: -2, name: 'Sala de lançamento', start: { x: 96, y: 83 },
      build(k, m) {
        k.disc(96, 70, 13.5, '#');
        k.disc(96, 70, 12, 'x');
        k.disc(96, 70, 8.5, 'm');
        k.disc(96, 70, 7.5, 'O');
        k.look('statue', 96, 60, 'O míssil', 'De perto, o míssil tem letras pintadas e uma porta de inspeção aberta. Fios saem dela até a sala de controle. Está acordado.');
        k.hall([[96, 82], [96, 88]], 3);
        k.room(80, 86, 32, 16, 'I');
        k.label(82, 87, 'Controle de lançamento');
        k.look('console', 95, 92, 'Painel de lançamento', 'Duas fechaduras de chave e um teclado de seis dígitos. Uma luz amarela pisca: "AGUARDANDO AUTORIZAÇÃO". Uma das fechaduras já foi girada.');
        k.clue(96, 94, 'Num manual plastificado: "Com a chave e o código, o lançamento leva dez minutos. Sem combustível suficiente, o míssil cai a poucos quilômetros." Poucos quilômetros: a Arca de vocês fica a poucos quilômetros.');
        for (const [t, x, y] of [['terminal', 84, 89], ['terminal', 88, 89], ['console', 104, 89], ['gauge', 108, 89], ['chair', 86, 94], ['chair', 104, 94], ['lamp', 82, 99]]) k.P(t, x, y);
        // the old crew's bunks and the generator
        k.hall([[84, 70], [76, 70]], 3); k.room(60, 63, 17, 15, 'x');
        k.label(62, 64, 'Alojamento da guarnição');
        for (const [x, y] of [[62, 66], [62, 70], [66, 66], [66, 70]]) k.P('bed', x, y);
        k.look('skeleton', 70, 74, 'Soldado de farda', 'Um esqueleto de farda, encostado na parede, com a pistola ainda no colo. Ficou até o fim.');
        k.clue(71, 75, 'No bolso do soldado, um diário: os últimos dias da guarnição. Na última página: "Ordem de lançamento cancelada. Ninguém mais atende o rádio. Fico de guarda."');
        k.hall([[108, 70], [114, 70]], 3); k.room(114, 64, 16, 13, 'x');
        k.label(115, 65, 'Casa do gerador');
        k.look('generator', 120, 69, 'Gerador do silo', 'Ronca baixo, alimentado por um tanque de diesel quase vazio. Se ele parar, o painel apaga.');
        for (const [t, x, y] of [['battery', 116, 73], ['valve', 125, 67], ['pipe', 127, 72]]) k.P(t, x, y);
      },
    },
  ],

  esp_helldrivers: [
    {
      level: 1, name: 'Rampas (2º ao 7º andar)', start: { x: 76, y: 42 },
      build(k, m) {
        k.room(72, 38, 50, 42, '_');
        for (let y = 44; y < 76; y += 8) for (let x = 80; x < 118; x += 9) m.put(x, y, '#');
        for (let y = 48; y < 76; y += 8) for (let x = 75; x < 120; x++) if (m.get(x, y) === '_' && x % 4) m.put(x, y, '-');
        k.label(74, 39, 'Rampa');
        k.label(96, 39, 'Vagas que viraram casas');
        for (const [x, y] of [[84, 46], [96, 46], [108, 54], [84, 62]]) { m.put(x, y, 'c'); m.put(x + 1, y, 'c'); k.P('bedroll', x, y + 1); }
        for (const [x, y] of [[90, 52], [102, 60], [112, 70]]) k.P('firebarrel', x, y);
        k.label(76, 67, 'Bar da Gaffa');
        k.P('counter', 76, 70); k.P('bottle', 78, 72); k.P('bottle', 80, 72); k.P('chair', 82, 74);
        k.look('jukebox', 74, 76, 'Toca-discos da Gaffa', 'Um toca-discos ligado numa bateria de caminhão. Só tem um disco, e todo mundo sabe a letra de cor.', 'jukebox');
        k.clue(79, 74, 'No balcão, a lista de dívidas da Gaffa: quem deve birita, quem deve balas, quem deve "um favor para a Ilona". Os favores são os mais caros.');
        k.label(106, 67, 'Garagem das motos');
        for (const [x, y] of [[104, 70], [108, 70], [104, 74], [112, 74]]) m.big('bike', x, y, x % 2);
        k.look('toolbox', 116, 69, 'Pintura de guerra', 'Latas de tinta, chamas desenhadas nos tanques, caveiras. Cada piloto tem a sua marca, e ninguém pode copiar.');
        k.look('chain', 98, 56, 'Correntes na coluna', 'Correntes com cadeados presos às colunas. Quem chega acorrentado aqui sobe a pé, rampa por rampa.');
        k.label(114, 41, '▲ Último andar');
      },
    },
    {
      level: 2, name: 'Último andar (8º)', start: { x: 118, y: 42 },
      build(k, m) {
        k.room(72, 38, 50, 42, '_');
        k.label(76, 39, 'Telhado do estacionamento');
        k.label(80, 47, 'Despensa dos Helldrivers');
        for (let i = 0; i < 10; i++) k.P(['sack', 'barrel', 'crate'][i % 3], 76 + (i % 5) * 3, i < 5 ? 49 : 53);
        k.look('crate', 92, 50, 'O Grude', 'Caixas e caixas de grude roubado das Arcas da região. Tem mais comida aqui do que no seu povo inteiro.');
        k.clue(93, 52, 'Um livro de contas do espólio: Arcas saqueadas, quantos sacos de cada uma, quantas pessoas levadas. A sua Arca está na lista, marcada "próxima".');
        m.big('tank', 100, 62, 1); m.big('watertower', 108, 44, 2);
        k.look('scope', 120, 78, 'Ninho do Raff', 'Um colchão, um fuzil de mira e cascas de sementes. Daqui ele vê toda estrada que chega.', 'scope');
        k.clue(118, 77, 'Num caderno do Raff, horários de patrulha de outro grupo, desenhos de uma torre acesa e a palavra "PRESIDENTE" sublinhada duas vezes.');
        for (const [x, y] of [[74, 76], [118, 40], [74, 40]]) k.P('flag', x, y, 2);
        k.P('antenna', 86, 70); k.P('radio', 88, 70);
        for (const [x, y] of [[96, 72], [84, 60]]) k.P('firebarrel', x, y);
      },
    },
    {
      level: -1, name: 'Subsolo dos acorrentados', start: { x: 118, y: 76 },
      build(k, m) {
        k.room(72, 38, 50, 42, 'x');
        for (let y = 44; y < 76; y += 8) for (let x = 80; x < 118; x += 9) m.put(x, y, '#');
        k.label(74, 39, 'Acorrentados');
        for (let i = 0; i < 5; i++) k.room(73 + i * 8, 39, 8, 9, 'x', 'f');
        for (let i = 0; i < 5; i++) { m.put(77 + i * 8, 47, 'f'); k.P(i % 2 ? 'bedroll' : 'chain', 76 + i * 8, 42); k.P('bucket', 78 + i * 8, 45); }
        k.look('chain', 92, 50, 'Os escravos', 'Dez pessoas presas por correntes curtas. Mutantes de Arcas diferentes. Uma menina reconhece o símbolo da sua Arca e começa a chorar baixinho.');
        k.clue(90, 52, 'Uma corrente com o elo serrado pela metade, escondida embaixo de trapos. Alguém aqui está planejando fugir.');
        k.label(100, 67, 'Cofre da Ilona');
        k.room(98, 66, 22, 13, 'x');
        for (const [t, x, y] of [['locker', 100, 68], ['locker', 101, 68], ['crate', 110, 68], ['archive', 114, 68], ['lamp', 106, 76]]) k.P(t, x, y);
        k.look('crate', 104, 72, 'Espólio da Ilona', 'Armas, peças de motor, artefatos embrulhados em pano. Ninguém entra aqui sem a chave que a Ilona leva no pescoço.');
        k.clue(116, 73, 'Embrulhado num pano encerado, um mapa rodoviário da Velha Era. Uma rota a lápis vai até a água e termina num desenho: um navio de ferro afundado, com a palavra "RÁDIO" sublinhada.');
        m.put(84, 70, 'P'); m.put(85, 70, 'P'); m.put(84, 71, 'P');
      },
    },
  ],

  esp_castelo: [
    {
      level: 1, name: 'Ponte de comando', start: { x: 134, y: 61 },
      build(k, m) {
        // the superstructure: bridge forward, cabins aft, lifeboats along the rails
        k.room(118, 52, 40, 41, 'x', 'U');
        k.disc(124, 72, 3, 'C'); k.disc(140, 72, 3, 'C');
        k.room(148, 60, 10, 25, 'N', 'h');
        k.label(149, 61, 'Ponte');
        k.look('console', 154, 72, 'O leme', 'A roda do leme, presa com corrente. O Nikkil sobe aqui toda manhã e gira a roda um pouco, como se o navio ainda fosse a algum lugar.');
        for (const [t, x, y] of [['gauge', 155, 64], ['radio', 155, 80], ['console', 151, 66], ['chair', 151, 74]]) k.P(t, x, y);
        k.look('table', 150, 78, 'Mesa de cartas', 'Mapas da costa da Velha Era, cobertos de anotações dos Mecânicos: bancos de areia, ruínas, Arcas. Uma Arca nova foi desenhada a lápis. É a de vocês.');
        k.clue(151, 79, 'Debaixo das cartas, um mapa com cinco cruzes marcadas Alpha, Bravo, Charlie, Delta, Echo. Só a Ylora sabe ler as coordenadas.');
        k.room(118, 52, 22, 12, 'N', 'h');
        k.label(120, 53, 'Observatório da Ylora');
        for (const [t, x, y] of [['books', 120, 55], ['books', 122, 55], ['journal', 126, 55], ['lamp', 136, 55], ['table', 128, 59]]) k.P(t, x, y);
        k.look('scope', 132, 55, 'Luneta da Ylora', 'Uma luneta de latão apontada para o céu. A Ylora conta as estrelas e acha que elas mudaram de lugar.', 'scope');
        k.room(118, 81, 22, 12, 'N', 'h');
        k.label(120, 82, 'Alojamento dos oficiais');
        for (const [t, x, y] of [['bed', 120, 84], ['bed', 124, 84], ['locker', 130, 84], ['bottle', 135, 89]]) k.P(t, x, y);
        k.clue(134, 88, 'Na cama do Roggi, embrulhada num cobertor, uma chave inglesa enorme marcada com o símbolo do Brasão de Aço. Não é dele.');
        for (const [x, y] of [[122, 66], [130, 66], [122, 78], [130, 78]]) m.big('boat', x, y, 1);
      },
    },
    {
      level: -1, name: 'Conveses inferiores', start: { x: 153, y: 70 },
      build(k, m) {
        // a labyrinth of narrow passages and cabins inside the hull; the Mechanics set spear traps in it
        const half = (x) => (x < 150 ? 24 : Math.round((24 * (176 - x)) / 26));
        for (let x = 60; x <= 176; x++) { const hh = half(x); for (let y = 72 - hh; y <= 72 + hh; y++) m.put(x, y, x === 60 || Math.abs(y - 72) >= hh - 0.5 || x === 176 ? 'U' : '#'); }
        // maze on a coarse grid
        const C = 6, gx0 = 62, gy0 = 50, W = 18, H = 7;
        const open = (gx, gy) => { const x = gx0 + gx * C, y = gy0 + gy * C; return Math.abs(y + 2 - 72) + 3 < half(x + 2) && Math.abs(y + 2 - 72) + 3 < half(x + C); };
        const seen = new Set(), stack = [[15, 3]];
        const carveCell = (gx, gy) => { const x = gx0 + gx * C, y = gy0 + gy * C; for (let yy = y; yy < y + C - 2; yy++) for (let xx = x; xx < x + C - 2; xx++) m.put(xx, yy, (gx + gy) % 3 ? 'x' : 'N'); };
        seen.add('15,3'); carveCell(15, 3);
        while (stack.length) {
          const [gx, gy] = stack.at(-1);
          const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [gx + dx, gy + dy]).filter(([a, b]) => a >= 0 && b >= 0 && a < W && b < H && !seen.has(a + ',' + b) && open(a, b));
          if (!nb.length) { stack.pop(); continue; }
          const [a, b] = nb[Math.floor(m.rng() * nb.length)];
          seen.add(a + ',' + b); carveCell(a, b);
          // the passage between the two cells
          const x0 = gx0 + Math.min(gx, a) * C, y0 = gy0 + Math.min(gy, b) * C;
          if (a !== gx) for (let yy = y0 + 1; yy < y0 + 3; yy++) for (let xx = x0 + C - 2; xx < x0 + C; xx++) m.put(xx, yy, 'x');
          else for (let xx = x0 + 1; xx < x0 + 3; xx++) for (let yy = y0 + C - 2; yy < y0 + C; yy++) m.put(xx, yy, 'x');
          stack.push([a, b]);
        }
        // the hatch landing
        k.room(148, 66, 10, 10, 'x', 'U');
        k.label(147, 64, 'Escotilha de carga');
        k.label(100, 52, 'Labirinto dos conveses');
        // spear traps, found by looking carefully (Observar)
        const traps = [[136, 69], [118, 63], [100, 75], [82, 69], [112, 81], [94, 57]];
        traps.forEach(([x, y], i) => { if ('xN'.includes(m.get(x, y))) k.clue(x, y, [
          'Um fio fino na altura do tornozelo, quase invisível. Na parede, um furo escuro do tamanho de um punho. Armadilha de lanças.',
          'Pegadas pequenas que desviam de uma tábua solta, sempre. Quem pisa nela leva uma lança de ferro na perna.',
          'Arranhões novos no teto e um contrapeso escondido atrás de um cano: armadilha armada há pouco.',
          'Uma marca de giz que só os Mecânicos entendem: três riscos e um círculo. Ali o chão é falso.',
          'Uma lança partida no chão, com sangue velho. Alguém já caiu aqui e não voltou para tirá-la.',
          'Um sino pequeno preso a um fio. Se tocar, alguém nos conveses sabe exatamente onde você está.',
        ][i]); });
        // rooms of the Mechanics among the passages
        const rooms = [];
        for (let gx = 1; gx < W; gx += 4) for (const gy of [1, 5]) if (seen.has(gx + ',' + gy)) rooms.push([gx0 + gx * C, gy0 + gy * C]);
        const fill = [
          ['Oficina dos Mecânicos', ['toolbox', 'engine', 'wrench'], 'Bancadas baixas, ferramentas do tamanho de mãos pequenas. Os Mecânicos consertam tudo o que o mar traz.'],
          ['Despensa', ['sack', 'barrel', 'bottle'], 'Peixe salgado, algas secas e potes de vidro com rótulos desenhados. Um pote tem uma caveira pintada: veneno de peixe-pedra.'],
          ['Porão de carga', ['crate', 'crate', 'chain'], 'Caixas de carga da Velha Era, quase todas abertas. As fechadas têm um cadeado novo.'],
          ['Cabines', ['bed', 'bedroll', 'lamp'], 'Beliches de navio, pequenos demais para os Grandões e do tamanho certo para os Mecânicos.'],
          ['Sala das bombas', ['pump', 'valve', 'pipe'], 'Bombas manuais que tiram a água que entra pelo casco. Alguém as gira dia e noite.'],
          ['Altar das hélices', ['candle', 'statue', 'candle'], 'Uma hélice de bronze pendurada como sino, velas e oferendas de peixe. Os Mecânicos rezam para o navio.'],
        ];
        rooms.slice(0, fill.length).forEach(([x, y], i) => {
          const [name, props, text] = fill[i];
          k.label(x, y - 1, name);
          k.look(props[0], x, y, name, text);
          k.P(props[1], x + 2, y); k.P(props[2], x, y + 2);
        });
        k.clue(rooms[1] ? rooms[1][0] + 2 : 100, rooms[1] ? rooms[1][1] + 2 : 72, 'O pote do veneno está pela metade, e a colher ao lado ainda está úmida. Alguém tirou um pouco hoje.');
        k.label(96, 90, '▼ Casa de máquinas');
      },
    },
    {
      level: -2, name: 'Casa de máquinas alagada', start: { x: 98, y: 88 },
      build(k, m) {
        k.room(78, 56, 66, 38, '~', 'U');
        m.blob(110, 74, 22, 10, (x, y, d) => m.put(x, y, d > 0.4 ? 'w' : '~'), 0.3, 5);
        k.label(80, 57, 'Casa de máquinas');
        for (const [x, y] of [[86, 62], [86, 80], [130, 62], [130, 80]]) k.P('engine', x, y);
        for (let x = 80; x < 142; x += 4) { m.put(x, 59, 'k'); m.put(x + 1, 59, 'k'); m.put(x, 90, 'k'); m.put(x + 1, 90, 'k'); }
        k.look('crack', 140, 72, 'A rachadura no casco', 'Uma fenda comprida no aço, chorando água do mar. Remendos de piche e lona tentam segurar. Não vão segurar por muito tempo.');
        k.clue(138, 70, 'Os parafusos do remendo grande foram serrados por dentro, não pelo mar. Marcas de uma chave inglesa enorme. Alguém do Castelo quer que ele afunde.');
        k.look('valve', 92, 88, 'Válvula do lastro', 'Se abrir, a água entra mais rápido. Se fechar até o fim, talvez o casco aguente mais uma estação.');
        k.P('pump', 100, 62); k.P('pipe', 116, 62); k.P('gauge', 120, 88);
        k.look('skeleton', 124, 84, 'O último maquinista', 'Um esqueleto de macacão azul, sentado num banquinho, com a chave da sala no bolso. Os Mecânicos não deixam ninguém mexer nele.');
        k.clue(125, 85, 'No bolso do maquinista, um crachá: "Linha Costeira — Casa de Máquinas". Nas costas, à caneta: "Se a água passar da faixa amarela, abandonem o navio." A faixa amarela está debaixo d\'água.');
      },
    },
  ],
};

// small things lying about on each floor: [types, chance per open square]
const CLUTTER = {
  'esp_estacao:-1': [['debris', 'bottle', 'pipe', 'bucket', 'bone', 'paper'], 0.012],
  'esp_estacao:-2': [['bone', 'stone', 'mushroom', 'reeds'], 0.03],
  'esp_outra_arca:1': [['paper', 'cup', 'plate', 'photo', 'bottle'], 0.012],
  'esp_outra_arca:2': [['flower', 'cup', 'paper'], 0.01],
  'esp_outra_arca:-1': [['chain', 'bucket', 'bone', 'paper', 'debris'], 0.014],
  'esp_culto_nova:-1': [['candle', 'paper', 'bone', 'cup'], 0.016],
  'esp_culto_nova:-2': [['paper', 'wire', 'battery', 'debris'], 0.016],
  'esp_helldrivers:1': [['tire', 'debris', 'bottle', 'paper', 'wire', 'skull'], 0.012],
  'esp_helldrivers:2': [['sack', 'debris', 'bottle', 'tire'], 0.012],
  'esp_helldrivers:-1': [['chain', 'bucket', 'debris', 'bone', 'bottle'], 0.016],
  'esp_castelo:1': [['rope', 'net', 'bottle', 'paper'], 0.015],
  'esp_castelo:-1': [['rope', 'pipe', 'bottle', 'debris', 'net', 'wire'], 0.03],
  'esp_castelo:-2': [['pipe', 'debris', 'valve', 'wire'], 0.02],
};
function clutter(m, env, level) {
  const c = CLUTTER[env + ':' + level];
  if (!c) return;
  const taken = new Set();
  for (const d of m.details) for (let y = d.y - 1; y <= d.y + d.h; y++) for (let x = d.x - 1; x <= d.x + d.w; x++) taken.add(x + ',' + y);
  for (let y = 0; y < m.rows; y++) for (let x = 0; x < m.cols; x++) {
    if (!'xNI_.'.includes(m.get(x, y)) || taken.has(x + ',' + y) || m.rng() > c[1]) continue;
    m.prop(m.pick(c[0]), x, y);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) taken.add(x + dx + ',' + (y + dy));
  }
}

// the parent of a floor: the one next to it, towards the surface
export const parentLevel = (level) => (level < 0 ? level + 1 : level - 1);

// builds the floors of one special sector; returns them and the landings that
// must be marked on the surface
export function buildSpecialFloors(env, cols, rows, si) {
  const plan = SPECIAL_FLOORS[env];
  if (!plan) return { floors: [], surface: [] };
  const built = new Map();
  for (const [i, f] of [...plan].sort((a, b) => Math.abs(a.level) - Math.abs(b.level)).entries()) {
    const m = makeMap(cols, rows, 'X', si * 37 + i + 11);
    const k = kit(m, env, f.level, f.name);
    f.build(k, m);
    clutter(m, env, f.level);
    built.set(f.level, { f, m, k });
  }
  // stairs: the landing of each floor, and the same square on its parent floor
  const stairsOn = new Map();
  for (const f of plan) {
    const p = parentLevel(f.level);
    if (!stairsOn.has(f.level)) stairsOn.set(f.level, []);
    stairsOn.get(f.level).push(f.start);
    if (!stairsOn.has(p)) stairsOn.set(p, []);
    stairsOn.get(p).push(f.start);
  }
  const floors = [];
  for (const f of plan) {
    const { m, k } = built.get(f.level);
    const marks = stairsOn.get(f.level);
    for (const s of marks) {
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (BLOCKERS.includes(m.get(s.x + dx, s.y + dy))) m.put(s.x + dx, s.y + dy, 'x');
      m.put(s.x, s.y, 'L');
    }
    const tiles = openUp(m.cells.join(''), cols, rows, [f.start]);
    const free = (p) => !marks.some((s) => Math.abs(s.x - p.x) <= 0 && Math.abs(s.y - p.y) <= 0);
    const near = (p) => marks.some((s) => Math.abs(s.x - p.x) <= 1 && Math.abs(s.y - p.y) <= 1);
    const details = m.details.filter((d) => !marks.some((s) => s.x >= d.x - 1 && s.x <= d.x + d.w && s.y >= d.y - 1 && s.y <= d.y + d.h));
    const secrets = k.secrets.filter((c) => free(c) && !near(c));
    floors.push({ level: f.level, name: f.name, tiles, items: [], labels: m.labels, details: tidy(tiles, cols, reconcile(tiles, cols, details), secrets), buildings: [], secrets, revealed: {}, start: f.start });
  }
  // nearest the surface first, going up, then down
  floors.sort((a, b) => (a.level > 0) === (b.level > 0) ? Math.abs(a.level) - Math.abs(b.level) : b.level - a.level);
  return { floors, surface: plan.filter((f) => Math.abs(f.level) === 1).map((f) => ({ ...f.start, name: f.name, up: f.level > 0 })) };
}
