# Auditoria da IA dos NPCs e plano de melhorias (2026-12-03)

Base: `master` em `0acaf1a`. Critério: skill `disciplines:game-ai` (percepção, decisão, caminho, direção, animação). Nada de código foi alterado.

## Veredito

A base é boa. A* com heurística octile admissível e sem cortar quinas, rede de direção sobre waypoints, grade como camada de segurança, watchdogs, simulação determinística com testes de limiar. Em 3 dias de jogo (`npm run sim:npc -- 3 77`): 0 passos dentro de prédios ou do rio, 99% dos destinos alcançados, 0,5% de tempo travado. Não é preciso trocar a arquitetura.

Camadas: a máquina de estados (`idle`, `walk`, `inside`, `chat`, `gone`) cabe em `stepNpc`; não há motivo para behavior tree ou GOAP.

## Achados, por prioridade

Os números vêm de uma sonda temporária sobre o código real, sem navegador.

| # | Achado | Evidência | Onde |
|---|---|---|---|
| 1 | Quando o relógio salta e os NPCs ficaram parados, o watchdog de 12 s dispara em todos e cada um pula um waypoint. No jogo, isso deve acontecer ao voltar para a aba. | Salto de 60 s: 259 pulos em 259 NPCs andando | `npcSim.ts` (`piT`, `refT`); `CityLife.tsx` usa `clock.elapsedTime` |
| 2 | O desencalhe teleporta o morador até o próximo waypoint, que pode estar longe e à vista do jogador. | 9 saltos em 26 min, o maior de 5,95 m | `npcSim.ts:343-348` |
| 3 | Com exatamente 2 lições concluídas a cidade é sempre noite e esvazia: quem chega em casa não sai mais, porque a hora circula entre 21h e 6h. | De 10 moradores na rua para 1 em 2 min, depois 0 | `CityLife.tsx:327`, `immersion.ts:21`, `npcSim.ts:244` |
| 4 | A conversa começa em cima da rua ou da faixa, e o morador fica parado 2,5 s ali, travando carros. | 27 de 88 conversas (31%) | `npcSim.ts:270` |
| 5 | A conversa não mostra nada: o morador só para e vira. O jogador não tem como saber que houve interação. | Leitura: `CityLife.tsx` não trata `chat` | `CityLife.tsx:397-411` |
| 6 | Uma única busca A* pode estourar o quadro. A média do simulador esconde o pico. | Mediana 3,9 ms, p95 17,6 ms, máximo 40 ms (desktop, sob Vitest) | `npcNav.ts:231` |
| 7 | A rede "planner" só imita `idealUtility`, uma fórmula que está no próprio código e é mais precisa. | Arrependimento médio 0,33 contra 0 da fórmula | `npcBrains.ts:173-224`, `npcTown.ts:159` |
| 8 | Código morto: a rede `crosser` não é usada pelos moradores (toda faixa tem semáforo); `mayCross`, `zebraClear` e os caminhantes de grafo só servem à comparação "antes" e a testes antigos; sobram `void nx`, `void ix`, `void iz`. | Busca por uso | `cityBrains.ts:125-159`, `cityLifeLogic.ts:401-499`, `npcHarness.ts` |
| 9 | Carros não enxergam cachorro nem gato (não entram em `people`). | Leitura, não medido | `CityLife.tsx:399-404` |

### O que não mudar

A rede de direção se paga contra uma alternativa simples (4 linhas, sem ajuste): 144 batidas contra 1030 nos percursos de treino, 254 contra 921 em sementes novas. Ressalva: em sementes novas ela passa perto de estranhos quase o dobro (278 contra 149 passos). Manter.

## Plano

Cada fase é uma issue com um PR. A ordem é por efeito visível sobre o risco.

### Fase 1: comportamentos errados (achados 1, 2, 4)

- Salto de relógio: acumular em `World.t` o `dt` já limitado, em vez do relógio da cena. Atenção: o semáforo dos pedestres (`canStartCrossing(w.t)`) e o dos carros (`Traffic`) precisam do mesmo relógio.
- Teleporte: não saltar com o jogador perto; antes, replanejar ou trocar de destino.
- Conversa: só começar em célula `FREE`.
- Teste: salto de `t` sem pulo de waypoint; nenhum deslocamento acima de 1 m num passo com o jogador ao lado; nenhuma conversa em `ROAD` ou `ZEBRA`.

**Feita (2026-12-03).** Duas diferenças em relação ao plano:

- O relógio da cena não mudou: os watchdogs agora somam o `dt` de cada NPC (`piAge`, `refAge`), então o semáforo continua como estava.
- Não há mais teleporte: após dois replanejamentos o morador anda direto até o waypoint por 3 s. O teleporte escondia um erro em `findPath`, que para quem estava na rua ou na faixa começava o caminho na calçada; sem a correção, duas de seis sementes ficavam um terço do tempo travadas.

Depois de juntar o hotel, a semente 5 ficou 14% do tempo travada. Duas causas antigas que o teleporte também escondia, corrigidas:

- O waypoint de quina contava como alcançado a 0,5 m, antes de o próximo estar à vista (fresta entre a banca de frutas e o café).
- A rede de direção circula em volta do waypoint na fresta entre a farmácia e o pet shop. O vigia agora mede aproximação (6 s sem chegar mais perto) e segue o caminho em linha reta, em vez de pular o waypoint.

Em 16 sementes de 3 dias: tempo travado médio 0,97% (pior 4,2%), contra 0,85% (pior 2,5%) na `master`, e nenhum salto contra 265. Andando em linha reta o morador não desvia de outros moradores; só para diante do jogador. As duas frestas continuam estreitas (0,2 a 0,4 m); alargá-las na grade seria o próximo passo.

### Fase 2: noite viva (achado 3)

- Decisão de produto antes: a noite deve ser quase vazia ou ter movimento (café até 21h, pizzaria até 23h, estação até 24h)?
- Se for ter movimento: fazer a hora correr as 24h e usar `timeOfDay` só como hora inicial, ou dar saídas noturnas a parte dos moradores.
- Teste: pelo menos N moradores na rua após 10 min de noite.

### Fase 3: desempenho no celular (achado 6)

- Medir primeiro num aparelho real.
- No máximo um `plan()` por quadro (os outros esperam o seguinte). Se ainda houver pico, guardar caminhos entre pares de locais.
- Teste: no máximo uma busca por passo do simulador.

### Fase 4: limpeza (achados 7, 8)

- Trocar `planScore` por `idealUtility` com o mesmo sorteio softmax (recalibrar `PLAN_TEMP`: a escala muda). Remove o treino do planner e parte do JSON.
- Remover `crosser`, `mayCross` e o modo `legacy` do simulador, com seus testes.
- Teste: os limiares atuais de `npcAutonomy.test.ts` continuam passando (a comparação com `legacy` sai).

### Fase 5 (opcional, produto): moradores que ensinam (achado 5)

- Balão e fala curta em inglês ao conversar, conforme `docs/PEDAGOGY.md` e o contexto do morador (indo à padaria, voltando para casa, chovendo).
- É o maior ganho para o jogo, mas é recurso novo: precisa de GDD curto, áudio em `src/content/speech/` e arte do balão.

O achado 9 é pequeno e pode entrar junto da fase 1 se incomodar na tela.

## Não verificado

- Nada foi visto no navegador. O achado 1 foi reproduzido saltando o relógio na simulação, não trocando de aba.
- Tempos de A* só em desktop.
- `npm test` e `npm run build` não foram rodados (nenhum código mudou).
- O portão de travessia usa a direção do corpo, não a do caminho (`npcSim.ts:323`); não testei se isso causa falha.
