# Revisão da campanha • Da Arca ao Éden

**Para o mestre e a equipe de desenvolvimento. Contém revelações do enredo.**

A campanha tem bons lugares para explorar. A Mãe-Casco, por exemplo, funciona como um marco visível de longe, uma entrada para outro andar e um motivo de disputa entre facções. A prioridade é fazer o grupo perceber o que muda depois que sai de um lugar. Hoje ele pode salvar o Castelo, voltar e descobrir que o mesmo naufrágio está novamente em contagem regressiva.

[Ver as 24 superfícies lado a lado](atlas-revisao.jpg) · [Reproduzir a auditoria](../scripts/auditoria-campanha.mjs)

## Evidências e alcance

- Executei a suíte do projeto com `npm test`. Os 169 testes passaram. Os casos abaixo combinam operações que a suíte não cobre em sequência.
- Executei `node scripts/auditoria-campanha.mjs` em mesas descartáveis na memória. O script imprime o comportamento observado. Ele não modifica mesas salvas nem aplica correções.
- Os 24 setores somam 65 pisos. As dimensões dos pisos conferem. As posições iniciais dos 50 personagens verificados nos especiais e no Compêndio comportam seus tokens. Nos 24 roteiros de NPC do Compêndio, não encontrei links para falas inexistentes. Isso não garante que toda opção tenha a consequência esperada.
- Renderizei as 24 superfícies com a arte do jogo, incluindo as peças grandes do Compêndio. A prancha usa escala própria para cada setor. Ela não mede distâncias entre lugares. A revisão não inclui uma partida humana completa, teste de todas as combinações de finais nem inspeção visual de cada piso e condição de iluminação.

## Bugs e inconsistências reproduzidos

| Prioridade | Sequência e resultado | Correção proposta e teste de aceite |
|---|---|---|
| P0 • Éden | Comprar o mapa e marcar Toca-fitas, Câmera e Cartão como encontrados. Em B1 aparece “Delta · Éden”, com conhecimento zero e sem destino selecionável. A cotação do jogador diz que ninguém conhece o lugar. Delta é o único setor fora da rede de rumores da Arca. | Ao identificar Delta, liberar a solicitação de viagem até o portão. Manter a abertura sob controle do mestre. Testar as duas ordens de aquisição da fita e da câmera, a mudança de posição de Delta e os outros quatro centros ainda anônimos. |
| P0 • Castelo | Chegar ao Castelo, aplicar “Castelo salvo” e voltar. O relógio de oito dias recomeça. | Persistir o estado resolvido do arco e só reabrir por comando explícito. Repetir a visita após salvar e recarregar a mesa. |
| P1 • Finais incompatíveis | Aplicar “Castelo salvo” e depois “O Castelo afundou”. Ambos são aceitos. A proteção atual só impede repetir exatamente o mesmo botão. | Agrupar desfechos mutuamente exclusivos. Exigir confirmação especial para uma mudança narrativa posterior. Preservar consequências compatíveis e registrar as alterações já aplicadas. |
| P1 • Edição do atlas | No seletor de G6, substituir Campo por Mãe-Casco. Campo desaparece da lista de posições e a antiga casa da ilha fica sem lugar. Arrastar para o mesmo destino faz uma troca. | Usar uma operação única. Mostrar origem, destino e mudança de custo antes da troca. Os 24 lugares devem continuar presentes uma vez cada, salvo remoção intencional. |
| P1 • Descoberta falsa | Arrastar Fazenda Feliz para C2 sem visitá-la. O grupo recebe o estado “explorado” e a Podridão. O resumo usa esse mesmo estado para contar explorações. | Separar posicionar, revelar e visitar. Permitir ao mestre publicar um rumor sem dar crédito de visita. Validar o diário após a sessão. |
| P1 • Retorno à Arca | Abrir a Arca, comprar o mapa em branco e levar o grupo aos Helldrivers. A Arca continua ausente em F5. O jogador não consegue selecionar a volta no mapa, embora a campanha conheça a origem. | Manter a folha inicial em branco. Na primeira saída, registrar a origem e o destino. Confirmar que um segundo jogador consegue solicitar a volta e que o mapa persiste após reconectar. |

**Por que isso acontece.** Em [trail.js](../trail.js), a visibilidade usa os campos de conhecimento e de marcação. [journey.js](../journey.js) consulta apenas o conhecimento. A interface em [trail-ui.js](../public/trail-ui.js) exige um destino com identificador. O marcador de centro de comando não fornece esse identificador. O mestre ainda consegue abrir o setor manualmente. Os relógios são removidos ao aplicar um final e recriados na chegada. [recap.js](../recap.js) interpreta conhecimento máximo como exploração.

**Antes de migrar mesas antigas**, preservar uma cópia e listar os casos ambíguos. Um lugar já marcado como explorado pode ter sido apenas arrastado. Evitar apagar descobertas, cobrar outra bala ou reaplicar ganhos de desenvolvimento. Conferir os centros de comando após realocar setores.

## Gameplay e ritmo

A Arca oferece seis rumores. Estação Pura e Culto Nova ficam a três trechos. Castelo, Helldrivers, Outra Arca e Ruínas Intactas ficam a quatro. A pé são **15 ou 20 unidades de cada recurso por pessoa só para ir**. Para quatro jogadores, uma ida e volta à Estação consome 120 comidas e 120 águas sem reabastecimento. Na criação, cada papel recebe 1D6 ou 2D6 de cada recurso, no máximo 12 por recurso. Só a rolagem inicial não paga nenhuma dessas idas. Há veículos, comércio e dispensa pelo mestre.

1. **Primeira saída.** O cronista vende a folha em branco. Um segundo diálogo oferece uma pista próxima no Campo, a um trecho. Negociar suprimentos de ida e volta em troca de trazer sementes da adega. Deixar o grupo recusar e escolher outra rota.
2. **Planejamento.** Exibir ida, reserva de retorno e déficit individual antes de pedir aprovação. Testar a regra atual contra uma alternativa de 2 comidas e 2 águas por trecho. Medir quantas vezes o mestre precisa dispensar pagamento antes de alterar a economia.
3. **Durante a viagem.** Na estrada longa, oferecer um desvio com uma escolha concreta entre tempo, risco e mantimentos. Exemplo: recolher combustível num posto avistado pelos Helldrivers ou seguir sem parar. Avisar antes de avançar o dia e os relógios.
4. **Volta.** Mostrar uma mudança material na Arca, uma reação de NPC e uma dívida pendente. Se o Castelo for salvo, colocar uma banca de peças com o emblema dos Mecânicos na Feira.

## História e direção de arte por lugar

A lista abaixo propõe intervenções. A ordem segue a prancha. Priorizar a leitura do cenário no zoom normal e dentro do raio de visão do jogador.

| # | Lugar | Cena ou escolha proposta | Direção visual |
|---|---|---|---|
| 1 | Arca do Povo | Cronista oferece a primeira expedição e registra quem voltou. | Pendurar o mapa na banca e acrescentar marcas das alianças. |
| 2 | Horta Velha | Deixar Bento reconhecer alguém entre os Mansos antes de decidir o destino da árvore. | Pulsos entre cisterna e raízes tornam a ligação visível. |
| 3 | Campo | Escolher entre comer as sementes dos Vale e guardá-las para a Arca. | Um moinho torto orienta o caminho até a adega. |
| 4 | Matagal | Abrir a estufa por cima ou cortar plantas e fazer barulho. | Vidro quebrado reflete a luz entre canteiros semelhantes. |
| 5 | Pântano | Seguir marcas de barqueiros ou arriscar um atalho contaminado. | Estacas numeradas distinguem as passarelas na água escura. |
| 6 | Estação Pura | Garantir água agora ou negociar acesso duradouro com os Puros. | Mudar a água e o som das bombas após a decisão. |
| 7 | Povoado | Cruzar nomes da clínica com o livro de visitas da Fazenda. | Letreiro de farmácia legível da bifurcação. |
| 8 | Ruínas Deterioradas | Dividir remédios com sobreviventes em troca de informação. | Marquise caída e azulejos claros diferenciam a farmácia. |
| 9 | Fábricas | Religar a linha para fabricar uma peça e atrair uma patrulha. | Esteiras e luzes de operação em sequência. |
| 10 | Ruínas Encobertas | Preservar páginas da biblioteca ou desmontar as estantes para atravessar. | Raízes rompem a fachada e conduzem ao arquivo. |
| 11 | Castelo da Ferrugem | Associar a taxa de entrada ao conserto do casco e à confiança dos Mecânicos. | Linha de água crescente e remendos permanentes depois do reparo. |
| 12 | Ilha da Mãe-Casco | Fazer Tssarah lembrar a promessa sobre os piratas e reagir à quebra do acordo. | Preservar a silhueta do submarino e destacar escada, escotilha e bandeira da facção. |
| 13 | Fazenda Feliz | Revelar a Despensa só após ouvir batidas ou encontrar uma página suspeita. | Talheres extras e marcas de arrasto antecipam o perigo sem entregar o segredo. |
| 14 | Deserto de Cinzas | Trocar tempo de abrigo pela chance de cavar combustível. | Faixas de cinza indicam o vento e o lado protegido. |
| 15 | Ruínas Desabando | Escorar o viaduto para a volta ou atravessar cedo. | Poeira e rachaduras antes da queda, com passagem segura distinguível. |
| 16 | Helldrivers | Negociar com Ilona pelos presos ou pela fita. Permitir recuperar a outra pista depois. | Faróis em patrulha, rampas numeradas e pinturas de gangue. |
| 17 | Cratera Enorme | Disputar um equipamento com os escavadores ou repartir a descoberta. | Sinalizar a descida com cordas e tripés no anel de rocha. |
| 18 | Ovo de Prata | Uma pergunta ao Oráculo pode custar a liberdade dele. | Manter o contraste do Ovo e desenhar reflexos das pessoas na casca. |
| 19 | Ruínas Intactas | Revelar uma inconsistência em prontuários do hospital ligados a Mimir. | Quebrar a repetição dos quarteirões com ambulâncias e uma ala iluminada. |
| 20 | Mata Morta | Decidir se seguem os rastros da vila queimada ou avisam a Arca. | Troncos carbonizados formam um caminho distinto da cinza. |
| 21 | Mata Densa | Pagar aos vigias ou cruzar o rio longe da ponte. | Abrir uma clareira entre as copas para destacar a travessia. |
| 22 | Culto Nova | Oferecer a Plutônia uma saída que preserve os fiéis e entregue o cartão. | Mostrar o silo abrindo conforme o efeito sonoro do mestre. |
| 23 | Outra Arca | A câmera pode virar prova pública contra o Presidente ou moeda de negociação. | Holofotes e símbolos de piso ajudam a navegar pelos seis andares. |
| 24 | Delta | Antes da contagem, mostrar quem espera na Arca. Registrar tanto o lançamento quanto o retorno. | Repetir o símbolo de Mimir nas pistas e no portão. Diferenciar os círculos por formas e iluminação. |

## Suspense e consequências

O diário público entrega os objetivos completos na entrada. Na Fazenda, o texto já manda libertar os presos da Despensa. Em Delta, antecipa a escolha do foguete. Isso é verificável em [zone-lore.js](../zone-lore.js), [compendium-lore.js](../compendium-lore.js) e [lore-ui.js](../public/lore-ui.js). Proponho que a ficha do mestre mantenha a sequência toda e que a do grupo só receba etapas liberadas.

**Exemplo para a Fazenda.** Na chegada, “Descubram por que a família preparou tantos lugares”. Após ler o livro, “Dois nomes são da nossa Arca. Onde dormiram?” Após as batidas, “Tirem os presos antes que a Vovó termine a canção”. Cada pista deve ter uma via alternativa e um botão de revelação manual.

**Exemplo para o Éden.** A fita indica cinco locais, a câmera identifica o portão e o cartão permite entrar. O Diário dá contexto ao dilema. A decisão de partir no foguete merece um registro próprio, assim como o retorno já previsto. Na sessão seguinte, o cronista relata quem partiu, quem voltou e quais promessas ficaram em aberto.

## Plano de execução

| Ordem | Entrega | Como validar |
|---|---|---|
| 1 • Progressão | Corrigir Delta, relógios e finais. Adicionar testes para os seis casos reproduzidos. | Mestre e dois jogadores concluem a trilha, recarregam a mesa e revisitam o Castelo sem reiniciar o prazo. |
| 2 • Cartografia | Unificar seletor e arraste, separar rumor de visita, garantir a volta. Atualizar o guia e a legenda do mapa. | Comprar uma vez, viajar, reconectar e voltar. Conferir custos e diário com os dois jogadores. |
| 3 • Primeira sessão | Prototipar Campo, custo de retorno e pistas graduais da Fazenda. | Em três sessões curtas, registrar tempo até a primeira decisão, dispensas de custo, pedidos de ajuda e revelações prematuras. |
| 4 • Consequências | Ligar Tssarah, Castelo e os dois epílogos à Arca e ao resumo. | Comparar duas mesas com escolhas opostas. Cada uma precisa ter pelo menos uma mudança visível e persistente. |
| 5 • Arte e acesso | Começar por Ruínas Intactas, Horta, Helldrivers e Delta. Testar dia, noite, celular e visão limitada. | Quem joga identifica uma entrada e um marco sem legenda. Verificar também contraste, navegação por toque, leitura de falas e oclusão atrás de objetos. |

**Meta para a próxima versão:** o grupo consegue planejar a primeira ida e volta, identificar Delta pelas pistas e reconhecer uma consequência da própria decisão ao regressar. O mestre mantém o controle de revelações e exceções.
