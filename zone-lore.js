// What each place of the atlas is about: why the group goes there, what they
// see first, what they can achieve, and which other places it points to.
// Players get the public part (loreFor(env, false)); the GM also gets `gm`:
// the situation, the people, the events to play and the Éden trail.
//
// The five special sectors follow the rulebook's chapter "Setores Especiais
// da Zona" and the metaplot of "O Caminho para o Éden": three artifacts lead
// to the Centro de Comando Delta (Toca-fitas, Câmera de Vídeo and Cartão de
// Identificação); the Diário tells the story. Wording is ours; names follow the book.
//
// Shape of an entry:
//   name, landmark: { name, seen }, arrival (read aloud on arrival), goal,
//   objectives: [text], rumors: [{ text, points: envId }],
//   gm: { situation, npcs: [{ name, role, where, wants, token? }], events: [text], eden }
// `token` (special sectors only) places that person on the map when the GM
// opens the place: { x, y, icon, attrs: [str, agi, wit, emp], skills: {...}, gear, mutations }.

import { ARC_LORE } from './compendium-lore.js';

export const LORE = {
  // ------------------------------------------------------------ the Ark
  arca: {
    name: 'Arca do Povo',
    landmark: { name: 'A torre de vigia', seen: 'Da muralha de sucata se vê a Zona inteira, e a Zona inteira vê a fumaça das nossas fogueiras.' },
    arrival: 'Casa. Fumaça de fogueira, o cheiro do curral, Chefões discutindo na Assembleia. A comida está acabando, a água também, e o Ancião fala cada vez menos.',
    goal: 'Manter o Povo vivo: trazer grude, água e artefatos da Zona, e decidir na Assembleia para onde vamos.',
    objectives: ['Escolher o próximo setor da Zona a explorar', 'Levar artefatos ao Cronista e erguer um projeto da Arca', 'Ouvir os rumores da Feira e do quadro de avisos'],
    rumors: [
      { text: 'Os Batedores falam de uma ruína com água limpa sem fim, numa ilha no meio de um lago com névoa. Chamam de Estação Pura.', points: 'esp_estacao' },
      { text: 'Um viajante jura que existe um navio encalhado onde qualquer um pode trocar, desde que deixe as armas na porta.', points: 'esp_castelo' },
      { text: 'Motores roncando à noite, para os lados do sul. Dizem que é um bando que vive dentro de um prédio de carros.', points: 'esp_helldrivers' },
      { text: 'Pálidos de robe passam pela estrada sem olhar para ninguém. Dizem que rezam para uma chapa de metal no meio do matagal.', points: 'esp_culto_nova' },
      { text: 'À noite, do alto da torre de vigia, dá para ver uma luz parada no horizonte: um prédio aceso, andar por andar.', points: 'esp_outra_arca' },
      { text: 'O Ancião muda de assunto quando alguém fala das ruínas intactas, a cidade que não caiu.', points: 'ruinas_intactas' },
    ],
    gm: {
      situation: 'O Ancião (na verdade o Doutor Sebedius, um cientista do Projeto Éden) está fraco e confuso: não conta nada que você não queira que os PJs saibam. A fome divide os Chefões.',
      npcs: [{ name: 'O Ancião', role: 'líder da Arca', where: 'Casa do Ancião', wants: 'Que o Povo sobreviva sem saber de onde veio.' }],
      events: ['Uma briga por comida na Feira vira assunto da Assembleia.', 'O Ancião, num momento de lucidez, fala uma palavra: "Delta". E desmaia.'],
      eden: 'O Ancião é a ponta da meada. Nunca revela nada direto, mas reage a qualquer artefato do Éden que os PJs tragam.',
    },
  },

  // ------------------------------------------------ the five special sectors
  esp_estacao: {
    name: 'A Estação Pura',
    landmark: { name: 'A Chaminé', seen: 'Uma chaminé de concreto de trinta e cinco metros, de pé no meio de um lago com névoa, cercada de tanques e canos enferrujados.' },
    arrival: 'A água da Arca está secando. Dias atrás, uma expedição saiu atrás de uma ruína com água limpa sem fim e não voltou. Vocês são o grupo que foi buscá-la. Na manhã do terceiro dia, a névoa se abre: tanques, canos e uma chaminé enorme numa ilha, a uns cem metros da margem.',
    goal: 'Encontrar a primeira expedição e garantir água limpa para a Arca.',
    objectives: ['Chegar à ilha sem ser emboscado', 'Achar os sobreviventes da primeira expedição', 'Descobrir o que aconteceu com o Batedor Vorhan', 'Conseguir água: negociando, lutando ou fugindo'],
    rumors: [
      { text: 'A mulher morta lá no ninho da chaminé não era do Povo. Tinha um caderno com um desenho estranho na capa.', points: 'arca' },
      { text: 'Os pálidos da ilha trocam água por armas de fogo. Dizem que no navio encalhado se troca qualquer coisa.', points: 'esp_castelo' },
      { text: 'A água do lago escorre para um pântano ao sul. Lá vivem barqueiros que já viram o Profundo.', points: 'pantano' },
    ],
    gm: {
      situation: 'Os trabalhadores que ficaram mantendo a estação viraram Carniçais da Zona: cerca de 50, os "Puros", liderados por Lutrell. Mantêm as tradições (medir a água, limpar os filtros, banho no Tanque 3A toda noite). A primeira expedição foi dizimada: o Gavião do Lixo levou Vorhan para o ninho na chaminé; os sobreviventes Gargantua, Grit e Lambda estão entrincheirados na Sala de Controle. Os Puros preparam um ataque final. O lago é raso (um metro): dá para atravessar a pé.',
      npcs: [
        { name: 'Gargantua', role: 'Brutamonte, líder informal da expedição', where: 'Sala de Controle', wants: 'Recuperar o equipamento de Vorhan e expulsar os Puros.', token: { x: 104, y: 46, icon: 'enforcer', attrs: [5, 3, 2, 3], skills: { force: 1, fight: 2 }, gear: 'Machado sucateado, 2 balas', mutations: 'Homem-Fera' } },
        { name: 'Grit', role: 'Escravo de Vorhan', where: 'Sala de Controle', wants: 'Fugir da miséria da Arca. Pode virar aliado dos PJs.', token: { x: 106, y: 46, icon: 'slave', attrs: [3, 4, 2, 3], skills: { endure: 2, fight: 1 }, gear: 'Bastão com espinhos', mutations: 'Terror Mental' } },
        { name: 'Lambda', role: 'Engenhoqueira', where: 'Sala de Controle', wants: 'Aprender como a água é purificada. Aceita outras soluções além da guerra.', token: { x: 114, y: 47, icon: 'gearhead', attrs: [2, 2, 5, 3], skills: { comprehend: 2, heal: 1 }, gear: 'Pistola sucateada (3 canos), 5 balas', mutations: 'Ímã Humano' } },
        { name: 'Lutrell', role: 'líder dos Puros', where: 'Acampamento dos Puros, nos reservatórios', wants: 'Intrusos fora da ilha. Negocia: água em troca das armas de fogo e da promessa de nunca voltar.', token: { x: 150, y: 96, level: -1, icon: 'ghoul', attrs: [3, 3, 5, 3], skills: { shoot: 3, fight: 2, manipulate: 2, move: 2 }, gear: 'Faca sucateada, arco (7 flechas), papéis indicadores' } },
        { name: 'Gavião do Lixo', role: 'monstro', where: 'Ninho no topo da chaminé', wants: 'Caçar. Ataca no momento mais dramático e foge quando ferido.', token: { x: 154, y: 53, level: 1, icon: 'beast', attrs: [4, 4, 1, 1], skills: { fight: 2 } } },
        { name: 'O Profundo', role: 'Enxame de Vermes (Força 10)', where: 'Saguão dos poços', wants: 'Acorda com qualquer violência no saguão. Os Puros o veneram e o temem.' },
      ],
      events: [
        'Os Puros emboscam os PJs assim que pisam na ilha: tantos quanto os PJs, recuam ao primeiro ferido. É um aviso. Gargantua pode vir ao resgate.',
        'Gargantua, Grit e Lambda exigem água e grude, e querem alguém subindo a chaminé atrás de Vorhan.',
        'No ninho: Vorhan morto, rifle sucateado (2 canos, +2), 6 balas, 3 rações de comida, 5 de água, um artefato. E o esqueleto de uma humana sem mutação com o Diário.',
        'O Gavião do Lixo ataca: no ninho, na descida ou noutra hora dramática.',
        'Gargantua quer atacar os Puros de frente e exige que os PJs participem.',
        'Lutrell vem negociar à distância Curta. Gargantua nunca aceita o acordo.',
        'Se Lutrell se sentir ameaçado, os Puros atacam com tudo: fugir ou negociar é o sábio.',
        'Violência no saguão dos poços acorda O Profundo. Quem o derrotar ganha a gratidão eterna dos Puros.',
      ],
      eden: 'O DIÁRIO está no esqueleto da humana no ninho da chaminé. Gargantua exige ficar com tudo do ninho, Diário incluído. O Diário conta parte da história do Éden e tem o logotipo de Mimir.',
    },
  },

  esp_outra_arca: {
    name: 'A Outra Arca',
    landmark: { name: 'A torre acesa', seen: 'À noite, um arranha-céu arruinado se acende andar por andar, como na Velha Era. Dá para ver a vários setores de distância.' },
    arrival: 'O arranha-céu é cercado por um muro de carcaças de carro. No portão, um holofote corta o escuro; corpos de Carniçais apodrecem do lado de fora. Um tiro passa por cima das suas cabeças e uma voz grossa de mulher manda parar.',
    goal: 'Descobrir quem são os outros mutantes, e o que a Arca deles quer com a nossa.',
    objectives: ['Entrar em paz pelo portão', 'Ser levado ao Presidente', 'Descobrir de onde vem a carne seca', 'Decidir se revelam onde fica a sua Arca'],
    rumors: [
      { text: 'A Engenhoqueira deles, Naphta, fala de uma casamata misteriosa a alguns setores daqui. Seria o Éden?', points: 'arca' },
      { text: 'Os ônibus blindados da torre às vezes atacam Carniçais. Os Helldrivers odeiam concorrência nas estradas.', points: 'esp_helldrivers' },
      { text: 'As vigias trocam carne seca num povoado vazio, a meio dia de caminhada. Ninguém pergunta de que é a carne.', points: 'povoado' },
      { text: 'Os homens da torre que tentaram fugir foram para o leste, na direção da cratera. Nenhum voltou.', points: 'cratera' },
    ],
    gm: {
      situation: 'O Presidente governa como ditador: só ele pode ter filhos com as mulheres da Arca, porque não é mutante (é um Carniçal da Zona criado pelos cientistas do Éden). As mulheres mandam, os homens são escravos. A fome chegou cedo: caçam e comem Carniçais, e agora os homens "Doadores" são sacrificados. O Presidente vê na Arca dos PJs uma nova fonte de comida. Conteúdo pesado: suavize se precisar.',
      npcs: [
        { name: 'O Presidente', role: 'governante', where: 'Cobertura, 25º andar', wants: 'Grude para os filhos. Propõe aliança para descobrir onde fica a Arca dos PJs.', token: { x: 96, y: 58, level: 4, icon: 'chief', attrs: [3, 4, 5, 5], skills: { shoot: 4, fight: 2, manipulate: 5, move: 3 }, gear: 'Revólver (artefato, 5 balas)' } },
        { name: 'Beca', role: 'Brutamonte leal ao Presidente', where: 'Torre e portão', wants: 'Provar seu valor ao Presidente.', token: { x: 92, y: 66, icon: 'enforcer', attrs: [5, 4, 2, 3], skills: { shoot: 3, fight: 4, move: 2 }, gear: 'Rifle sucateado (3 canos, 6 balas), bastão com espinhos', mutations: 'Quatro Braços, Reflexos Extremos' } },
        { name: 'Noia', role: 'Batedora', where: 'Posto das vigias', wants: 'Derrubar o Presidente em segredo. Usaria os PJs para começar a revolta.', token: { x: 66, y: 38, icon: 'stalker', attrs: [3, 5, 4, 2], skills: { scout: 2, shoot: 4, heal: 2, move: 2 }, gear: 'Rifle sucateado, faca', mutations: 'Sopro de Fogo' } },
        { name: 'Jiló', role: 'escravo de Noia', where: 'Matadouro, no porão da torre (trabalha lá)', wants: 'Não virar Doador. Pode entregar Noia ao Presidente.', token: { x: 108, y: 73, level: -1, icon: 'slave', attrs: [5, 3, 2, 2], skills: { fight: 2, move: 2, endure: 4 }, gear: 'Lança sucateada, placa de trânsito (artefato)', mutations: 'Papa-Podridão' } },
        { name: 'Naphta', role: 'Engenhoqueira', where: 'Garagem dos ônibus, no porão da torre', wants: 'Ganhar a confiança dos PJs (ordem do Presidente), mas é gentil e pode virar amiga.', token: { x: 112, y: 99, level: -1, icon: 'gearhead', attrs: [2, 3, 5, 3], skills: { shoot: 3, fight: 1 }, gear: 'Corrente de bicicleta, pistola sucateada (2 canos, 4 balas)', mutations: 'Patocinese' } },
      ],
      events: [
        'Os PJs são esfregados com água fervente (descontaminação) e levados ao Presidente pelo elevador movido à mão pelos Doadores. Ele fala com mulheres, ignora homens, e propõe uma "nova era".',
        'Naphta procura um Engenhoqueiro ou Cronista, mostra a garagem de artefatos e fala de uma casamata a alguns setores.',
        'Um Doador ensanguentado foge pelo portão e é morto do muro. Pode ser a gota d’água de uma revolta.',
        'Se descobrir onde fica a Arca dos PJs, o Presidente cerca a Arca com três ônibus blindados (Nível de Batalha 3) e exige dez mutantes como "escravos". E volta pedindo mais.',
      ],
      eden: 'A CÂMERA DE VÍDEO pode estar entre os artefatos da garagem (sugestão). Naphta é quem a mostra: o vídeo revela que o Éden é o Centro de Comando Delta e como é o portão.',
    },
  },

  esp_culto_nova: {
    name: 'O Culto Nova',
    landmark: { name: 'A grande chapa', seen: 'No meio do matagal, uma chapa de metal redonda de dez metros no chão. De vez em quando ela desliza, e uma nuvem de vapor sobe do fundo.' },
    arrival: 'Barracos de teto ondulado, cheiro de estrume, porcos mutantes grunhindo. Um mutante corcunda de traços de lagarto passa entre os chiqueiros. Então a grande chapa range, se abre, e mutantes pálidos de robe sobem cantando, em transe.',
    goal: 'Entender o que o culto guarda debaixo da chapa, e impedir que o Fim dos Tempos chegue à Arca.',
    objectives: ['Passar pelo Ohm e achar a escotilha', 'Descobrir o que há no silo', 'Encontrar Abbetina, a sacerdotisa grávida', 'Impedir o lançamento, ou fugir antes dele'],
    rumors: [
      { text: 'Os de robe compram artefatos estranhos no navio encalhado. Pagam bem, em silêncio.', points: 'esp_castelo' },
      { text: 'Bebês deixados sozinhos na Zona, enrolados em pano, longe de tudo. Ninguém sabe de quem.', points: 'mata_morta' },
      { text: 'O Ohm trouxe os primeiros porcos de uma fazenda abandonada no campo. Diz que lá ainda há sementes.', points: 'campo' },
    ],
    gm: {
      situation: 'Plutônia, mutante psiônica de outra Arca, fundou o culto Nova e o levou a um silo de mísseis funcional. Prega que uma criança luminescente anunciará o Fim dos Tempos, quando a luz sagrada limpará o mundo. Só conseguem filhos com humanos: compraram o procriador Verter. Os bebês que não brilham são abandonados na Zona. Abbetina está grávida e não vai entregar o filho. Plutônia ativou o lançamento e escolhe um alvo; distribui "pílulas sagradas" (sedativos) para calar as dúvidas. 20 cultistas psiônicos.',
      npcs: [
        { name: 'Ohm', role: 'criador de porcos', where: 'Barraco do Ohm, vigia a escotilha', wants: 'Ser aceito. Cansado de ser de segunda classe, pode se vingar dos cultistas. Ainda ama Plutônia, e os porcos.', token: { x: 62, y: 64, icon: 'beast', attrs: [5, 3, 3, 2], skills: { fight: 3, move: 2 }, gear: 'Faca sucateada, máscara de gás (artefato)', mutations: 'Reptiliano' } },
        { name: 'Plutônia', role: 'líder do culto', where: 'Templo subterrâneo', wants: 'Morrer mártir no Fim dos Tempos. Carrega a chave de lançamento.', token: { x: 92, y: 92, level: -1, icon: 'oracle', attrs: [3, 5, 5, 5], skills: { shoot: 3, comprehend: 3, manipulate: 4, move: 3 }, gear: 'Granada, sedativos (artefato), chave de lançamento', mutations: 'Pirocinese, Titeriteiro' } },
        { name: 'Abbetina', role: 'sacerdotisa grávida', where: 'Templo subterrâneo', wants: 'Derrubar Plutônia ou fugir antes de o filho nascer. Pode libertar os PJs presos.', token: { x: 116, y: 84, level: -1, icon: 'cultist', attrs: [3, 1, 3, 4], skills: { heal: 3, fight: 1, move: 2 }, gear: 'Revista (artefato)', mutations: 'Patocinese' } },
        { name: 'Verter', role: 'procriador humano', where: 'Templo subterrâneo', wants: 'Manter o privilégio. Vaidoso, alegre, covarde, sem memória.', token: { x: 118, y: 70, level: -1, icon: 'arkmutant', attrs: [3, 2, 2, 5], skills: { move: 2 } } },
      ],
      events: [
        'A chapa desliza com estrondo: vapor, cantos, cultistas em transe. Se atacados, se defendem com mutações e voltam ao silo; tentam capturar vivos.',
        'Um PJ com Luminescência é tomado por criatura sagrada: todos se ajoelham e dão presentes. Plutônia se sente ameaçada.',
        'PJs capturados são interrogados (viram humanos sem mutação?) e acorrentados ao silo para queimar no lançamento.',
        'Abbetina pede ajuda para se livrar de Plutônia, mesmo que seja matando.',
        'Plutônia decreta o Fim dos Tempos em poucos dias. O culto reza sem parar. Pressionada, ela lança mesmo sem a criança.',
        'O míssil: o setor atingido e os vizinhos são arrasados; até dez setores de distância, cada um sofre (10 − distância) pontos de Podridão, e a área fica com Podridão 2.',
      ],
      eden: 'O CARTÃO DE IDENTIFICAÇÃO ("Segurança de Éden") pode estar com Plutônia, que guarda uma pista do Éden (sugestão). Abbetina troca a pista por ajuda.',
    },
  },

  esp_helldrivers: {
    name: 'Os Helldrivers',
    landmark: { name: 'O Estacionamento', seen: 'De longe, um prédio cúbico de oito andares abertos no horizonte. O ronco de motores não para nunca.' },
    arrival: 'Arame farpado, placas vermelhas de PARE furadas de bala, restos de bichos e de gente apodrecendo no chão. Lá dentro, dezenas de moicanos coloridos e couro preto: mexendo em carros, levantando peso, bebendo em volta da fogueira.',
    goal: 'Saber o que os Helldrivers querem da Zona, antes que venham buscar na Arca.',
    objectives: ['Observar a base sem ser visto', 'Descobrir onde ficam os prisioneiros', 'Achar uma brecha: bebedeira, briga interna ou aliança com Ilona'],
    rumors: [
      { text: 'Os Helldrivers vieram do deserto de cinzas. Lá ainda há postos com combustível enterrado, e eles voltam para buscar.', points: 'deserto' },
      { text: 'Os batedores da Ilona saqueiam as ruínas que desabam ao norte. Quem chega antes fica com o que cai.', points: 'ruinas_desabando' },
      { text: 'Os Helldrivers rondam o navio dos Mecânicos. Alguém quer aquele mercado.', points: 'esp_castelo' },
    ],
    gm: {
      situation: 'Um bando de exilados de várias Arcas liderado por Ilona, a Necrófaga, que achou um estacionamento cheio de veículos funcionais. Saqueiam povoados cada vez mais longe; comida e escravos estão acabando. ~75 pessoas: 50 Helldrivers (Brutamontes, Engenhoqueiros, Batedores; Sopro de Fogo, Homem-Fera e Rastreador são comuns) e 25 escravos, 10 acorrentados no subsolo. Poço de água limpa atrás da garagem, grude no último andar.',
      npcs: [
        { name: 'Ilona, a Necrófaga', role: 'líder', where: 'Trailer blindado / sua moto', wants: 'Poder e artefatos. Sádica estrategista; resolve conflitos matando.', token: { x: 144, y: 95, icon: 'helldriver', attrs: [5, 5, 3, 4], skills: { shoot: 4, fight: 3, move: 4 }, gear: 'Moto, binóculos, bombona, mapa de estradas queimado, rifle de caça (artefatos)', mutations: 'Necrófaga' } },
        { name: 'Gaffa', role: 'guarda-costas', where: 'Bar nas rampas do estacionamento', wants: 'Ilona. Obcecada, ciumenta e sanguinária.', token: { x: 80, y: 74, level: 1, icon: 'helldriver', attrs: [2, 4, 3, 3], skills: { shoot: 4, fight: 3, move: 4 }, gear: 'Moto, capacete de hóquei (artefato), pistola e faca sucateadas', mutations: 'Velocista' } },
        { name: 'Raff', role: 'ladrão esquecido', where: 'Ninho de tiro no último andar', wants: 'Só os próprios bolsos. Concorda com todos, não é leal a ninguém.', token: { x: 116, y: 76, level: 2, icon: 'exile', attrs: [2, 4, 2, 2], skills: { fight: 1, move: 4 }, gear: 'Chave inglesa (artefato)', mutations: 'Ímã Humano' } },
      ],
      events: [
        'Sete mutantes da Arca são capturados, um deles ligado a um PJ (talvez um Chefão). Os PJs planejam o resgate; um ou dois já foram vendidos a outras facções.',
        'Bebedeira tremenda: metade do bando dormindo. Dá para entrar, roubar e soltar escravos, até alguém acordar.',
        'Duas facções rivais se enfrentam com veículos dentro da base. Um tanque explode, o fogo se espalha e a fumaça atrai outra facção para o ataque.',
      ],
      eden: 'O cofre da Ilona (subsolo) guarda um mapa rodoviário com uma rota marcada até um navio de ferro afundado: é a pista para o TOCA-FITAS, que fica no rádio do submarino dos sáurios. Sem o arco dos sáurios na campanha, ponha o Toca-fitas aqui, no cofre.',
    },
  },

  esp_castelo: {
    name: 'Castelo da Ferrugem',
    landmark: { name: 'O navio encalhado', seen: 'Numa baía escura, uma parede de metal enferrujado sai da água: um navio de passageiros enorme, encalhado, com duas chaminés.' },
    arrival: 'Canoas e botes entram e saem por uma abertura na popa. No convés, lá no alto, figuras do tamanho de crianças observam vocês. Na ponta do cais, uma chapa rebitada: armas ficam na porta.',
    goal: 'Negociar, trocar informação e descobrir quem quer derrubar o Castelo.',
    objectives: ['Entregar as armas aos Grandões e pagar a taxa', 'Negociar no Mercado com as facções da Zona', 'Descobrir por que o navio está afundando', 'Ajudar Nikkil, ou lucrar com a queda'],
    rumors: [
      { text: 'Ylora mapeia a Zona com a irmã. A irmã ficou desenhando nas ruínas tomadas pelo mato e ainda não voltou.', points: 'ruinas_encobertas' },
      { text: 'Os Mecânicos buscam engrenagens nas fábricas abandonadas. Dizem que lá ainda há máquinas que giram sozinhas.', points: 'fabricas' },
      { text: 'Um rumor diz que há um tesouro escondido no navio: um artefato de vida longa. Uma facção acreditou.', points: 'esp_helldrivers' },
      { text: 'Os pálidos da ilha da névoa vendem água limpa aqui, às vezes. Nunca dizem de onde vem.', points: 'esp_estacao' },
    ],
    gm: {
      situation: 'Posto comercial neutro num navio encalhado, lar dos Mecânicos: 30 mutantes de até 1,20 m, sobreviventes de uma Arca perdida. Vivem nos conveses de cima; os de baixo são um labirinto com armadilhas de lanças que só disparam com o peso de um adulto (achar: Observar procurando; evitar: Mover −2 ou 4 a 8 dados, dano 1). Venenos de zarabatana. O casco está desmoronando por baixo, e alguém sabotou o casco: a Grandona Roggi é espiã de uma facção que quer o mercado.',
      npcs: [
        { name: 'Nikkil', role: 'líder dos Mecânicos', where: 'Mercado / cabine', wants: 'Trocas justas e salvar o Castelo. Desconfia de estranhos.', token: { x: 88, y: 64, icon: 'merchant', attrs: [1, 4, 5, 5], skills: { shoot: 2, comprehend: 3, heal: 3, sneak: 4, move: 4 }, mutations: 'Telepatia' } },
        { name: 'Elwith', role: 'capitã do Brasão de Aço', where: 'Doca do Brasão de Aço', wants: 'Explorar a Zona: acha que um dia terão de sair do navio.', token: { x: 20, y: 98, icon: 'stalker', attrs: [1, 5, 5, 3], skills: { scout: 3, shoot: 4, knowzone: 3, heal: 3, move: 4 }, gear: 'Rifle sucateado (2 canos, 7 balas), o barco a vapor', mutations: 'Reflexos Extremos' } },
        { name: 'Ylora', role: 'Cronista e professora', where: 'Observatório na ponte de comando', wants: 'Conhecimento por si só. Fala demais.', token: { x: 126, y: 58, level: 1, icon: 'chronicler', attrs: [1, 4, 5, 4], skills: { comprehend: 3, heal: 4, move: 3 }, gear: 'Livros, papel, canetas', mutations: 'Asas de Inseto' } },
        { name: 'Roggi', role: 'Grandona (traidora)', where: 'Alojamento dos Grandões', wants: 'Status no novo mercado depois que o Castelo cair.', token: { x: 138, y: 84, icon: 'enforcer', attrs: [5, 4, 2, 2], skills: { shoot: 2, fight: 4 }, gear: 'Pistola sucateada, 3 balas', mutations: 'Necrófaga' } },
        { name: 'Elli, Tir e Cad', role: 'Grandões', where: 'Guarita e Mercado', wants: 'Companhia, grude e birita. Expulsam para sempre quem quebra as regras.' },
      ],
      events: [
        'O Brasão de Aço com problema no motor, ou sob ataque: quem ajuda os Mecânicos é convidado ao Castelo.',
        'Um trovão sacode o navio, que se inclina. Visitantes fogem. Nikkil admite que o Castelo desmorona de baixo para cima, e que o casco foi sabotado.',
        'Nikkil pede ajuda: mandar Elwith no Brasão de Aço atrás de vigas e químicos para o casco.',
        'A facção inimiga ataca. Roggi abre a grade por dentro.',
      ],
      eden: 'Nenhum artefato do Éden fica aqui: o Castelo é onde as pistas se cruzam. Ylora sabe ler coordenadas da Velha Era e pode localizar os centros de comando do Toca-fitas.',
    },
  },

  // ------------------------------------------------- the Zone environments
  campo: {
    name: 'Campo',
    landmark: { name: 'O Silo Horizonte', seen: 'Um silo de grãos alto domina as plantações mortas, com um moinho parado ao lado.' },
    arrival: 'Cercas caídas, plantações que ninguém colhe há gerações, espantalhos ainda de guarda. Numa casa de fazenda, alguém deixou a mesa posta.',
    goal: 'Achar grude: sementes, adega, qualquer coisa que ainda cresça.',
    objectives: ['Revistar a casa dos Vale e a adega', 'Ver o que há no silo', 'Levar sementes para as hortas da Arca'],
    rumors: [{ text: 'Os porcos de um criador corcunda, lá no matagal, são gordos demais para esta Zona.', points: 'esp_culto_nova' }],
    gm: { situation: 'Um setor de recursos, sem ameaça fixa. As pistas escritas contam a família Vale e as entregas de água às quintas.', npcs: [], events: ['Um bicho fez toca no silo.', 'Chuva ácida na hora da colheita.'], eden: '' },
  },
  cratera: {
    name: 'Cratera Enorme',
    landmark: { name: 'A torre do relógio', seen: 'Na borda de uma cratera gigante, uma torre de relógio inclinada. Todos os relógios pararam na mesma hora.' },
    arrival: 'O chão desce em degraus de vidro derretido até um lago parado no fundo. Um posto de observação abandonado vigia a borda.',
    goal: 'Descobrir o que caiu aqui, e se ainda há algo no fundo.',
    objectives: ['Explorar o acampamento de escavação', 'Descer ao laboratório enterrado', 'Sair antes que a Podridão pese'],
    rumors: [{ text: 'Uma voz no rádio do posto pede que ninguém olhe para cima. Dizem que numa torre acesa, longe daqui, há gente que nunca sai à noite.', points: 'esp_outra_arca' }],
    gm: { situation: 'Podridão alta perto do fundo. Bom lugar para artefatos e para ameaças da Zona.', npcs: [], events: ['Um deslizamento de vidro na borda.'], eden: '' },
  },
  deserto: {
    name: 'Deserto de Cinzas',
    landmark: { name: 'A estação de rádio', seen: 'A antena de uma estação de rádio se ergue sobre um mar de cinzas e um engarrafamento de carros soterrados.' },
    arrival: 'Cinza até os joelhos. Uma rodovia inteira de carros parados, nariz com rabo, como no dia em que a cinza veio.',
    goal: 'Atravessar o deserto e achar o que o vento descobriu.',
    objectives: ['Achar abrigo antes da tempestade', 'Entrar na garagem soterrada', 'Ouvir a fita da estação de rádio'],
    rumors: [{ text: 'Os motores dos Helldrivers deixam rastros na cinza. Eles vieram daqui e foram para o sul.', points: 'esp_helldrivers' }],
    gm: { situation: 'Calor, sede e tempestades de cinza. Água é o problema.', npcs: [], events: ['Tempestade de cinzas: visibilidade zero.'], eden: 'A estação de rádio é um bom lugar para os PJs ouvirem falar de "centros de comando" (sem coordenadas).' },
  },
  fabricas: {
    name: 'Fábricas Abandonadas',
    landmark: { name: 'A Central elétrica', seen: 'Chaminés de fábrica e o esqueleto de uma central elétrica. Às vezes, uma luz pisca lá dentro.' },
    arrival: 'Galpões enormes, esteiras paradas, um relógio de ponto que ainda guarda o último turno da noite.',
    goal: 'Sucata, peças e o mistério do turno da noite.',
    objectives: ['Revistar a linha de montagem', 'Descer à casa das turbinas', 'Seguir o rastro do funcionário 047'],
    rumors: [{ text: 'Dizem que no navio encalhado os pequenos pagam qualquer coisa por vigas de aço inteiras.', points: 'esp_castelo' }],
    gm: { situation: 'Setor de sucata e peças. As pistas escritas formam o fio do funcionário 047 (campanha do mestre).', npcs: [], events: ['Algo se mexe na central elétrica.'], eden: '' },
  },
  mata_densa: {
    name: 'Mata Densa',
    landmark: { name: 'A cascata', seen: 'Copas tão fechadas que é noite ao meio-dia. Só se ouve a cascata.' },
    arrival: 'Raízes do tamanho de muros, cipós, e um silêncio que não é de paz.',
    goal: 'Achar o caminho pela mata e o que ela esconde.',
    objectives: ['Achar a ponte dos vigias', 'Entrar na gruta atrás da cascata'],
    rumors: [{ text: 'Caçadores viram mutantes de robe atravessando a mata em fila, cantando baixinho.', points: 'esp_culto_nova' }],
    gm: { situation: 'Ameaças da Zona: árvores assassinas, bichos.', npcs: [], events: ['Uma árvore se mexe.'], eden: '' },
  },
  mata_morta: {
    name: 'Mata Morta',
    landmark: { name: 'A torre dos sinos', seen: 'Troncos negros e uma torre de sinos queimada, que ainda toca com o vento.' },
    arrival: 'Cinzas antigas, árvores mortas de pé, uma vila queimada. Nada canta aqui.',
    goal: 'Atravessar a mata morta e descobrir o que a queimou.',
    objectives: ['Revistar a vila queimada', 'Descer ao ossário'],
    rumors: [{ text: 'Achamos um embrulho de pano numa pedra, longe de tudo. Os de robe passam por aqui.', points: 'esp_culto_nova' }, { text: 'Depois das árvores mortas, a mata fica verde de novo, verde demais. Quem entra fala de uma cascata.', points: 'mata_densa' }, { text: 'Ao sul, um matagal de casas engolidas pelas plantas. Os de robe colhem ervas lá.', points: 'matagal' }],
    gm: { situation: 'Setor triste e perigoso. Bom para encontrar os bebês abandonados pelo Culto Nova.', npcs: [], events: ['Choro de bebê ao longe.'], eden: '' },
  },
  matagal: {
    name: 'Matagal',
    landmark: { name: 'A estufa de vidro', seen: 'Mato alto até o peito, e no meio uma estufa de vidro que reflete o sol.' },
    arrival: 'Um bairro engolido pelo mato. Brinquedos num parquinho, bicicletas numa oficina.',
    goal: 'Achar o que ainda cresce, e a entrada da drenagem.',
    objectives: ['Entrar na estufa', 'Descer à galeria pluvial'],
    rumors: [{ text: 'Num matagal mais ao longe há uma chapa de metal enorme no chão. Às vezes ela respira.', points: 'esp_culto_nova' }],
    gm: { situation: 'Setor calmo, bom para respirar entre perigos.', npcs: [], events: ['Vespas da Zona no jardim.'], eden: '' },
  },
  pantano: {
    name: 'Pântano',
    landmark: { name: 'A estação de bombeamento', seen: 'Palafitas na névoa e uma estação de bombeamento que ainda gira.' },
    arrival: 'Lama, juncos e casas sobre estacas. A água tem cheiro de ferrugem.',
    goal: 'Atravessar o pântano e descobrir de onde vem a força da bomba.',
    objectives: ['Explorar a aldeia das palafitas', 'Descer à casa das bombas'],
    rumors: [{ text: 'Seguindo a água para o norte, há um lago com uma ilha e uma chaminé. A água lá é limpa.', points: 'esp_estacao' }],
    gm: { situation: 'Peixes da Podridão e lama.', npcs: [], events: ['Algo grande nada sob as palafitas.'], eden: '' },
  },
  povoado: {
    name: 'Povoado',
    landmark: { name: 'A igreja da praça', seen: 'A torre de uma igreja sobre telhados afundados.' },
    arrival: 'Uma cidadezinha parada no tempo: mercearia, escola, correios. Tudo vazio, tudo arrumado.',
    goal: 'Revistar o povoado e o que está sob a praça.',
    objectives: ['Revistar a mercearia e a clínica', 'Abrir a cripta e o cofre'],
    rumors: [{ text: 'Um viajante viu luzes num arranha-céu, à noite, como se a Velha Era não tivesse acabado.', points: 'esp_outra_arca' }],
    gm: { situation: 'Setor de recursos. Bom para Carniçais da Zona.', npcs: [], events: ['Um sino toca sozinho.'], eden: '' },
  },
  ruinas_desabando: {
    name: 'Ruínas Desabando',
    landmark: { name: 'A ponte dos cabos', seen: 'Uma ponte de cabos partida no meio, sobre prédios que desabam devagar.' },
    arrival: 'Prédios sem fachada, varandas penduradas, poeira caindo o tempo todo.',
    goal: 'Achar artefatos antes que o resto caia.',
    objectives: ['Atravessar a passagem do viaduto', 'Descer ao subsolo do estacionamento'],
    rumors: [{ text: 'Os Helldrivers saqueiam ruínas assim. O estacionamento deles é o único prédio que não cai.', points: 'esp_helldrivers' }, { text: 'Mais adiante as ruínas não caem, apodrecem: cinema, supermercado, uma estação de metrô.', points: 'ruinas_deterioradas' }],
    gm: { situation: 'Desabamentos: role Mover para não ser soterrado.', npcs: [], events: ['Desabamento.'], eden: '' },
  },
  ruinas_deterioradas: {
    name: 'Ruínas Deterioradas',
    landmark: { name: 'O cinema Última Sessão', seen: 'O letreiro de um cinema, ainda de pé numa avenida de lojas saqueadas.' },
    arrival: 'Uma avenida de lojas, cinema, hotel e farmácia. Tudo saqueado, ou quase.',
    goal: 'Sucata e artefatos da Velha Era.',
    objectives: ['Revistar a farmácia', 'Descer à plataforma do metrô'],
    rumors: [{ text: 'No metrô vivem morlocks. Dizem que eles também procuram uma porta que leva ao Éden.', points: 'arca' }],
    gm: { situation: 'Setor clássico de ruínas: artefatos e ameaças.', npcs: [], events: ['Ratos da Zona.'], eden: '' },
  },
  ruinas_encobertas: {
    name: 'Ruínas Encobertas',
    landmark: { name: 'O jardim botânico', seen: 'Uma cúpula de vidro tomada por trepadeiras no meio de prédios verdes.' },
    arrival: 'A floresta engoliu a cidade. Livros com raízes, teatros com árvores no palco.',
    goal: 'Achar o banco de sementes.',
    objectives: ['Explorar a biblioteca das raízes', 'Abrir o banco de sementes'],
    rumors: [{ text: 'Uma Cronista do navio encalhado passou por aqui desenhando mapas.', points: 'esp_castelo' }],
    gm: { situation: 'Plantas da Zona.', npcs: [], events: ['Esporos.'], eden: '' },
  },
  ruinas_intactas: {
    name: 'Ruínas Intactas',
    landmark: { name: 'A torre de retransmissão', seen: 'Uma torre de retransmissão sobre uma cidade estranhamente inteira.' },
    arrival: 'Ruas limpas, mesas reservadas, máquinas ligadas. A cidade espera alguém que nunca chega.',
    goal: 'Descobrir por que esta cidade está inteira.',
    objectives: ['Entrar no hospital', 'Abrir o apartamento 047', 'Subir na torre de retransmissão'],
    rumors: [{ text: 'A torre de retransmissão capta uma transmissão de emergência que repete números. Falta um aparelho para ouvir inteira.', points: 'esp_helldrivers' }],
    gm: { situation: 'Setor de mistério; parte do fio do 047 (campanha do mestre).', npcs: [], events: ['Uma máquina liga sozinha.'], eden: 'A torre pode receber a transmissão do Toca-fitas em pedaços, sem as coordenadas.' },
  },

  // the end of the Éden trail (book: Projeto Éden). Only reached with the three
  // artifacts: the Toca-fitas gives the coordinates, the Câmera shows that
  // Delta is the Éden, the Cartão opens the gate. Maps: scripts/world/special*.mjs
  esp_delta: {
    name: 'Centro de Comando Delta',
    landmark: { name: 'O portão na rocha', seen: 'Uma encosta de pedra cinza e, cortado nela, um retângulo de aço liso demais para a Zona. Uma estrada de carros mortos leva até ele.' },
    arrival: 'O ar fica limpo de repente. A estrada termina num pátio de concreto diante de um portão de aço na rocha. Uma luzinha vermelha pisca num leitor, e lá em cima uma câmera gira, devagar, e olha para vocês.',
    goal: 'Entrar no Éden, descobrir o que o Projeto fez com o mundo e com vocês, e decidir o que fazer com isso.',
    objectives: ['Abrir o portão com o cartão', 'Atravessar o túnel e a garagem', 'Explorar o Círculo Superior e achar o diário de bordo', 'Descer ao Círculo Inferior e encontrar a Dra. Retzius', 'Escolher: subir no foguete ou voltar para a Arca com o que aprenderam'],
    rumors: [
      { text: 'Os catadores que esperavam no portão falavam de uma usina de água limpa num lago, que bebe da mesma fonte que a montanha.', points: 'esp_estacao' },
      { text: 'Um rádio na torre ainda chama, de vez em quando, a Arca que os Helldrivers saquearam primeiro.', points: 'esp_helldrivers' },
    ],
    gm: {
      situation: 'O Éden: o abrigo do Projeto Mimir. O portão abre com o cartão (a câmera reconhece quem o porta). Túnel de 200 m com carros de quem chegou tarde, garagem, portas blindadas. Círculo Superior: corredor em anel, dormitórios para 5000 nunca usados, refeitório, enfermaria, armazém, incinerador e a Ponte de Comando com o homem de smoking e o diário de bordo. Escada (cartão) desce 30 m ao Círculo Inferior, de luz azul e logotipos de Mimir: Sala de Controle (contagem de 10 min do foguete), Laboratório de Genética, Criônica (três assistentes congelados), Berçário, Ala de Celas, Crematório, aposentos dos cientistas com a foto do Ancião, Reator (Podridão 3) e saída de emergência. Armadilhas: choque, gás e micro-ondas nos corredores. O foguete fica no poço central. Final: subir no foguete com a Dra. Retzius, ou voltar para casa com o saber do Éden (+2D6 em Tecnologia e em Cultura).',
      npcs: [
        { name: 'Dra. Retzius', role: 'última cientista do Projeto', where: 'Sala de Controle, Círculo Inferior', wants: 'Terminar o projeto: lançar o foguete com os melhores espécimes. Fala com calma e acha que os PJs são dela.', token: { x: 96, y: 34, level: -3, icon: 'oracle', attrs: [3, 4, 5, 3], skills: { shoot: 3, comprehend: 5, heal: 4, move: 2 }, gear: 'Traje de proteção (proteção 3), pistola maser (artefato)' } },
        { name: 'Ômegas', role: 'dez mutantes de escamas cinza, com sonar', where: 'Soltos no Círculo Inferior; ninho no Berçário', wants: 'Caçar no escuro. Obedecem a Retzius enquanto ela estiver viva.', token: { x: 140, y: 106, level: -3, icon: 'beast', attrs: [5, 4, 2, 1], skills: { fight: 3, scout: 3, move: 3 }, gear: 'Garras (dano 2), armadura 6', mutations: 'Parasita, Sonar' } },
        { name: 'Titã', role: 'lesma de três metros', where: 'Reator', wants: 'Comer o que chegar perto. Ninguém sabe por que ela não morre da Podridão.', token: { x: 46, y: 38, level: -3, icon: 'beast', attrs: [10, 2, 1, 1], skills: { fight: 5 } } },
        { name: 'Endel', role: 'mutante Alfa escondido', where: 'Dormitórios, Círculo Superior', wants: 'Fugir do Éden. Conhece os corredores e as armadilhas; troca isso por uma saída.', token: { x: 72, y: 12, level: -2, icon: 'arkmutant', attrs: [3, 4, 4, 4], skills: { sneak: 3, scout: 3, move: 3 } } },
        { name: 'Melvind', role: 'assistente acordado', where: 'Criônica', wants: 'Acordar os colegas congelados. Tem medo da Retzius e dos Ômegas.', token: { x: 150, y: 76, level: -3, icon: 'chronicler', attrs: [2, 3, 4, 3], skills: { comprehend: 3, heal: 2 } } },
      ],
      events: [
        'O portão abre e uma voz gravada dá boas-vindas "aos convocados do Projeto Éden". Um minuto depois, ele fecha sozinho.',
        'As luzes do corredor apagam. No escuro, cliques ritmados: os Ômegas usam sonar. Quem estiver com lanterna é visto primeiro.',
        'Endel aparece entre os beliches e pede para ir junto. Ele sabe onde estão as armadilhas.',
        'A Dra. Retzius fala pelos alto-falantes, chamando os PJs pelo número das fichas.',
        'Alguém aperta o botão: a contagem de dez minutos começa e o poço se enche de vapor.',
      ],
      eden: 'Fim da trilha: aqui chegam o Toca-fitas (coordenadas), a Câmera (o portão) e o Cartão (as portas). A foto nos aposentos dos cientistas revela que o Ancião foi da Equipe Mimir. Voltar para a Arca dá +2D6 em Tecnologia e em Cultura (painel 🧭 Campanha, aba Éden).',
    },
  },
};

// the Compêndio da Zona I places (compendium-lore.js) share the same shape
Object.assign(LORE, ARC_LORE);

// bridges from the atlas into the Compêndio, so its places are found the same
// way as the others: by rumours heard elsewhere
const BRIDGES = {
  esp_castelo: { text: 'A Elwith diz que, rio abaixo, lagartos de pé vivem dentro de um barco de ferro encalhado numa ilha.', points: 'cz_saurios' },
  cratera: { text: 'Na borda da cratera, peregrinos passam em fila rumo a um ovo de prata que responde perguntas.', points: 'cz_oraculo' },
  pantano: { text: 'Uma jardineira da Arca levou daqui uma semente quente como um ovo. Ninguém viu de onde ela veio.', points: 'cz_semente' },
  povoado: { text: 'Uma família de cerca branca convida qualquer um para jantar. Quem aceitou não voltou para contar.', points: 'cz_fazenda' },
};
for (const [env, r] of Object.entries(BRIDGES)) if (LORE[env] && !LORE[env].rumors.some((x) => x.points === r.points)) LORE[env].rumors.push(r);

// the public part for players; everything for the GM
export function loreFor(env, isGM) {
  const l = LORE[env];
  if (!l) return null;
  if (isGM) return l;
  const { gm, ...pub } = l;
  return pub;
}

// the rumours a notice board shows in a place: its own, then the Ark's
export function placeRumours(env) {
  return (LORE[env]?.rumors || []).map((r) => r.text);
}
