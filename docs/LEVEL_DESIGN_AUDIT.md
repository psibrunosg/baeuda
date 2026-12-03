# Auditoria de level design e plano de melhorias

**Data:** 2026-12-03 · **Base:** `master` em `0acaf1a` · [GDD](GDD.md) · [Pedagogia](PEDAGOGY.md)

## Resumo

O espaço funciona: nenhuma porta da cidade é inalcançável. O problema é a **ordem das experiências**. Há 18 mapas abertos desde o primeiro segundo, sem caminho sugerido, e a maioria deles não conta para o nível do aluno.

## O que foi medido

Caminhada a 3,2 m/s a partir do spawn (porta do Café), caminho mais curto em grade de 0,1 m sobre `TOWN_OBSTACLES` e a água.

| Anel | Distância | Tempo | Destinos |
|---|---|---|---|
| Perto | até 8 m | até 2,5 s | Padaria, Clínica, Pet Shop, Mercado, Praça, Pizzaria, Farmácia |
| Médio | 8–14 m | 2,5–4,3 s | Boutique, Correio, Livraria |
| Longe | 14–20 m | 4,3–6,2 s | Barbearia, Fazenda, Escola, Casa do Leo, Tech, Museu, Pneus, Supermercado, Estação, Obra |

- As 15 portas com `*_TOWN_DOOR` e o portão da fazenda são alcançáveis.
- As distâncias são curtas. Não há motivo para aumentar a cidade antes de organizar o que existe.
- Um toque único no chão não alcança, a partir do spawn, as portas de Barbearia, Obra, Correio, Supermercado e Pneus: `WorldMapBase` e `NeighborhoodMap` andam em linha reta, sem contornar. Tocar no anel da porta entra direto, então não trava o jogador.

## Achados, por gravidade

### 1. A maior parte do conteúdo não move o nível
`evaluateCefrProgress` (`cefrEngine.ts`) só conta Café, Mercado, Praça, Pizzaria e Farmácia, mais 3 descobertas de rua. `computeNextBestStep` nunca recomenda os interiores 2,5D, a Estação, o Aeroporto ou o Museu.
**Visto no navegador:** um progresso salvo com 7 interiores/mapas concluídos continua em `Pre-A1 · 1/5`.

### 2. Sem ordem nem ensino antes do teste
- O minimapa (`CityMinimapModal.tsx`) lista os 18 mapas de `ACTIVE_WORLD_MAPS` sem bloqueio nem sugestão. O Aeroporto está a um toque para um aluno novo.
- Os interiores não declaram nível CEFR. Museu (`enormous`, `delicate`) e Padaria têm o mesmo peso na navegação.
- Não há curva de ritmo (ensinar, praticar, respirar, desafio) entre mapas.

### 3. A névoa só existe em dois lugares
Só Mercado e Praça têm bloqueio. O resto da cidade é aberto, apesar de o GDD dizer que o progresso "libera quarteirões". Os dois sistemas se contradizem para o jogador.

### 4. A fila de missões pode parar no 2º passo
`CITY_QUESTS` é linear (`getActiveQuest` devolve a primeira não concluída). A 2ª pede banana, que só sai da banca do Mercado, bloqueada enquanto `locations.market === 'unexplored'`. O Mercado só abre com o Pre-A1 completo (5 etapas). Um aluno novo termina a 1ª missão e fica com as 6 seguintes paradas atrás desse portão. Não é trava definitiva.

### 5. Entregar missão não usa o espaço
O botão de entrega da mochila funciona de qualquer lugar e teleporta o avatar até o NPC. O jogador nunca precisa encontrar ninguém.

### 6. Orientação fraca na rua
- Visto no navegador: não há nome nem ícone sobre os prédios; os anéis de porta só mudam de cor.
- Visto no navegador (computador e 375×812): da avenida, a fileira sul aparece como telhados.
- A pílula diz "entre no café", mas o próximo passo sugerido não aparece no mundo.
- Em retrato, a vista cobre pouco mais que o Café; os vizinhos ficam fora da tela.

### 7. Dois jeitos de chegar ao mesmo lugar
No minimapa, "Artisan Bakery" aparece duas vezes: o chip entra no interior, o cartão teleporta para a rua. O diretório de rua não lista Escola, Supermercado, Clínica, Museu nem Estação.

### 8. A ajuda em português some cedo
`resolveImmersionTier` usa a contagem de estrelas. Palavras apenas ouvidas nos interiores viram estrela, então o jogo passa a instruir só em inglês um aluno ainda em Pre-A1 (visto no navegador).

### 9. Revisão acumulada sem saída no espaço
O progresso salvo pedia "Refresh 73 fading words". `recordInteriorCompletion` não dá crédito em revisita, então voltar a um mapa não ajuda a revisar.

## Plano

**Feitos:** itens 1 (`domain/neighborhoodGraph.ts`; nível só onde os docs ou a issue informam) e 2.

Ordenado por efeito e custo. Cada item é uma issue e um PR.

| # | Entrega | Resolve | Mexe em | Pronto quando |
|---|---|---|---|---|
| 1 | **Grafo do bairro como dado**: para cada mapa, nível, o que exige e o que concede, com um teste de alcançabilidade (missões incluídas) | base para 2–4; 4 | arquivo novo em `domain/`, teste | o teste falha se um item de missão fica atrás de um portão que depende dele ou de passos posteriores |
| 2 | **Destravar a fila de missões**: reordenar para a banana vir depois do Mercado | 4 | `inventoryAndQuests.ts` | o teste do item 1 passa |
| 3 | **Interiores contam**: nível por mapa e "próximo passo" recomendando um interior do nível atual | 1, 2 | `cefrEngine.ts`, `nextBestStep.ts`, `curriculumMap.ts` | concluir um interior muda o progresso ou a recomendação |
| 4 | **Minimapa por anéis**: uma entrada por lugar, agrupada por nível, destaque no sugerido; os demais continuam acessíveis, esmaecidos | 2, 7 | `CityMinimapModal.tsx` (compartilhado) | sem duplicatas; visto em computador e celular |
| 5 | **Guia no mundo**: placa com ícone sobre cada porta, farol sobre a porta sugerida e seta na borda quando fora da tela | 6 | arquivo novo em `scene/`, ligação mínima em `NeighborhoodMap.tsx` | o destino sugerido é achado em retrato sem abrir o mapa |
| 6 | **Fachadas sul visíveis**: letreiro virado para a avenida ou telhado translúcido perto do avatar | 6 | cena da cidade | porta identificável da avenida |
| 7 | **Entrega presencial**: o botão leva o marcador até o NPC e a entrega acontece ao chegar | 5 | `App.tsx` (ligação mínima), mochila | entregar exige estar perto |
| 8 | **Revisita vale revisão**: repetir um interior renova o intervalo das palavras dele, sem moedas | 9 | `interiorCompletion.ts` | teste de intervalo |
| 9 | **Imersão pelo nível**, não só pela contagem de estrelas | 8 | `immersion.ts` | Pre-A1 continua em onboarding/misto |

**Decisões do dono antes de começar:**
- Item 3: os interiores novos passam a **contar como requisito** de nível ou só como recomendação? Recomendação: só recomendar primeiro, sem mudar requisitos de quem já tem progresso salvo.
- Itens 3–4: bloquear mapas ou só sugerir? Recomendação: só sugerir.

**Sobre os mapas planejados:** há 28 issues de mapa abertas. Cada mapa novo agrava os achados 1, 2 e 7; vale concluir os itens 1–4 antes de abrir mais (o Hotel já está em andamento).

## Limites desta auditoria

- Não foi feito playtest com aluno.
- No navegador: cidade em computador e retrato, e o minimapa em computador. Nenhum interior foi aberto.
- Alcançabilidade e distâncias medidas só na cidade; os interiores têm testes de layout próprios, não rodados aqui.
- Os achados 4 e 5 vêm da leitura do código, sem reprodução com progresso zerado.

**Pedir a um jogador:** "Comece do zero e jogue 15 minutos. Onde você não soube para onde ir? Qual missão pareceu impossível? Quando o inglês nas instruções atrapalhou?"
