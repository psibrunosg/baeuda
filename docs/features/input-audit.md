# Auditoria de input e plano de melhorias

Base: skill `input-systems`, aplicada à web. Feita só por leitura do código: nada foi reproduzido no navegador nem em aparelho.

## O que já está bom

- Andar usa `e.code` (posição física: funciona em AZERTY) e normaliza a diagonal (`WorldMapBase.tsx`).
- Modal aberto trava o andar (`walkInput.ts`, com teste); campos de texto são ignorados.
- O botão de servir funciona com mouse, toque e teclado, e solta em `pointercancel`.
- Foco visível nos botões; alvos de 44px em tela de toque nos principais botões; caixas de clique generosas nos interiores.

## Achados

### P1: afetam quem joga

| # | Problema | Onde | Correção |
|---|----------|------|----------|
| 1 | Tecla presa: sem tratamento de `blur`. Alt+Tab ou perda de foco com a seta apertada perde o `keyup` e o avatar segue andando. | `WorldMapBase.tsx` (efeito de teclado), cópia em `NeighborhoodMap.tsx` | Hook `useWalkKeys(visible)` em `walkInput.ts`, que limpa as teclas em `blur` e substitui as duas cópias. |
| 2 | Arrastar vira clique: o R3F dispara `onClick` mesmo após arrasto. Na câmera "overview" (órbita), girar pode mandar o avatar andar ou entrar em um portal. | `onGroundWalkClick`, `PortalTrigger.tsx`, `InteriorTarget.tsx`, clique no chão da cidade | Ignorar se `e.delta > 6`, em um helper único. Testar antes na tela para confirmar. |
| 3 | Zoom da página bloqueado (`maximum-scale=1.0, user-scalable=no`), o que prejudica baixa visão (WCAG 1.4.4). | `index.html` | Remover as duas opções e conferir que pinça sobre o canvas continua controlando só a câmera. |

### P2: acessibilidade

| # | Problema | Onde | Correção |
|---|----------|------|----------|
| 4 | Objetos 3D só respondem a ponteiro. Sem mouse ou toque não dá para concluir as visitas aos interiores. | todas as cenas com `Target` ou `onClick` em mesh | Lista DOM de botões "o que há aqui", alimentada pelos mesmos `TapSpot` e pelo mesmo `onTap`. É a maior mudança: precisa de issue própria e de decisão pedagógica (a lista não pode entregar a resposta; ver `PEDAGOGY.md`). |
| 5 | Modais com `aria-modal` não movem nem prendem o foco, e não o devolvem ao fechar. | `src/ui/*Modal.tsx`, `BadgesHub.tsx` | Um hook de foco, ou `<dialog>` nativo com `showModal()`. |
| 6 | Atalhos 1/2/3 do diálogo aceitam repetição (segurar a tecla responde vários turnos) e ignoram modificadores. | `TravelDialogueModal.tsx` | `if (e.repeat \|\| e.ctrlKey \|\| e.metaKey \|\| e.altKey) return;` |
| 7 | Servir pelo teclado só para no `keyup`; se o botão perde o foco, continua servindo. | `LessonHud.tsx` | `onBlur={onHoldPourEnd}` |
| 8 | Servir exige segurar, sem alternativa de um toque. | `App.tsx`, `LessonHud.tsx` | Opção "tocar para começar e parar". Só se houver demanda. |

## Fora de escopo, de propósito

Gamepad, remapeamento de teclas, deadzone e buffer de ações: o GDD pede mouse/toque, WASD/setas, teclado e microfone, e o jogo não tem ações de reflexo. Uma camada genérica de ações seria código sem uso.

## Plano (uma PR por etapa)

1. **Correções pequenas:** achados 1, 6 e 7, com teste para o hook de teclas.
2. **Ponteiro e zoom:** achados 2 e 3, verificados no navegador (computador e retrato de celular). Toca `NeighborhoodMap.tsx` (arquivo compartilhado): só a ligação mínima.
3. **Foco nos modais:** achado 5.
4. **Interiores sem ponteiro:** achado 4, depois da decisão de design. O achado 8 pode entrar aqui.

Pronto em cada etapa: `npm test`, `npm run build` e conferência manual do comportamento corrigido.

## Não verificado

Comportamento em navegador e aparelho real, leitor de tela, microfone e voz, e os alvos de cada cena um a um.
