# Handoff — Baeuda

Projeto: Baeuda (jogo 3D de ensino de inglês; React 19, three.js, R3F, Vite, TypeScript strict).
Pasta: `C:\Users\ACPO Empreendimentos\Documents\Github\baeuda`, branch `master` (`ea1f71a`, PR #120).
Regras e processo: `CLAUDE.md`. Docs: `docs/ARCHITECTURE.md`, `docs/GDD.md`, `docs/PEDAGOGY.md`.
Atualizado em 2026-12-10.

## Feito (mesclado na `master`, `ea1f71a`)
- Mapas e interiores até o PR #120. Os 6 mapas do último backlog entraram: #115 Vila Nevada, #116 Píer, #117 Porto, #118 Feira, #119 Mercado Noturno, #120 Castelo. Todas as issues de mapa 3D foram fechadas; não há issue aberta.
- NPCs autônomos: PRs #77, #85, #87, #93, #94, #95. `docs/NPC_AI_PLAN.md` descreve o estado de antes.

## Não feito
- Nunca verificado em nenhum PR recente: áudios (ninguém ouviu), celular real e deitado, missão completa em retrato nos mapas novos, o visual depois das fusões (gorro da Greta, portal do porto no extremo leste, fachadas à noite/chuva), site publicado (`Deploy Pages`).
- Correções que exigem regenerar mp3 (kokoro não está instalado nesta máquina): `winter_ask_cocoa` diz "Great skating!" (aluno só achou os patins); `flea_done` diz "It is worth more!" (ensina "worth" como "vale a pena": trocar por "It is worth it!"). Contagem de mp3 do porto (27 ou 28) sem conferir.
- Config de mapa duplicada em `worldNavigation.ts` e no `*Layout.ts` (Vila Nevada, Píer, Porto); só um teste trava a igualdade.
- Aviso "Timeout calling onTaskUpdate" do vitest em máquina lenta (flake conhecido; os testes passam).
- Itens menores do `NPC_AI_PLAN.md` (achados 8 e 9) não conferidos.

## Em andamento: avaliação do jogo com Playwright (4 personas)
Pedido do usuário: usar o Playwright (microsoft/playwright) para jogar 10 min como 4 personas e escrever o 1º relatório sobre o aprendizado: (1) criança sem inglês, (2) adolescente gamer com pouco inglês, (3) adulto com pouco inglês, (4) professor avaliando se vale indicar. **Não concluído: nenhuma persona terminou os 10 min e não há relatório.**
- Ferramenta: `docs/playtest/rc.mjs` (servidor HTTP que controla um Chromium do Playwright: `node rc.mjs <nome> <porta> <LxA> <touch 0|1> [?query]`, depois `curl -X POST localhost:<porta> -d '[{"c":[x,y],"w":ms},{"hold":[x,y,ms]},{"btn":"Enter"},{"js":"..."}]'` devolve texto da tela e salva `s###.png` e `log.txt` em `<nome>/`) e `lib.mjs`. Precisa de `npm i playwright && npx playwright install chromium` numa pasta fora do repositório (não é dependência do jogo) e de um build servido em `localhost:5602` (`npx vite build --outDir <pasta> && npx vite preview --outDir <pasta> --port 5602`). Rodar WebGL em swiftshader é lento (~1 fps, ~25 s por ação): usar **um navegador por vez**; dois ao mesmo tempo travaram a máquina. Matar sobras: processos `chrome-headless-shell` e `node rc.mjs`.
- Como o jogo se joga: rua (clique no chão anda; ▶ `aria-label="Enter"` entra no café) → café: Leo pede "Cup/Water/Coffee/Hot coffee/Cold water, please" e o aluno toca o objeto; anel amarelo de dica aparece após ~5 s; depois vem "Pour." (segurar o botão ou a jarra, embaixo no centro). Posições a 1024x768: copo (447-588, ~300), jarra de água (568-577, 298), bule (515, 296). O cronômetro do HUD só conta dentro do café.
- Observações até agora (criança, tablet 1024x768, só 1 sessão parcial):
  - Na rua, tocar em gato, cachorro e no Leo só faz o avatar andar: sem fala nem reação. A única instrução é uma pílula em português; o botão ▶ fica sobre um telhado verde. A criança passou ~2,5 min sem aprender nada antes de entrar no café.
  - O café levou ~15-25 s de tela preta ao entrar (no swiftshader; com GPU real talvez menos: não medido).
  - O contraste visual funciona: após "coffee" o copo enche e solta vapor ("hot coffee"); "cold water" mostra o copo com gelo. O anel de dica ajuda quem não sabe a palavra. Tocar um objeto errado não mostrou texto de erro.
  - A legenda em inglês aparece no balão: depende de ler; áudio não foi ouvido (headless).
  - O passo "Pour." não avançou com eventos sintéticos; falta testar com `hold` real (já adicionado ao `rc.mjs`).
- Falta: refazer a sessão da criança com `hold`, jogar as outras 3 personas (sugestão: adolescente desktop 1366x768, adulto celular 390x844, professor desktop 1440x900 que também abre Ajuda `?`, Mapa, Troféus, Mochila e `?dev=1`), ler `log.txt`/capturas e escrever o relatório (aprendizado por persona, onde travaram, o que ensina de fato, recomendação do professor).

## Git
- Não rastreados na pasta principal: `.claude/skills/`, `HANDOFF.md`, `founder/` (plano de negócio; não é do jogo). Não commitar sem pedir.
- Worktrees antigos podem existir em `.claude/worktrees/`.

## Próximos passos
1. Abrir o jogo e conferir os 6 mapas novos (computador e retrato), incluindo os portais na cidade. **needs user**.
2. Ouvir os áudios `public/audio/lesson1/*.mp3`, regenerar as falas ruins ou trocadas (`scripts/generate_audio.py`, exige kokoro). **needs user**.
3. Testar em celular real. **needs user**.
4. Definir novas issues de mapa (o backlog acabou). **needs user**.

## Para retomar
- `npm ci` e `npm run dev` (ou `preview_start` com `baeuda-dev`, porta 5173); `?dev=1` abre o painel para pular fases.
- Processo: o diretor revisa, o líder abre PR sem `--draft` e nunca mescla; mesclar só com "Sim, mesclar" do usuário (ou conforme a memória `merge-maps-without-asking`): `gh pr merge N --merge --match-head-commit <hash revisado>`, esperar CI verde e conferir o deploy (`Deploy Pages`). Depois arquivar o chat do líder.
- Testes em worktrees: `npm ci` limpo (o CI não tem `@types/node`).

## Não refazer
- Não usar `node:fs`/`node:path` em testes (quebra o build no CI); usar `import.meta.glob`.
- Portal de cidade: folga de 0,6 m, trajeto livre, 3 m de qualquer outra porta, rio (x 9,45..11,75) e mar (z>12,2) bloqueiam. A promenade sul está lotada.
- Cada mapa tem linha própria de conceitos em `lesson1Cafe.ts` (y já usados: -14,45, -16,55, -18,65, -20,75, -22,85, -24,95, -27,05; próximo: -29,15).
- Todo mapa novo entra no aprendizado: conceitos em `types.ts`, `constellation.ts`, `curriculumMap.ts`, `srsEngine.ts`, `lesson1Cafe.ts`, `CONCEPT_AUDIO_KEY` e `interiorCompletion.ts`.
- Mesclar com o hash do head revisado, não calculado na hora.
- Blender fica em espera; nada de assets baixados nem dependências novas.
