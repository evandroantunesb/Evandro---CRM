# Checkpoint — PR 3 correção (Kanban e pergunta ao avançar) — Jay (Backend)

- Branch: `feat/kanban-proximo-passo`, worktree `C:/dev/crm-desconto`. SHA de base: `06bbf096`.
- Concluído: itens 1 a 7 da rodada de correção; item 8 parcial.
  - `src/lib/leads-parados.ts`: páginas de 1000 com `.range()`, filtro `etapa_desde < limite`, erros lançados.
  - `src/app/(app)/negocios/page.tsx`: tarefas e notas por `.in("negocio_id", lote)` em lotes de 200, paginadas; parados e previsões com `registrarErro` e valor vazio.
  - Chamadores (`inicio/page.tsx`, `notificacoes.ts`, `painel.ts`) capturam o erro; `forecast-dados.ts` deixa estourar.
  - `src/lib/cartao-negocio.ts`: ano quando difere do atual, "(vencida)" (termo do Forecast), `aberto` em `dadosDoCartao`.
  - `kanban.tsx`: chance recalculada após o arrasto; `ModalComentarioEtapa` aceita `clienteNome` (linha "Cliente → Etapa").
  - Testes: `tests/cartao-negocio.test.ts`, `tests/leads-parados.test.ts` (novo).
- Decisões: lançar erro nas consultas de tarefas/notas do cartão (dado faltando mostraria "sem próximo passo" errado); `diasSemAtividade` zera ao mover.
- Resultados: vitest (cartao-negocio, leads-parados, qualificacao, forecast*, operacao) 112 passaram; typecheck sem erro; eslint sem erro; playwright 46 (4 testes) e 27 passaram.
- Não rodou / não entregue: e2e de arrasto no Kanban (o mouse automatizado não ativou o arrasto; teste removido); linha "Cliente → Etapa" nos caminhos MoverEtapa, lista e ficha (arquivos fora do registro).
- Bloqueio: item 8 precisa de `src/components/janela.tsx` (prop de sobretítulo, para a linha ficar acima do título), `src/components/mover-etapa.tsx`, `src/app/(app)/negocios/lista.tsx`, `src/app/(app)/negocios/[id]/cabecalho.tsx` e `aba-visao.tsx`.
- Próximo passo: Nora decide a transferência desses arquivos; depois passar `clienteNome` pelos componentes e conferir no e2e 46.
