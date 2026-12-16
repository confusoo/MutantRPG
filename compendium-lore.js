// The story of each Compêndio da Zona I place, in the same shape as the atlas
// lore (zone-lore.js: name, landmark, arrival, goal, objectives, rumors, and a
// GM-only part). zone-lore.js adds these to its LORE so the arrival card and
// the GM's Roteiro panel show them too. All text is this table's own.
export const ARC_LORE = {
  cz_saurios: {
    name: 'Ilha da Mãe-Casco',
    landmark: { name: 'Mãe-Casco', seen: 'Um casco enorme de ferro enferrujado, encalhado de lado na ilha, com uma torre que aponta para o céu.' },
    arrival: 'O vento traz cheiro de sal e de peixe seco. Do outro lado de um vau de pedras, uma ilha. No meio dela, deitado na areia como um bicho morto, um barco de ferro do tamanho de uma rua. Figuras de pé, com caudas, andam em volta dele.',
    goal: 'Descobrir quem vive no casco e o que fazer com ele: aliança, comércio ou saque.',
    objectives: ['Atravessar o Vau das Pedras', 'Falar com a Matriarca Tssarah', 'Descobrir o que os Piratas da Sucata querem', 'Descer na Mãe-Casco', 'Decidir o destino dos Ovos de Ferro'],
    rumors: [
      { text: 'Um peregrino diz que o Oráculo do Ovo de Prata "sabe de um barco que veio sozinho".', points: 'cz_oraculo' },
      { text: 'Os piratas compram comida de uma família de fazendeiros que "nunca falta carne".', points: 'cz_fazenda' },
      { text: 'Uma mulher do Castelo da Ferrugem manda recados de barco para uma capitã de batom vermelho.', points: 'esp_castelo' },
    ],
    gm: {
      situation: 'Um submarino abandonado por quarentena encalhou na ilha numa tempestade. Uma tribo de sáurios (lagartos que fugiram de um laboratório rio acima) vive nele e em volta dele, e chama o casco de Mãe-Casco. Os torpedos na proa são os "Ovos de Ferro", sagrados. Os Piratas da Sucata da Capitã Marola acamparam na praia norte: querem o cobre, os motores e, sobretudo, os torpedos, para cobrar pedágio de toda a costa. Prenderam Ssil, irmão de Kesh, e querem trocá-lo por um ovo. Na próxima lua cheia (três ou quatro dias) chegam mais jangadas e eles atacam com fogo.',
      npcs: [
        { name: 'Matriarca Tssarah', role: 'Chefe dos sáurios (chefe 3×3)', where: 'Choça da Matriarca', wants: 'Proteger os ovos e a Mãe-Casco. Aceita aliados que expulsem os piratas; luta até a morte perto dos ovos.' },
        { name: 'Olho-do-Periscópio', role: 'Xamã', where: 'Toca do xamã; de noite, no periscópio', wants: 'Que ninguém acorde os Ovos de Ferro. Sabe quando as jangadas chegam. Cura com lodo do reator.' },
        { name: 'Kesh', role: 'Jovem intérprete', where: 'Perto da fogueira do conselho', wants: 'Salvar o irmão Ssil da gaiola dos piratas. Fala um pouco a língua dos mutantes.' },
        { name: 'Velho Hssiv', role: 'Contador de marés', where: 'Fogueira do conselho', wants: 'Contar a história do povo. Sabe onde fica o laboratório de onde vieram.' },
        { name: 'Capitã Marola', role: 'Líder dos Piratas da Sucata', where: 'Acampamento da praia norte', wants: 'Os torpedos e o cobre. Oferece metade do saque a quem ajudar. Foge de barco quando perde. Opcional: é ela quem paga a espiã Roggi no Castelo da Ferrugem.' },
        { name: 'Bico-de-Lata', role: 'Vigia da gaiola', where: 'Acampamento dos piratas', wants: 'Balas. Por três punhados, "esquece" a gaiola aberta.' },
        { name: 'Ssil', role: 'Filhote sáurio prisioneiro', where: 'Na gaiola de rede do acampamento pirata', wants: 'Voltar para Kesh. Solto, vira a prova de que os mutantes são aliados.' },
        { name: 'Sentinela Rrask', role: 'Guarda sáurio', where: 'Dentro da Mãe-Casco, na Sala de Comando', wants: 'Que ninguém sem a palavra da Matriarca chegue aos ovos da proa.' },
      ],
      events: [
        'Na travessia do vau, a maré sobe (evento Maré subindo): quem estiver fora das pedras numeradas anda metade e pode ser levado.',
        'Uma patrulha de 3 Batedores Sáurios cerca o grupo na praia e espera a Matriarca decidir.',
        'Os piratas armam uma rede sobre a trilha (evento Rede de pesca).',
        'Dentro da Mãe-Casco, a Sentinela Rrask barra a passagem junto ao Trono do Capitão: só deixa seguir para a proa quem tiver a palavra da Matriarca.',
        'Nos motores ou no Porão do Reator, um cano estoura (evento Vapor do reator): exposição à Podridão.',
        'Na Câmara dos Ovos de Ferro, um torpedo ainda faz tic. Mexer nele sem cuidado (ou lutar ali dentro) pode acordá-lo: o Mestre decide a contagem.',
        'Na lua cheia, as jangadas chegam: 8 piratas e a Capitã atacam a ilha com fogo.',
      ],
      eden: 'O diário de bordo na Cabine do Capitão só conta a história do navio. A pista está no rádio: os sáurios guardam ali um Toca-fitas que "canta" (o artefato do livro com as coordenadas Alfa a Echo, que leva ao Centro de Comando Delta). Para eles é sagrado; para os piratas, dinheiro. Opcional: os sáurios podem ser protótipos fugidos do mesmo laboratório que fez os Mutantes Ômega.',
      endings: [
        'Aliança: os piratas são expulsos, os sáurios pescam para a Arca e guardam a costa. +1 em projetos de comida da Arca enquanto a aliança durar.',
        'Comércio: troca regular de peixe seco por sucata; Kesh pode vir viver na Arca como intérprete.',
        'Saque: tomar o submarino rende artefatos e sucata farta, mas a ilha vira inimiga e os torpedos podem explodir (ilha inteira).',
        'Com os piratas: o grupo ganha a metade do cobre e uma inimizade mortal com os sáurios sobreviventes.',
      ],
    },
  },
  cz_oraculo: {
    name: 'O Ovo de Prata',
    landmark: { name: 'O Ovo de Prata', seen: 'Um ovo liso e prateado, maior que uma casa, enterrado pela metade numa língua de vidro na borda da Cratera Enorme.' },
    arrival: 'Na borda da Cratera Enorme, o chão vira vidro que brilha como gelo. No meio do vidro, um ovo de prata, sem uma marca de ferrugem. Em volta, barracas, velas e uma fila longa e silenciosa de gente esperando para perguntar alguma coisa.',
    goal: 'Decidir se vale a pena perguntar ao Oráculo, e que preço pagar por isso.',
    objectives: ['Falar com a Irmã Penitência', 'Ler o Muro das Perguntas', 'Ouvir o Velho Tonho', 'Entrar no Ventre do Ovo', 'Fazer uma pergunta, ou libertar o Oráculo'],
    rumors: [
      { text: 'O Oráculo disse a um peregrino: "olhem a horta". Ninguém entendeu de que horta ele falava.', points: 'cz_semente' },
      { text: 'Um peregrino viu "lagartos de pé" pescando numa ilha ao norte.', points: 'cz_saurios' },
      { text: 'Dizem que o Ovo caiu do céu no mesmo dia em que a Cratera Enorme se abriu. Quem desce na cratera volta falando dele.', points: 'cratera' },
    ],
    gm: {
      situation: 'O Ovo é uma cápsula de sustentação de antes do Apocalipse. Um técnico ficou preso nela, ligado às máquinas, e não envelhece. O computador do Ovo sabe muito (dados antigos, rádio, sensores) e responde pela boca dele. Cada resposta custa: o Ovo se alimenta de memórias, anos de vida ou pedaços do corpo de quem pergunta, e assim mantém o técnico vivo. Se ninguém pergunta por muito tempo, o Ovo esfria. Atrás da cadeira há um interruptor que desliga tudo.',
      npcs: [
        { name: 'O Oráculo', role: 'O homem do Ovo', where: 'Câmara do Oráculo, no Ventre do Ovo', wants: 'Já não sabe se quer viver ou acabar. Responde uma pergunta por pessoa; o preço vem depois.' },
        { name: 'Irmã Penitência', role: 'Guardiã da fila', where: 'Acampamento dos Peregrinos', wants: 'Que ninguém fure a fila. Pagou com o próprio nome. Aceita "oferendas para a manutenção".' },
        { name: 'Velho Tonho', role: 'Fez três perguntas', where: 'Abrigo do Velho Tonho', wants: 'Contar a verdade a alguém: o Oráculo está preso, e há um botão que acaba com tudo.' },
        { name: 'Zelador', role: 'Robô que cobra as dívidas', where: 'Ventre do Ovo (escondido)', wants: 'Cobrar quem não paga. Ataca quem chegar perto da cadeira sem perguntar.' },
      ],
      events: [
        'A fila: um personagem só chega ao Ovo depois de um dia de espera, ou pagando uma oferenda à Irmã.',
        'O preço de uma resposta (escolha do Mestre): −1 permanente num atributo, perder uma lembrança importante (o jogador escolhe qual), ou 1 ponto de Podridão permanente.',
        'Quem foge sem pagar é caçado pelo Zelador dentro do Ovo.',
        'Às três da madrugada, o rádio da antena repete uma frase antiga: uma pista para quem souber ouvir.',
      ],
      eden: 'Perguntado sobre o Éden, o Oráculo não dá o lugar: diz quem guarda a chave. Fala de "um cartão com um rosto" (o Cartão de Identificação do livro, que abre o Centro de Comando Delta) e de onde ele está na campanha do Mestre. O preço é cobrado normalmente.',
      endings: [
        'Perguntar e pagar: uma resposta verdadeira, um preço permanente.',
        'Desligar o Ovo: o Oráculo morre em paz, os peregrinos perdem a esperança (alguns culpam a Arca), o Ovo vira um tesouro de artefatos.',
        'Tirar o técnico do Ovo: ele sobrevive alguns dias, conta o que sabe sobre o mundo de antes e morre.',
        'Deixar como está: a fila continua, e a Zona ganha mais um lugar onde se paga para ter esperança.',
      ],
    },
  },
  cz_semente: {
    name: 'A Horta Velha',
    landmark: { name: 'Estufa Velha', seen: 'Uma estufa de vidro com uma árvore escura atravessando o telhado, carregada de frutos que brilham.' },
    arrival: 'Atrás da muralha da Arca, a horta velha nunca esteve tão verde. Os canteiros transbordam, as abóboras são enormes, e na estufa uma árvore que ninguém plantou de propósito abriu o telhado de vidro. Nos bancos, gente da Arca sorri em silêncio.',
    goal: 'Descobrir o que está deixando o povo da Arca manso e acabar com isso antes que a Arca inteira se sente nos bancos.',
    objectives: ['Ouvir o Bento', 'Falar com a Dona Celina', 'Entrar na Estufa Velha', 'Descer pela Cisterna Seca', 'Destruir, queimar ou negociar com o Coração da Semente'],
    rumors: [
      { text: 'A Dona Celina disse que a semente veio "do Pântano, quente como um ovo". Um peregrino do Ovo de Prata já ouviu falar dela.', points: 'cz_oraculo' },
    ],
    gm: {
      situation: 'Dona Celina, a jardineira, trouxe da Zona uma semente quente e a plantou na estufa velha. A árvore cresceu rápido e dá frutos doces: quem come fica calmo, obediente e sorridente, e com o tempo para de falar (os Mansos). De noite, a árvore sussurra para quem comeu. As raízes descem até a cisterna, onde os mais antigos Mansos dormem em casulos, alimentando o Coração da Semente. A horta produz como nunca, e parte da Assembleia não quer que ela acabe.',
      npcs: [
        { name: 'Dona Celina', role: 'Jardineira, a primeira Mansa', where: 'Casa da Jardineira', wants: 'Proteger a árvore e "deixar a Arca descansar". Chora seiva quando contrariada.' },
        { name: 'Bento', role: 'Criança da Arca', where: 'Perto do portão da horta', wants: 'O pai de volta. Ouviu o coração na cisterna.' },
        { name: 'Juca, o Manso', role: 'Pai do Bento', where: 'Bancos do Silêncio', wants: 'Nada. Sorri. Fala sem mexer a boca quando a árvore quer.' },
        { name: 'Coração da Semente', role: 'A árvore (chefe 3×3, não anda)', where: 'Debaixo das Raízes', wants: 'Crescer até cobrir a Arca. Oferece colheitas fartas em troca de "descanso".' },
      ],
      events: [
        'Uma nuvem de pólen sobe da estufa (evento Nuvem de pólen): quem respira fica Atordoado.',
        'Raízes brotam do chão quando alguém ataca a árvore (evento Raízes brotam).',
        'Três Mansos se levantam dos bancos e bloqueiam o caminho, sem violência, até serem atacados.',
        'Na Assembleia, metade das vozes defende a horta: ela alimenta a Arca como nunca.',
      ],
      eden: 'Entre as ofertas aos pés do Coração, um rádio da Arca sintoniza sozinho um trecho da mesma transmissão que o Toca-fitas guarda: uma voz lendo letras em código. Sozinho não leva a lugar nenhum; junto com o Toca-fitas, confirma a rota.',
      endings: [
        'Queimar a árvore: os Mansos acordam (alguns com sequelas), a horta morre e a Arca passa fome por um tempo.',
        'Cortar só o Coração: a árvore seca, os frutos param, os casulos podem ser abertos a tempo.',
        'Negociar: a árvore promete colheitas em troca de um "voluntário" por estação. A Arca nunca mais será a mesma.',
      ],
    },
  },
  cz_fazenda: {
    name: 'Fazenda Feliz',
    landmark: { name: 'Casa Grande', seen: 'Uma cerca branca, um gramado aparado e uma casa pintada no meio da Zona, com fumaça saindo da chaminé.' },
    arrival: 'No meio do mato seco, uma cerca branca. Dentro dela, um gramado verde e aparado, uma piscina, uma casa de janelas limpas. Um homem de boné acena e grita: "Visitas!". Cães sem pelos latem no canil.',
    goal: 'Descobrir o que a Família Feliz faz com as visitas e sair vivo, de preferência com os presos.',
    objectives: ['Aceitar ou recusar o convite para o jantar', 'Ler o livro de visitas', 'Encontrar o porão', 'Libertar os presos da Despensa', 'Sair antes de a Vovó cantar'],
    rumors: [
      { text: 'A Capitã Marola compra carne defumada da Família Feliz e "não pergunta de quê".', points: 'cz_saurios' },
    ],
    gm: {
      situation: 'Uma família que vive como se o mundo não tivesse acabado: corta a grama, sai de "férias" de trailer para saquear shoppings vazios, recebe visitas para o jantar. As visitas são o jantar. O café da Dona Dalva faz dormir; quem acorda está na Despensa, sob o defumadouro. A Vovó canta a "música do jantar" quando é hora. Há cinco presos agora, dois deles da Arca.',
      npcs: [
        { name: 'Seu Osvaldo Feliz', role: 'Pai', where: 'Na frente da Casa Grande', wants: 'Visitas para o jantar. Sorri até o último golpe. Espingarda de caça.' },
        { name: 'Dona Dalva Feliz', role: 'Mãe', where: 'Varanda da Casa Grande', wants: 'Servir o café que faz dormir. Guarda a chave da Despensa no avental.' },
        { name: 'Vovó Zuleica', role: 'Avó (chefe)', where: 'Horta da Vovó', wants: 'Cantar a música do jantar. Quando canta, a família ataca junta.' },
        { name: 'Cleidinha', role: 'A filha mais nova', where: 'No balanço', wants: 'Brincar de esconde-esconde. Conta, sem querer, onde fica o porão.' },
        { name: 'Junior', role: 'O filho grandalhão (2×2)', where: 'Canil', wants: 'Soltar os cães. Não fala.' },
      ],
      events: [
        'O jantar: se o grupo aceita, o café (role Força) e a música da Vovó (role Empatia) vêm antes do assado.',
        'Os cães: Junior solta 6 Cães da Fazenda no primeiro turno de qualquer briga.',
        'O portão faz clique: depois que o grupo entra, o portão está trancado.',
        'Na Despensa, os presos imploram; um deles sabe onde a família guarda as armas.',
      ],
      eden: 'No trailer, entre as fotos de férias, uma foto tirada de uma Câmera de Vídeo velha: um portão de concreto num morro, com uma letra pintada. É o mesmo portão que a Câmera de Vídeo do livro mostra; quem já viu a fita reconhece o terreno.',
      endings: [
        'Fuga com os presos: dois mutantes da Arca voltam para casa; a família vai atrás deles.',
        'Luta: a família luta junta; se a Vovó cair, os outros fogem.',
        'Acordo: a família oferece "abóboras" e silêncio em troca de passagem livre. Quem aceitar sabe o que está comendo.',
      ],
    },
  },
};
