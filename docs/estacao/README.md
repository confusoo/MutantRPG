# A Estação Pura

A ilha usa os materiais da Arca, com concreto envelhecido, tubos oxidados e vegetação entre as instalações. A profundidade navegável continua definida pelas células originais. A suavização da margem é visual.

![Vista da ilha](island.jpg)

## Chaminé

O fuste de concreto tem 35 unidades de altura, uma por metro descrito na aventura. Uma escada com proteção acompanha o afunilamento do fuste até o ninho. A subida continua no ponto de acesso existente. O piso superior conserva o espaço jogável ao redor do ninho.

![Chaminé](stack.jpg)

## Edifícios

Na visão do mestre, os moradores que já estão dentro das salas deixam os telhados visíveis. O botão de interiores (⌂) permite examinar as salas. A entrada de personagens de jogadores também abre o telhado. Durante o combate, os ocupantes voltam a acionar o recorte.

![Sala de controle](control.jpg)

![Galpão de filtros](filters.jpg)

![Tanques de purificação](tanks.jpg)

## Verificação

Execute `STATION_REVIEW=1 node scripts/world3d-review.cjs esp_estacao` com Chromium e Playwright. A revisão usa uma mesa temporária, desativa a névoa de exploração nessa visualização e testa o recorte dos seis edifícios nas qualidades alta e baixa. As capturas incluem os rótulos do mestre.
