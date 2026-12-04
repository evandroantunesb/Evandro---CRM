# Checkpoint de integração — perfil do lead, PR 1 (Nora)

1. Objetivo: PR 1 do plano `docs/superpowers/plans/2026-12-04-perfil-lead-mercado.md` (Tasks 1–4): migration `20270102100000_perfil_lead_mercado.sql`, critérios de qualificação, perfil de 4 perguntas (M2), bloco "O lead" (M1), painel de repasse com as 4 perguntas. Responsáveis: Jay (Tasks 1, 2 e correções finais), Kevin (Tasks 3, 4 e ajuste do teste de gravação).
2. Branch `feat/perfil-lead-mercado`, base `origin/main` e8448eb; commit pai deste checkpoint: 2ed6499.
3. Concluído: Tasks 1–4, cada uma com revisão; revisão da branch inteira e rodada única de correções aprovadas. Pendente: aplicar a migration em produção (Evandro) e o merge; PRs 2 e 3 do plano.
4. Decisões: conta recebida só com usuário logado (captura não gasta o "uma vez"); resposta marcada em carvão (desenho); limites de texto 200/2000; envio para vendas some em negócio fechado; guarda contra gatilho desligado antes do preenchimento.
5. Testes: lint 0 erros; typecheck ok; build ok; e2e 25-ficha 9/9; suítes do perfil, qualificação e handoff ok. Suíte completa local: falhas por statement timeout em 4–5 arquivos que falham igual na `main` (banco local grande) — CI é a referência.
6. Próximo passo: CI da PR; Evandro aplica a migration (`banco-producao.yml`, conferir e aplicar) e decide o merge; seguir para a PR 2 (Task 5).
7. Estado: pronto para integração (rascunho).
