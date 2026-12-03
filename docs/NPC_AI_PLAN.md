# IA dos NPCs: auditoria e plano

Base: `master` em 0acaf1a. Régua: skill `ai-behavior-trees-utility-ai` (utility, ciclo de vida, cadência, teste sem navegador).
Escopo: moradores, visitantes e pets da cidade (`src/scene/npc*.ts`, `CityLife.tsx`). Os clientes do café são estados roteirizados e ficaram de fora.

## Veredito

A base é boa: destino escolhido por pontuação (utility + softmax), A* só ao trocar de destino, grade como camada de segurança e simulação determinística com testes. Não vale introduzir behavior tree: são 5 estados e uma prioridade curta. Também não vale reduzir a cadência de decisão (0,066 ms por passo na simulação). Os problemas estão em casos de borda e na diferença entre o que o teste simula e o que o jogo roda.

## Medições

`npm run sim:npc` (72 h de jogo): 0 colisões, 99% dos destinos alcançados, 0,5% do tempo preso.

Script descartável com 10 moradores, 40 min por cenário, relógio e clima como no jogo, jogador colocado de propósito perto de locais (os números de conversa são inflados em relação a uma partida real; carros sem o motorista neural):

| Cenário | Tempo na rua | Conversas (na pista) | Teleportes (maior) | `unstuck` |
|---|---|---|---|---|
| Dia (0 ou 3+ lições) | 71% | 35 (4) | 21 (4,7 m) | 56 |
| Chuva (1 lição) | 63% | 0 | 17 (9,2 m) | 56 |
| Noite (2 lições) | **3%** | 0 | 1 (1,1 m) | 6 |
| Mapa oculto e retomado | 71% | 38 (8) | 21 (4,7 m) | **302** (234 logo após voltar) |

No cenário de mapa oculto, o script simula 5 min fora a cada 1 min de jogo.

## Achados, por prioridade

1. **Cidade vazia na fase de noite.** `resolveWorldAtmosphere` fixa a noite enquanto o aluno tem 2 lições, e quase todos ficam em casa (3% na rua). O teste `nightOutdoorFraction < 0.15` aprova isso, porque na simulação a noite passa; no jogo, não. É justamente a fase que libera a praça com música.
2. **O teste não usa o relógio do jogo.** `gameHour` (`CityLife.tsx`) repete 7–20h de dia e 21–6h de noite; `npcHarness.hourAt` roda 24 h. Rotina, volta para casa e horários de loja são testados em um mundo que o jogador não vê. De dia, nunca anoitece.
3. **Teleporte visível.** O vigia de travamento (`npcSim.ts`, `stuckRuns >= 2`) move o NPC para o próximo ponto do caminho, que depois da suavização pode estar a vários metros.
4. **Voltar de um interior dispara o vigia.** O mapa oculto congela os NPCs (`useMapFrame`), mas `clock.elapsedTime` segue; `piT` e `refT` parecem vencidos e o NPC pula um ponto do caminho.
5. **Conversa começa na pista.** O bloco de conversa em `stepNpc` roda antes da trava de travessia e não olha o tipo do chão: o NPC para na rua ou na faixa para encarar o jogador.
6. **A conversa não ensina nada.** O NPC só gira para o jogador por 2,5 s: sem fala, balão ou áudio. É a maior oportunidade pedagógica do sistema.
7. **Rede neural onde uma fórmula basta.** O planejador (`npcBrains.planner`) foi treinado para imitar `idealUtility`, que está no próprio código. Em menus aleatórios de 8 lugares, a rede e a fórmula escolhem o mesmo primeiro lugar em 68% das vezes (isso mede divergência de ranking, não comportamento ruim). Não dá para ajustar um gosto sem retreinar.
8. **Menores.** `World.crosser` é passado e nunca usado; `void nx` sobra em `gateOpen`; o comentário do vigia diz 3 s e o código usa 2 s; `forward` aloca vetores a cada quadro (sem custo relevante hoje); não há visão em tela do destino e das pontuações (só `window.__city`).
9. **Sem teste** para conversa, chuva cancelando um destino, retomada de mapa oculto e relógio do jogo.

## Plano

Cada etapa cabe em um PR e começa pelo teste que falha.

| # | Etapa | Muda | Pronto quando |
|---|---|---|---|
| 1 | Um relógio só | Mover `gameHour` para `npcSim.ts`; harness aceita o modo dia/noite do jogo | O teste roda os três climas do jogo |
| 2 | Vida noturna (achado 1) | Na noite, destinos de lazer ganham valor (praça, pizzaria, café) e parte dos moradores fica fora | 30–50% na rua à noite, nenhum em loja fechada |
| 3 | Correções de ciclo de vida (3, 4, 5) | Sem conversa em `ROAD`/`ZEBRA`; reiniciar os vigias quando `t` salta; replanejar em vez de teleportar, ou teleportar só fora da vista do jogador | 0 conversas na pista; 0 `unstuck` por retomada; nenhum salto > 0,6 m à vista |
| 4 | Conversa que ensina (6) | Balão e fala curta em inglês conforme destino e hora ("I'm going to the bakery."), em `src/content/speech/`, segundo `PEDAGOGY.md` | Cada conversa fala o destino real; áudio no manifesto |
| 5 | Utility legível (7) | Trocar a rede do planejador por pontuação direta (`idealUtility` + softmax); remover o planejador do JSON e do treino | Métricas da simulação mantidas ou melhores; menos código |
| 6 | Depuração e limpeza (8) | Com `?dev=1`, mostrar estado, destino e pontuações; remover sobras | Visível no navegador, computador e retrato |

**Situação:** 1 e 2 feitas. A noite virou um começo de noite (19h–22h em repetição): 66% na rua na simulação, em vez de 4%. A meta de 30–50% foi trocada porque o dia fica em 74% e a faixa escolhida mantém a cidade um pouco mais calma. Visitas a lojas fechadas ficaram em no máximo 0,7% (8 sementes, três climas): a estimativa de chegada conta o desvio do caminho e quem chega a um local já fechado vai embora. Os testes de rotina antigos continuam num dia de 24 h, como teste do motor; os climas do jogo ficam em `npcAtmosphere.test.ts`. A 3 está no PR 85, que tem sua própria auditoria em `docs/superpowers/plans/`.

A 4 está feita: quem para para conversar diz o destino real ou cumprimenta conforme a hora, com legenda, áudio e um balão marcando quem fala.

A 5 está feita: `placeUtility` (em `npcTown.ts`) escolhe o destino direto, com sorteio softmax. Dois pesos mudaram para manter o comportamento: casa (base 0,9 e +1,0 depois das 19h) e distância (2,4). Média de 6 sementes, antes → depois: visitas por hora 1,61 → 1,56 (dia), 1,55 → 1,53 (chuva), 1,17 → 1,30 (noite); na rua 73% → 72%, 65% → 66%, 66% → 72%.

A 6 está feita: com `?dev=1`, um painel mostra os cinco moradores mais próximos, o que fazem e as três melhores opções de cada um; saíram `World.crosser`, os `void` sem uso e `CELL_SIZE`.

Ordem: 1 → 2 e 3 → 4. A 5 é independente, mas mexe nos mesmos arquivos, então um PR por vez.

## Decisões para o dono do projeto

- A rede do planejador: decidido trocá-la pela fórmula (etapa 5 pedida pelo usuário em 2026-12-03).
- A noite deve ser animada (etapa 2) ou calma de propósito?
- A etapa 4 gera áudio novo.

## Não verificado

Nada foi visto no navegador. Os achados 1 a 5 vêm da leitura do código e da simulação.
