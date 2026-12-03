# Baeuda — Auditoria e plano de desempenho

**Medido em:** 2026-12-03 · commit `0acaf1a`

## 1. Como foi medido

- Intel UHD Graphics 620, Windows 10, canvas 1024×768, servidor de desenvolvimento (`npm run dev`), navegador embutido com o painel **oculto**.
- Chamadas de desenho e triângulos: contados nas chamadas WebGL. São confiáveis.
- Tempo: duração do quadro no `requestAnimationFrame` + `readPixels` para esperar a GPU. Mediana de 10 a 20 quadros. **Serve para comparar, não é o FPS do jogo**: repetir numa build de produção, com a janela visível.
- Não medido: celular real, aquecimento, p95/p99, memória, engasgo de shader, custo do Bloom/Vignette e do desfoque CSS.

## 2. Linha de base

| Cena | Chamadas | CPU (ms) | CPU + GPU (ms) |
|---|---|---|---|
| Cidade | 515–560 (≈290–310 são sombra) | 9–11 | 80–92 |
| Supermercado | 152 | 3,4 | 36 |
| Aeroporto | 77 | 2,6 | 46 |

Cidade: ≈490–530 mil triângulos por quadro.

| Experimento na cidade | CPU + GPU (ms) |
|---|---|
| Base | 80–92 (duas cargas deram 80 e 91: ruído alto) |
| MSAA do compositor 4 → 0 | 80 |
| Canvas 768×576 em vez de 1024×768 | 59 |
| Sem enviar os desenhos de sombra à GPU | 91 (sem ganho) |

Build: `three-vendor` 328 kB, `index` 126 kB, `react-vendor` 70 kB, `city-shops` 20 kB (gzip). `public/` tem 7,2 MB.

**Conclusão:** na máquina medida o limite é a GPU, principalmente por pixel; a CPU (≈10 ms) cabe em 60 FPS no desktop, mas pesa em celular. A cidade é o pior caso. O teste do MSAA tem ganho dentro do ruído: não está provado.

## 3. Orçamento proposto

- Celular intermediário: 30 FPS estáveis (33 ms). Notebook com GPU integrada: 30 FPS no mínimo, 60 como meta.
- Por mapa: até 200 chamadas de desenho e 300 mil triângulos por quadro.

## 4. Estado

- **Item 0 (feito):** `?dev=1` mostra fps, ms, p95, chamadas, triângulos, nível e dpr. `?quality=0|1|2` fixa o nível para comparar. Falta a linha de base em build de produção e celular.
- **Item 1 (feito):** abaixo de 30 fps desce um nível, acima de 55 sobe; depois de 4 trocas só desce, nunca volta a subir. Nível 0: dpr até 1,5, MSAA 4, sombra 2048. Nível 1: dpr 1, sem MSAA. Nível 2: dpr 0,75, sombra 1024. Ganho em aparelho real ainda não medido.

## 5. Plano, em ordem

Cada item é um PR, medido antes e depois na mesma cena, 3 vezes. Se não melhorar, reverter.

| # | Melhoria | Onde | Ganho esperado | Risco |
|---|---|---|---|---|
| 0 | Medidor no `?dev=1` (ms, chamadas, triângulos via `gl.info`) e linha de base em build de produção, desktop e celular | arquivo novo | mede o resto | nenhum |
| 1 | Qualidade adaptativa: `PerformanceMonitor` (drei, já instalado) baixa o `dpr` (1,5 → 1 → 0,75), depois MSAA e sombra 2048 → 1024 | `ExperienceCanvas.tsx` | o maior: 44% menos pixels deu ≈25–35% menos tempo | imagem menos nítida em aparelho fraco |
| 2 | Juntar a geometria estática da cidade com `paint`/`merge` do `toyKit` (como nos interiores). Há ≈300 materiais declarados em linha em cidade, lojas e prédios | `NeighborhoodMap`, `CityShops*`, `TownBuildings` | menos CPU; chamadas de 520 para perto de 200 | médio: manter cliques, névoa de loja bloqueada e animações; um quarteirão por PR |
| 3 | Fazer o `memo` do `ExperienceCanvas` funcionar: `onExitInterior`, `onOpenWardrobe`, `onOpenBarberDialogue`, `onOpenPostBankDialogue` e `streetDiscoveries ?? []` são novos a cada render, e na lição o `App` renderiza todo segundo | `App.tsx` | menos engasgo em lição e diálogo (não medido) | baixo |
| 4 | Parar ou reduzir o desenho quando um modal cobre a cena (`frameloop`) | `ExperienceCanvas.tsx`, `App.tsx` | bateria e calor | baixo; conferir transições de câmera |
| 5 | Menos projetores de sombra: tirar `castShadow` de peças pequenas | cidade | CPU e GPU em celular (sem ganho de GPU no teste acima) | visual; fazer junto com o item 2 |
| 6 | Medir Bloom, Vignette, `ContactShadows` e os `backdrop-filter` do `index.css` (21 linhas) com o medidor; desligar no nível baixo o que pesar | canvas, CSS | desconhecido | baixo |

Fora do plano por enquanto: dividir mais o bundle (os interiores já são `lazy`) e trocar bibliotecas.
