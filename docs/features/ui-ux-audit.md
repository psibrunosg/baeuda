# Auditoria de UI/UX (2026-12-03)

Base: guia `game-ui-ux`. Vista no navegador em 375×812 (HUD, Troféus, Mapa), 812×375 e 1280×720 (HUD). Guarda-roupa medido só por script.

## O que já está bom

- HUD ancorado, com `safe-area-inset` e `100dvh`; no retrato e na paisagem nada essencial se sobrepôs no mapa da cidade.
- Escape fecha as telas e o foco voltou ao botão de origem (Troféus e Guarda-roupa).
- `focus-visible`, `prefers-reduced-motion`, modais viram folha inferior no celular.

## Achados

### P1: bloqueiam ou excluem o jogador

1. **Erro em um painel deixa a tela em branco.** Não há ErrorBoundary na UI. Reproduzido: um perfil salvo com conceitos que esta versão não conhece (progresso do Hotel, de outra branch, na mesma porta) quebra Troféus em `buildSrsReviewPairs` (`src/domain/srsEngine.ts`, `meta.icon`). Acontece com quem volta para uma versão anterior.
2. **Zoom bloqueado.** `index.html` usa `maximum-scale=1.0, user-scalable=no`.
3. **Modais não recebem nem prendem o foco.** Em Troféus, Mapa e Guarda-roupa o foco fica fora do `role="dialog"`, e os botões do HUD atrás continuam alcançáveis por Tab.

### P2: toque e leitura

4. **Alvos abaixo de 44 px.** Mochila 33×28, pílula de missão 284×24, "Avanço" 218×28, moedas 58×32, fechar 32×32, abas de Troféus 27 px de altura, destinos do mapa 35 px, "Start" 36 px, HUD 40×40.
5. **Texto de 10 e 11 px** na pílula de orientação, na missão e nos cartões (cerca de 20 regras em `src/index.css`).
6. **Contraste.** Branco sobre laranja em "Practice" e "Start": 3,6:1 (mínimo 4,5). Medalhas bloqueadas com opacidade 0,62: legenda estimada bem abaixo de 4,5.
7. **Idioma não marcado.** `<html lang="en">`, mas as orientações são em português: leitor de tela pronuncia errado.

### P3: clareza

8. Botões só com emoji no topo (câmera, mapa, troféus) não têm rótulo visível; o desenho muda conforme o sistema.
9. Mochila vazia mostra "· · ·", e tocar na mochila cheia não faz nada (`InventoryQuestBar.tsx`).
10. Mapa: 18 destinos em pílulas soltas, sem agrupamento nem indicação de visitado.
11. Paisagem e computador: a pílula de orientação atravessa o palco.

## Plano (um PR por item)

| Ordem | Entrega | Achados | Pronto quando | Arquivos compartilhados |
|---|---|---|---|---|
| 1 | ErrorBoundary nos painéis e ids desconhecidos ignorados no SRS | 1 | teste com id desconhecido passa; Troféus abre | `App.tsx` (montagem) |
| 2 | Foco no painel e `inert` no que está atrás (`<dialog>` descartado: a camada superior esconderia avisos e legendas) | 3 | foco entra, não sai e volta; teste | `App.tsx`, `index.css` |
| 3 | Zoom liberado e `lang="pt-BR"` nos textos em português | 2, 7 | pinça funciona no celular; toques no 3D intactos | `index.css` |
| 4 | Alvos ≥ 44 px, texto ≥ 12 px, contraste ≥ 4,5 | 4, 5, 6 | script de medição sem falhas em 375×812 | `index.css` |
| 5 | Rótulos no topo e retorno da mochila | 8, 9 | visto no celular | `index.css` |
| 6 | Mapa agrupado e pílula compacta | 10, 11 | visto nas três telas | `CityMinimapModal.tsx`, `index.css` |

Os itens 2 a 6 tocam `index.css`: fazer em sequência.

## Não verificado

Missões, Histórias, Prática, Diálogo, Curiosidade, aula no café, interiores, modo noturno, leitor de tela, aparelho real, gamepad (o jogo não tem suporte; fora do plano). Se WASD move o personagem com um modal aberto: conferir no item 2.
