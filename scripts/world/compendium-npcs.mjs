// The people of the Compêndio da Zona I places: who stands where when the GM
// opens the place, what they look like (token icon), whether they start hidden,
// whether they fight (a FOES preset in public/compendium-data.js) and what
// they say when a player taps them (the same dialogue the GM edits in
// talk.js). All lines are this table's own.
//
// give / take: 'src:key' from items.js (scrap:grub, scrap:water, gear:…).

const L = (id, text, ...options) => ({ id, text, options });
const O = (label, next = null, extra = {}) => ({ label, next, ...extra });

export const NPCS = {
  // ------------------------------------------------ Ilha da Mãe-Casco
  matriarca: {
    label: 'Matriarca Tssarah', icon: 'saurmatriarch', foe: 'saurmatriarch',
    talk: [
      L('a', 'Sssangue-quente. Você pisa na areia dos meus ovos. Diga por quê, antes que a maré diga por você.',
        O('Viemos em paz, para conversar.', 'b'), O('Queremos trocar coisas.', 't'), O('Esse barco de ferro é nosso agora.', 'x')),
      L('b', 'Paz… a Mãe-Casco nos deu abrigo quando a água ferveu. Os homens da jangada querem abrir a barriga dela e levar os ovos de ferro. Você é como eles?',
        O('Não. Podemos ajudar contra os piratas.', 'c'), O('Depende do que vocês oferecem.', 't')),
      L('c', 'Se a jangada for embora, o meu povo pesca para a sua Arca enquanto a lua crescer e minguar. Palavra de escama.',
        O('Trato feito. Expulsaremos os piratas.', null), O('Precisamos pensar.', null)),
      L('t', 'Peixe seco por sucata brilhante. A Mãe-Casco gosta de presentes de metal.',
        O('Trocar sucata por peixe seco', 't', { take: 'scrap:hubcap', give: 'scrap:grub' }),
        O('Trocar fio por água da cisterna', 't', { take: 'scrap:wire', give: 'scrap:water' }), O('Chega por hoje.', null)),
      L('x', 'Hssss! Então vai sangrar na areia como os outros. Guardas!', O('(Preparar-se para lutar)', null)),
    ],
  },
  xama: {
    label: 'Olho-do-Periscópio', icon: 'saurshaman',
    talk: [
      L('a', 'Eu vejo pelo olho da Mãe. Vejo vocês desde o vau. Vejo a fogueira dos homens da jangada. Vejo o que vem com a maré grande.',
        O('O que vem com a maré grande?', 'b'), O('O que são os ovos de ferro?', 'c'), O('Pode nos curar?', 'd')),
      L('b', 'Mais jangadas. Muitas. A capitã chamou os irmãos dela. Quando a lua for redonda, virão abrir a Mãe com fogo.',
        O('Quantos dias até a lua cheia?', 'e'), O('Obrigado, xamã.', null)),
      L('c', 'Ovos que nunca chocam. Dormem na barriga da Mãe, frios e pesados. Se um acordar, a ilha inteira acorda junto. Por isso ninguém toca.',
        O('São bombas… torpedos.', 'f'), O('Entendo.', null)),
      L('d', 'Lodo do reator, folha de alga, um sopro. Arde, mas fecha. Traga água limpa e eu faço.',
        O('Dar água por um curativo de lodo', null, { take: 'scrap:water', give: 'artifact:painkillers', once: true }), O('Agora não.', null)),
      L('e', 'Três sonos. Talvez quatro.', O('Vamos nos preparar.', null)),
      L('f', 'Tor-pe-do. Palavra feia. Ovo é mais bonito. Não diga isso perto da Matriarca.', O('Fica entre nós.', null)),
    ],
  },
  kesh: {
    label: 'Kesh', icon: 'saurkid',
    talk: [
      L('a', 'Ôi! Ôi, mutante! Eu falo sua língua, um pouco. Aprendi com o faroleiro morto. Ele falava sozinho, muito.',
        O('Você nos leva até a Matriarca?', 'b'), O('O que os piratas querem?', 'c'), O('Tome, um presente.', 'd')),
      L('b', 'Levo. Mas não olhe nos olhos dela, e não fale "torpedo". Ela fica brava.', O('Obrigado, Kesh.', null)),
      L('c', 'Eles pegaram meu irmão Ssil e prenderam na gaiola de rede. Querem trocar por um ovo de ferro. A Matriarca diz não.',
        O('Vamos tentar soltar o Ssil.', 'e'), O('Que pena.', null)),
      L('d', 'Pra mim? Ninguém nunca… tome, uma escama de casco. Dá sorte na água.',
        O('Dar uma lata de rango', null, { take: 'scrap:grub', give: 'scrap:sheet', once: true }), O('Brincadeira, não tenho nada.', null)),
      L('e', 'Se trouxerem Ssil de volta, eu conto pra todo mundo que mutante é bom. Todo mundo!', O('Combinado.', null)),
    ],
  },
  sentinela: {
    label: 'Sentinela Rrask', icon: 'saurguard', foe: 'saurguard',
    talk: [
      L('a', 'Pare. Aqui a Mãe-Casco pensa. Ninguém de sangue quente passa do trono sem a palavra da Matriarca.',
        O('A Matriarca nos deixou entrar.', 'b'), O('O que tem lá na frente?', 'c'), O('Saia da frente, lagarto.', 'x')),
      L('b', 'Hm. Então ande devagar, toque em nada que faz tic, e não sente na cadeira.', O('Combinado.', null)),
      L('c', 'Os ovos. Os de casca e os de ferro. Os dois dormem juntos. Se um de ferro acordar, ninguém volta para contar.',
        O('Por que guardam os de ferro?', 'd'), O('Entendi.', null)),
      L('d', 'Porque os homens da jangada querem. E o que eles querem, nós não damos.', O('Justo.', null)),
      L('x', 'Hssss! A cauda de Rrask quebra ossos. Venha.', O('(Preparar-se para lutar)', null)),
    ],
  },
  ssil: {
    label: 'Ssil', icon: 'saurkid',
    talk: [
      L('a', '(Um filhote sáurio preso na gaiola de rede, a boca amarrada com corda. Os olhos dele vão de vocês para a fogueira dos piratas.)',
        O('Soltar as cordas, em silêncio.', 'b'), O('Você é o irmão do Kesh?', 'c'), O('Deixar ele aí, por enquanto.', null)),
      L('b', 'Sss… obrigado. A capitã vai voltar. Eles vão trocar eu por um ovo de ferro amanhã. Me leva pra Kesh?',
        O('Vamos, fique atrás de nós.', null), O('Fuja sozinho, rápido.', null)),
      L('c', 'Kesh! Kesh tá bem? Ele fala demais. Fala até com morto. Diz pra ele que eu não chorei.', O('Vamos tirar você daqui.', 'b')),
    ],
  },
  hssiv: {
    label: 'Velho Hssiv', icon: 'saurelder',
    talk: [
      L('a', 'Sente na areia, sangue-quente. Eu conto as marés desde antes de ter dentes. Quer ouvir de onde viemos?',
        O('Quero ouvir.', 'b'), O('Agora não, velho.', null)),
      L('b', 'Éramos lagartos pequenos num lugar de vidro e luz branca. Homens de roupa branca mediam nossas caudas. Depois a luz apagou, o vidro quebrou e a água nos levou.',
        O('Um laboratório? Onde?', 'c'), O('E a Mãe-Casco?', 'd')),
      L('c', 'Rio acima, onde a água tem gosto de remédio. Não volte lá. Lá ainda tem coisa viva que não é nem lagarto nem homem.',
        O('Obrigado pelo aviso.', null)),
      L('d', 'Ela veio sozinha, numa noite de tempestade, sem ninguém dentro. Encalhou e ficou. Nós entramos. Ela nos aqueceu. Mãe é quem aquece.',
        O('Bonita história.', null)),
    ],
  },
  marola: {
    label: 'Capitã Marola', icon: 'piratecaptain', foe: 'piratecaptain',
    talk: [
      L('a', 'Ora, ora, gente da terra firme! Bem-vindos ao meu futuro estaleiro. Vieram por causa dos lagartos ou por causa da lata?',
        O('Da lata. O que tem nela?', 'b'), O('Dos lagartos. Deixe-os em paz.', 'c'), O('Queremos fazer negócio.', 'd')),
      L('b', 'Motores, cobre, e lá no fundo uns peixões de aço cheios de pólvora. Com isso eu afundo qualquer barco desta costa e cobro pedágio de todo mundo.',
        O('E o que a gente ganha com isso?', 'd'), O('Isso não vai acontecer.', 'c')),
      L('c', 'Paz pra lagarto? Hahaha! Lagarto se come com farinha. Saiam da minha praia enquanto ainda têm dedos.',
        O('Vamos embora… por agora.', null), O('(Sacar as armas)', null)),
      L('d', 'Me ajudem a tirar os bichos da lata e a metade do cobre é de vocês. Palavra de capitã. E de brinde, devolvo o lagartinho da gaiola.',
        O('Aceitamos o trato.', 'e'), O('Vamos pensar.', null)),
      L('e', 'Ótimo! Ataque ao amanhecer, quando eles dormem na areia quente. Tomem, para dar coragem.',
        O('Pegar a garrafa', null, { give: 'scrap:booze', once: true })),
    ],
  },
  bicodelata: {
    label: 'Bico-de-Lata', icon: 'scrappirate', foe: 'scrappirate',
    talk: [
      L('a', 'Que é? A capitã tá ocupada. Eu vigio a gaiola. E não, não vendo o lagartinho. A não ser que…',
        O('A não ser que o quê?', 'b'), O('Nada, só passando.', null)),
      L('b', 'Que vocês tenham balas. Eu junto balas. Três punhados e eu "esqueço" a gaiola aberta hoje à noite.',
        O('Dar um punhado de balas', 'c', { take: 'scrap:bullets' }), O('Não temos.', null)),
      L('c', 'Mais dois. Bico-de-Lata não esquece barato.', O('Dar mais um punhado', 'c', { take: 'scrap:bullets' }), O('Chega.', null)),
    ],
  },
  ovos: {
    label: 'Ovos de Ferro', icon: 'saureggs', hidden: false,
    talk: [L('a', 'Três torpedos enormes, frios, deitados em berços de algas e conchas. Alguém pintou olhos neles com lodo. Um deles tem o lacre do detonador quebrado.',
      O('Afastar-se devagar.', null), O('Examinar o lacre quebrado (role Compreender)', null))],
  },

  // ------------------------------------------------ O Ovo de Prata
  penitencia: {
    label: 'Irmã Penitência', icon: 'cultist',
    talk: [
      L('a', 'Mais perguntadores. Peguem uma senha, tirem os sapatos e esperem. O Oráculo responde uma pergunta por alma. O preço ele diz depois.',
        O('Que tipo de preço?', 'b'), O('Podemos furar a fila?', 'c'), O('Quem é você?', 'd')),
      L('b', 'Às vezes uma lembrança. Às vezes um pedaço do corpo. Às vezes anos. Ninguém escolhe. Mas todo mundo paga.', O('Isso é loucura.', null), O('Vale a pena.', null)),
      L('c', 'A fila é sagrada. Mas uma oferenda para a manutenção do Ovo… ajuda a fila a andar.',
        O('Oferecer uma bateria', null, { take: 'scrap:battery', once: true }), O('Esqueça.', null)),
      L('d', 'Eu perguntei faz cinco anos. Paguei com o meu nome de batismo. Agora sou só a Irmã. Fico para que outros não se percam.', O('Sinto muito.', null)),
    ],
  },
  peregrino: {
    label: 'Peregrino na fila', icon: 'nomad',
    talk: [L('a', 'Estou na fila há doze dias. Vou perguntar se o Éden existe. Se existir, vou. Se não existir, volto para casa e conto que não existe. As duas respostas me servem.',
      O('Boa sorte.', null), O('Dividir um pouco de água', null, { take: 'scrap:water', once: true }))],
  },
  tonho: {
    label: 'Velho Tonho', icon: 'elder',
    talk: [
      L('a', 'Ah, gente nova. Eu fiz três perguntas, sabe? A terceira valeu a pena. Querem saber qual foi?',
        O('Qual foi?', 'b'), O('O que o senhor pagou?', 'c')),
      L('b', 'Perguntei onde o Oráculo dorme. Ele não dorme, menino. Ele está preso. O Ovo vive dele, e ele vive do Ovo. As nossas dívidas mantêm os dois acesos.',
        O('Dá para libertá-lo?', 'd'), O('Isso é terrível.', null)),
      L('c', 'Um olho, o nome da minha mãe e o gosto do doce. Agora o mel tem gosto de água. Mas eu sei uma coisa que ninguém sabe.', O('E o que é?', 'b')),
      L('d', 'Tem um botão vermelho atrás da cadeira dele. Se apertar, as luzes apagam. Ele morre e o Ovo para de responder. Ninguém mais paga. Ninguém mais pergunta.',
        O('Guardar o segredo.', null)),
    ],
  },
  oraculo: {
    label: 'O Oráculo', icon: 'silveroracle',
    talk: [
      L('a', 'Bem-vindos ao ventre. Eu sou aquele que sabe. Façam a sua pergunta. Uma por alma. O preço vem depois da resposta, nunca antes.',
        O('Onde fica o Éden?', 'e'), O('Quem é você de verdade?', 'q'), O('Como os nossos amigos estão na Arca?', 'f'), O('Não vamos perguntar nada.', 'n')),
      L('e', 'O lugar que vocês procuram tem uma porta, e a porta só abre para um rosto num cartão. O cartão existe. Alguém o carrega sem saber o que é. O preço: o Mestre dirá.',
        O('(Aceitar o preço)', null), O('(Fugir sem pagar)', 'z')),
      L('q', 'Eu era um técnico de sustentação. Minha equipe saiu para buscar ajuda e não voltou. O Ovo me mantém vivo. Vocês me mantêm vivo. O preço: o Mestre dirá.',
        O('(Aceitar o preço)', null), O('Podemos tirar você daqui?', 'l')),
      L('f', 'Há alguém doente que mente sobre a febre. Há alguém que planta o que não devia. Olhem a horta. O preço: o Mestre dirá.', O('(Aceitar o preço)', null)),
      L('l', 'Se me tirarem, eu acabo. Se me deixarem, eu continuo. Não sei mais qual dos dois eu quero.', O('Vamos pensar.', null)),
      L('n', 'Então foram os primeiros em muito tempo. Saiam devagar. O Zelador não gosta de visitas sem pergunta.', O('Sair.', null)),
      L('z', 'Ninguém foge da dívida. O Zelador vai cobrar.', O('(O Zelador se move…)', null)),
    ],
  },
  zelador: {
    label: 'Zelador', icon: 'eggdrone', foe: 'eggdrone', hidden: true,
    talk: [L('a', 'BIP. VISITANTE NÃO AUTORIZADO. DÍVIDA PENDENTE. MANTENHA DISTÂNCIA DA CADEIRA.', O('Recuar.', null))],
  },

  // ------------------------------------------------ A Horta Velha
  celina: {
    label: 'Dona Celina', icon: 'gardener',
    talk: [
      L('a', 'Que bom que vieram! A horta nunca deu tanto. Tomates, abóboras, ervas… prove uma fruta. É de graça. Tudo aqui é de graça.',
        O('Aceitar a fruta', 'b', { give: 'scrap:grub', once: true }), O('De onde veio essa árvore?', 'c'), O('Por que as pessoas aqui não falam?', 'd')),
      L('b', 'Isso. Coma tudo. Depois sente nos bancos um pouco. Vai se sentir em paz.', O('(A fruta tem um gosto doce demais)', null)),
      L('c', 'Uma semente. Quente como um ovo. Eu achei no Pântano e ela me pediu para plantar. Plantas não pedem, eu sei. Mas essa pediu.',
        O('Ela pediu?', 'e'), O('Precisamos falar com o Chefão.', 'f')),
      L('d', 'Eles estão em paz. Não brigam, não roubam, não têm medo da Zona. Isso não é bom? Não é o que a Arca sempre quis?', O('Não desse jeito.', 'f')),
      L('e', 'Ela fala baixinho, à noite. Diz que a Arca está cansada. Que pode descansar. Debaixo das raízes é quentinho.', O('(Afastar-se devagar)', null)),
      L('f', 'Não! Não contem para ninguém. Ela não gosta. Ela… ela vai ficar triste.', O('(Ela começa a chorar seiva)', null)),
    ],
  },
  bento: {
    label: 'Bento', icon: 'arkkid',
    talk: [
      L('a', 'Vocês vão na horta? Não comam nada! Meu pai comeu e agora só fica sentado no banco sorrindo. Ele não briga mais comigo. Ele não fala mais nada.',
        O('Quem é seu pai?', 'b'), O('Desde quando isso acontece?', 'c')),
      L('b', 'O Juca. Ele tinha a voz mais alta da Arca. Agora tem as mãos verdes por dentro das unhas.', O('Vamos ajudar ele.', 'd')),
      L('c', 'Desde que a Dona Celina começou a dar frutas no mercado. Primeiro um, depois cinco, agora tem mais gente sentada do que trabalhando.', O('Vamos descobrir.', 'd')),
      L('d', 'De noite eu ouvi um barulho na cisterna. Tum… tum… tum. Igual coração.', O('Obrigado, Bento.', null)),
    ],
  },
  juca: {
    label: 'Juca, o Manso', icon: 'rootthrall', foe: 'rootthrall',
    talk: [L('a', '(Juca sorri. Os olhos dele estão úmidos e verdes. Quando você chega perto, ele fala sem mexer a boca.) …descansa… descansa com a gente…',
      O('Juca, o Bento precisa de você!', null), O('(Recuar)', null))],
  },
  casulo: {
    label: 'Casulos', icon: 'cocoon',
    talk: [L('a', 'Sacos de raiz e seiva pendem das paredes. Dentro de um deles, um rosto que vocês conhecem respira devagar, dormindo. Ainda dá para tirar.',
      O('Cortar o casulo com cuidado (role Mover ou Força)', null), O('Deixar como está', null))],
  },

  // ------------------------------------------------ Fazenda Feliz
  pai: {
    label: 'Seu Osvaldo Feliz', icon: 'happydad', foe: 'happydad',
    talk: [
      L('a', 'Visitas! Mãe, temos visitas! Entrem, entrem, limpem os pés. Aqui na Fazenda Feliz a Zona fica do lado de fora da cerca.',
        O('Vocês moram aqui sozinhos?', 'b'), O('O que vocês querem de nós?', 'c'), O('Podemos trocar mantimentos?', 't')),
      L('b', 'Sozinhos? Nós somos uma família! Família nunca está sozinha. Fiquem para o jantar. A Vovó vai fazer o assado.', O('Ficaremos para o jantar.', 'd'), O('Outra hora.', 'c')),
      L('c', 'Querer? Nada! Só companhia. Gente educada é tão rara hoje em dia… Não vão nos fazer a desfeita de ir embora, vão?', O('(O sorriso dele não se mexe)', null)),
      L('d', 'Maravilha! Junior, tranque o portão para os cachorros não fugirem. Hahaha.', O('(O portão faz um clique)', null)),
      L('t', 'Claro, vizinho. Abóbora da Vovó por qualquer bugiganga. Abóbora boa, adubo especial.',
        O('Trocar pregos por abóbora', 't', { take: 'scrap:nails', give: 'scrap:grub' }), O('Chega.', null)),
    ],
  },
  mae: {
    label: 'Dona Dalva Feliz', icon: 'happymom', foe: 'happymom',
    talk: [
      L('a', 'Que crianças magrinhas! A Zona não tem mais comida, não é? Aqui tem. Aqui sempre tem. Sentem, eu passo um café de chicória.',
        O('Aceitar o café', 'b'), O('Onde estão as outras visitas?', 'c')),
      L('b', '(O café é doce e quente. Um pouco depois, as pálpebras pesam.) Isso… descansem. O quarto de hóspedes está arrumado.', O('(Resistir ao sono: role Força)', null)),
      L('c', 'Que outras visitas, querido? Ah, as do livro? Foram embora felizes. Todas foram embora muito felizes.', O('(Ela olha para o defumadouro)', null)),
    ],
  },
  vovo: {
    label: 'Vovó Zuleica', icon: 'happygran', foe: 'happygran',
    talk: [
      L('a', '(A velha cantarola enquanto arranca abóboras enormes.) Lá vem o trem, lá vem o trem, quem não correr, o trem já tem…',
        O('Bonita música, vovó.', 'b'), O('Para que serve tanto adubo?', 'c')),
      L('b', 'É a música do jantar, filho. Quando eu canto a última parte, todo mundo senta à mesa. Todo mundo.', O('(Algo nos olhos dela brilha)', null)),
      L('c', 'Pra crescer forte! Tudo que entra na fazenda vira fazenda. Até a gente da cidade.', O('(Afastar-se)', null)),
    ],
  },
  menina: {
    label: 'Cleidinha', icon: 'happygirl',
    talk: [
      L('a', 'Você quer brincar de esconde-esconde? A gente brincou com o moço da Arca. Ele se escondeu no porão e nunca mais saiu. Ele ganhou!',
        O('Onde fica o porão?', 'b'), O('Não, obrigado.', null)),
      L('b', 'Debaixo do defumadouro! Mas é segredo. O papai fica bravo. Ele grita igual cachorro.', O('Obrigado, Cleidinha.', null)),
    ],
  },
  junior: {
    label: 'Junior', icon: 'happyson', foe: 'happyson',
    talk: [L('a', '(Um rapaz enorme, de macacão, segura a coleira de seis cães sem pelos. Ele não fala. Só aponta para vocês e depois para o canil.)',
      O('(Recuar devagar)', null), O('Fazer carinho num cão (role Adestrar)', null))],
  },
  presos: {
    label: 'Presos na despensa', icon: 'slave',
    talk: [
      L('a', 'Pelo amor… tirem a gente daqui! Eles deram café pra nós e quando acordamos estávamos aqui. Levaram o Neco ontem. A Vovó estava cantando.',
        O('Vamos tirar vocês.', 'b'), O('Quantos são?', 'c')),
      L('b', 'A chave fica no avental da Dona Dalva. Ou arrombem, mas sem barulho, os cães ouvem tudo.', O('Entendido.', null)),
      L('c', 'Cinco. Dois da Arca, três nômades. Um dos nômades sabe onde a família guarda as armas.', O('Vamos tirar vocês.', 'b')),
    ],
  },
};
