// Original expedition. Only the current public briefing and objectives go to players.
function witness(label, icon, text, questions) {
  const options = questions.map(([question], i) => ({ label: question, next: 'reply' + i }));
  options.push({ label: 'Até logo.' });
  const replies = questions.map(([, answer], i) => ({
    id: 'reply' + i, text: answer,
    options: [{ label: 'Mais uma pergunta.', next: 'hello' }, { label: 'Vamos nessa.' }],
  }));
  return { label, icon, talk: { lines: [{ id: 'hello', text, options }, ...replies] } };
}

export const chapters = [
  {
    title: 'A chamada dos ausentes', map: 'Arca do Povo · feira',
    brief: 'A última lata do turno cai na panela. O rádio da feira estala e chama cada pessoa da fila pelo nome. A última é Lia, enterrada há dois invernos. Uma colher bate três vezes no fundo da panela.',
    tasks: ['Conferir a lista com Nara', 'Identificar o som de fundo', 'Escolher quem guarda o rádio'],
    npc: witness('Nara, arquivista', 'nara', 'Não desligue. Era a minha irmã. Até o jeito de engolir o fim do meu nome era dela.', [
      ['Quando a Lia gravou isso?', 'Na última contagem de comida. Eu lia, ela repetia. Entreguei a fita ao Ancião. Ele já mal consegue sair da cama.'],
      ['E essas três batidas?', 'O sino do ramal de carga. Eu puxava a corda pra chamar o pessoal do outro lado. O terceiro toque sai rachado.'],
      ['Quem mais conhece a gravação?', 'Ivo pediu a fita ontem. Disse que precisava provar que a fila existia. Eu deixei. Se contar isso, conte também que eu estava com fome.'],
    ]),
    gm: 'Nara emprestou uma gravação da fila a Ivo. Ele copiou os nomes por cima de uma fita antiga. O Ancião doente desconhece a transmissão. Faça Nara pedir que preservem a voz de Lia.',
    clue: 'A terceira badalada rachada identifica o ramal de carga. A lista inclui mortos porque é antiga.',
    fallback: 'Se ninguém reconhecer o som com Observar, o cozinheiro reconhece o sino e exige acompanhar a próxima distribuição.',
    items: ['gear:rollcall'],
  },
  {
    title: 'O vagão sem rodas', map: 'Zona · pátio ferroviário',
    brief: 'Três batidas. O sino está amarrado à porta de um vagão. Lá dentro, um homem mantém a mão sobre o botão de pausa. No chão há duas tigelas limpas.',
    tasks: ['Garantir passagem até o vagão', 'Descobrir a quem se destina a chamada', 'Seguir o cabo azul'],
    npc: witness('Ivo, operador', 'ivo', 'Mais uma volta da fita. Preciso que eles ouçam os nomes antes de fecharem a comporta.', [
      ['Quem são eles?', 'O turno do poço. Dão água a quem está na lista. Acham que o Povo inventou metade das bocas. Eu acrescentei duas que faltavam.'],
      ['Por que duas tigelas?', 'São de duas exiladas. Com os nomes de quem morreu, elas bebem. Se vocês apagarem a lista, tragam uma ideia melhor.'],
      ['O que há no começo da fita?', 'Uma voz dos Antigos dizendo Projeto Éden. Não sei onde fica. Sigam o cabo azul até a torre. Sira guardou a imagem que veio junto.'],
    ]),
    enemy: { label: 'Cobrador do ramal', icon: 'cobrador' },
    gm: 'O cobrador quer as tigelas como prova de fraude. Mostre-o contando as bordas com o dedo. Ele aceita um recibo assinado ou recua se os personagens fizerem barulho para chamar testemunhas.',
    clue: 'A gravação de Lia encobre parte de um registro do Projeto Éden. O cabo leva à torre. Anote se protegeram as exiladas.',
    fallback: 'Se Manipular falhar, Ivo corta a transmissão para fugir. O cabo continua visível, mas a torre já sabe da interrupção.',
    items: ['artifact:tapeplayer', 'gear:bluelead'],
  },
  {
    title: 'A sombra no vidro', map: 'Zona · torre de retransmissão',
    brief: 'Uma mulher de manto segura uma câmera contra o sol. Na tela apagada, vocês veem o próprio reflexo. Ela pergunta quem aqui se lembra de ter sido criança.',
    tasks: ['Negociar acesso à imagem', 'Distinguir a gravação antiga da chamada', 'Localizar a casa das bombas'],
    npc: witness('Sira, dissidente', 'sira', 'Quando saí do Culto Nova, levei uma coisa que não me pertencia. Quero saber se a mulher da imagem é minha mãe.', [
      ['Podemos ver juntos?', 'Prometam não dar nome à mulher sem saber. Vejam o reflexo no vidro. O símbolo no jaleco é igual ao da fita.'],
      ['O culto fez a chamada?', 'Ouvi o Ivo testar os nomes ontem. A voz da mulher já estava na câmera quando a encontrei. São épocas diferentes.'],
      ['Onde achou a câmera?', 'Na casa das bombas. Contem quatro arcos pelo canal seco. A porta de serviço fica debaixo do último. O vigia me viu sair.'],
    ]),
    gm: 'Sira teme que o Culto Nova recupere o registro. Ela quer uma cópia ou o direito de acompanhar o grupo. A mulher tem um crachá virado. Evite confirmar parentesco.',
    clue: 'O mesmo emblema liga som e imagem. O quarto arco do canal leva à bomba. A câmera sozinha não indica a posição de Éden.',
    fallback: 'Sem energia ou se Compreender falhar, Sira mostra o desenho que fez da tela. Ela acompanha a expedição para conferir o original depois.',
    items: ['artifact:battery', 'artifact:camera'],
  },
  {
    title: 'O preço de uma boca', map: 'Zona · estação de bombeamento',
    brief: 'Uma fita de papel sai de uma caixa. A cada nome lido, uma torneira abre por dois segundos. Uma moça espera sua vez. O papel termina antes dela.',
    tasks: ['Ouvir o turno do poço', 'Comparar o crachá com os registros', 'Combinar quem fala na assembleia'],
    npc: witness('Bia, do poço', 'novice', 'Na Arca eu era a última da fila. Aqui sou a primeira a girar a manivela. Mesmo assim, preciso dizer que me chamo Lia.', [
      ['Onde fica o registro antigo?', 'Atrás do quadro de turnos. O crachá caiu de uma caixa junto com a câmera. A mulher da foto usava o mesmo símbolo.'],
      ['O que o vigia quer?', 'Uma garantia de que amanhã alguém vai vir trabalhar. Se ele abrir para todo mundo hoje e ninguém voltar, o poço para.'],
      ['Você fala na assembleia?', 'Se me apresentarem como Bia, sim. Se precisarem de uma morta, levem o rádio.'],
    ]),
    enemy: { label: 'Vigia da comporta', icon: 'vigia' },
    gm: 'O vigia defende o turno de manutenção. Ofereça uma escala conjunta. Se houver confronto, ele se rende quando alguém assumir a manivela. Bia pode prestar depoimento ou mandar as tigelas.',
    clue: 'Compare o crachá, o vídeo e a fita. Há um rastro de Éden para uma futura expedição. A lista de água é uma invenção recente de sobreviventes.',
    fallback: 'Se a busca falhar, o vigia entrega o crachá em público e exige que uma pessoa da Arca assine o primeiro turno.',
    items: ['artifact:idcard', 'gear:shiftbook'],
  },
  {
    title: 'Quem responde por Lia?', map: 'Arca do Povo · arena',
    brief: 'O rádio chia no centro da arena. Sob a velha placa da feira, alguém pôs duas tigelas. A assembleia espera a chamada.',
    tasks: ['Apresentar a prova e ouvir uma objeção', 'Decidir a quem pertence a gravação', 'Votar uma regra para a água'],
    npc: witness('Nara na arena', 'nara', 'Eu ensaiei ouvir minha irmã de novo. Não ensaiei ouvir outra pessoa responder por ela.', [
      ['Podemos chamar Bia pelo nome?', 'Chame. Eu mesma risco Lia da lista de hoje. Mas me deixe guardar uma vez a voz dela dizendo o meu nome.'],
      ['E se guardarmos segredo?', 'Amanhã vão pedir que eu escolha outro morto. Quem de vocês vem sentar comigo para escolher?'],
      ['E o Éden?', 'Guardem os três vestígios juntos. Primeiro quero saber quem vai estar vivo para procurar esse lugar.'],
    ]),
    gm: 'Chame cada contato criado no início. Um teme perder água, outro lembra uma promessa. Dê a palavra final a quem menos falou. A Arca precisa resolver a distribuição antes de partir atrás do Éden.',
    clue: 'A voz era autêntica. A lista estava desatualizada e Ivo a usou para proteger duas pessoas. Quem pagará o custo de mudar a regra?',
    fallback: 'Num empate, peça um turno de teste para cada proposta. Descreva quem fica sem água ou sem descanso e faça nova votação.',
    items: [],
  },
];

export const endings = [
  { title: 'Nomes vivos', text: 'Bia responde por si. Nara grava uma chamada nova e guarda a antiga. A primeira fila é maior. Quem defendeu a mudança trabalha no poço até o amanhecer.' },
  { title: 'Duas vozes emprestadas', text: 'O rádio ainda chama Lia. As duas exiladas bebem em segredo. Ao anoitecer uma terceira pessoa bate à porta de Ivo, com uma tigela e um nome para comprar.' },
  { title: 'O turno comum', text: 'A lista vira escala de trabalho. O poço recebe mãos da Arca e o turno reserva água para quem não pode trabalhar. A expedição ao Éden espera mais uma semana.' },
];
