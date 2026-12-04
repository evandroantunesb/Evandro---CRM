# Perfil do lead em 4 perguntas e temperatura visível — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** trocar o perfil do lead de 12 campos por 4 perguntas de um toque, mostrar o lead no topo da ficha e deixar a temperatura explicável, no Kanban, na ficha e no Forecast.

**Architecture:** três PRs em sequência. A PR 1 traz a única migration (coluna nova, gatilhos de pontos, função que avalia cada regra de temperatura) e o perfil novo. As PRs 2 e 3 são só de app e leem o que a PR 1 criou. A regra de temperatura continua morando no banco: uma função nova devolve cada regra ligada com "atendida sim/não" e `temperatura_negocios` passa a escolher a primeira atendida a partir dela (uma fonte só).

**Tech Stack:** Next.js 16 (App Router, server actions), React 19, TypeScript, Tailwind 4, Supabase (Postgres, RLS, triggers), Zod 4, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-04-perfil-lead-mercado-design.md` (prévia aprovada no canvas https://claude.ai/artifact/R1NGAwvcDFu1cv4tRoYZve, quadros M1 a M4).

## Global Constraints

- Português em interface, nomes, commits e PR.
- Trabalhar num clone em disco local (`C:\dev\…`), nunca em `R:\`; `AGENTS.md` alterado pelo `next dev` não entra em commit.
- Migration nova, nunca editar migration antiga; prefixo `20270102100000` (a última é `20270101100000`; confira as PRs abertas antes).
- Nunca inserir à mão em `eventos` ou `point_ledger`, nem em teste: os eventos nascem dos gatilhos. Sem reprocessar o passado.
- `database.types.ts` só por `pnpm db:types`.
- Toda função nova em `public`: `security definer`, `set search_path = ''`, `revoke all … from public, anon, service_role` e `grant execute … to authenticated` só se o app chamar.
- PR com migration abre como rascunho com o aviso "NÃO MESCLAR antes de aplicar a migration" (o preview usa o banco de produção). Merge só com autorização do Evandro para aquela PR.
- Valores de `qualif_forma_pagamento`: `'a_vista','financiamento','cartao','nao_sabe'`. Rótulos: "À vista", "Financiamento", "Cartão", "Não sabe".
- Rótulos curtos do prazo: "Já", "Até 30 dias", "1 a 3 meses", "3 a 6 meses", "Só pesquisando" (valores de hoje: `imediatamente`, `ate_30_dias`, `1_3_meses`, `3_6_meses`, `somente_pesquisando`).
- Quem decide: "Ele mesmo" (`true`) e "Com outra pessoa" (`false`, abre "Quem mais decide?").
- Orçamento de outra empresa: "Sim" e "Não".
- Formulário salva ao tocar ou ao sair do campo, sem botão Salvar. Tocar de novo na resposta marcada grava `null`.
- Identidade visual sem mudança: dourado para quente, cinza para frio, sem vermelho; mobile primeiro; reutilizar `src/components/ui.tsx`.
- Acessibilidade: respostas são `button` com `aria-pressed` dentro de `fieldset`/`legend`; o quadro da temperatura prende o foco e devolve ao selo.
- Limite da pergunta ao avançar de etapa: chance da etapa de destino ≥ 40.

## Review Focus

1. **Salvar uma resposta não pode apagar as outras colunas.** O `atualizarQualificacao` de hoje grava os 12 campos de uma vez; o perfil novo tem 4. Se o novo caminho mandar o formulário inteiro, tipo de cliente e distribuidora (que alimentam calculadora, contrato e procuração) viram `null`. Teste na Task 2: salvar o prazo mantém `qualif_tipo_cliente` e `qualif_distribuidora`.
2. **Pontos duplicados ou retroativos.** Um negócio que já tem `deal.qualified` ou `deal.energy_bill_received` não pode ganhar outro: nem por editar a conta de novo, nem por anexar a segunda fatura, nem por voltar o prazo a vazio e responder de novo. Testes na Task 1.
3. **Negócio ganho, perdido ou arquivado.** O perfil e o resumo ficam só para leitura. O banco já recusa escrita em negócio arquivado, mas a tela não pode oferecer o toque. Teste na Task 2 (ação recusa) e checagem na Task 4.
4. **O que o SDR já escreveu em "Objetivo principal" não some.** Com texto, aparece "Anotado antes: …"; sem texto, nada. Teste na Task 3.
5. **Pergunta ao avançar de etapa no momento errado.** Não pode abrir ao mover para trás, para etapa de ganho ou perda, para etapa sem chance ou com chance abaixo de 40, nem quando as duas respostas já existem. Testes na Task 10.

---

## PR 1 — banco, critérios e perfil (`feat/perfil-lead-mercado`, rascunho)

### Task 1: Migration (coluna, gatilhos de pontos, regras de temperatura por negócio)

**Files:**
- Create: `supabase/migrations/20270102100000_perfil_lead_mercado.sql`
- Regenerate: `src/lib/supabase/database.types.ts` (`pnpm db:types`)
- Create: `tests/perfil-lead-mercado-db.test.ts`
- Modify: `tests/gamificacao-conquistas-marco.test.ts` (onde ele provoca `deal.qualified` ou `deal.energy_bill_received` pelos campos antigos)
- Modify: `docs/regras-negocio.md` (critérios dos dois gatilhos)
- Modify: textos que descrevem os gatilhos em `src/lib/gamificacao.ts` (procure `energy_bill_received` e `qualified`)

**Interfaces:**
- Produces:
  - coluna `negocios.qualif_forma_pagamento text null`, com check nos 4 valores.
  - `public.regras_temperatura_negocios(p_negocio_ids uuid[]) returns table (negocio_id uuid, regra_id uuid, ordem int, temperatura text, sinal text, parametros jsonb, atendida boolean, dias int)`: uma linha por regra **ligada** da empresa do negócio, para negócios abertos, não arquivados e com `pode_ver_negocio`. `dias` vem preenchido para `sem_atividade`, `proposta_emitida` e `tarefa_atrasada` mesmo quando a regra não é atendida.
  - `public.temperatura_negocios(uuid[])`: mesma assinatura e mesmo retorno de hoje, reescrita sobre a função acima.

- [ ] **Step 1: Escrever os testes do banco (falham)**

  `tests/perfil-lead-mercado-db.test.ts`, no padrão de `tests/temperatura-negocio-db.test.ts` (empresa própria, `servico` para preparar e `usuario.cliente` para agir; contato **com** telefone). Os eventos são lidos com `servico.from("eventos").select().eq("entidade_id", negocio).eq("tipo", …)`. Casos:
  - `qualificado: gera uma vez com telefone + prazo + decisor`: o vendedor grava o prazo `ate_30_dias` e depois `qualif_e_decisor = true`, então 1 evento `deal.qualified`. Trocar o prazo de novo continua 1.
  - `qualificado: não gera sem telefone`: contato sem telefone, prazo e decisor respondidos, então 0.
  - `qualificado: não gera só com prazo` e `não gera só com decisor`: 0.
  - `qualificado: objetivo não conta mais`: `qualif_objetivo` preenchido e `qualif_e_decisor = true`, sem prazo, então 0.
  - `conta recebida pelo valor`: `valor_conta_energia` de `null` para `480`, então 1 evento `deal.energy_bill_received`. Para `500`, continua 1.
  - `conta recebida ao criar com valor`: insert já com `valor_conta_energia = 300`, então 1.
  - `conta recebida pela fatura anexada`: insert em `anexos` com `categoria = 'fatura_gerador'` (pelo cliente do vendedor, como a tela faz), então 1. Uma segunda fatura continua 1. Valor depois da fatura continua 1.
  - `conta recebida: outro tipo de anexo não conta`: `categoria` diferente de `fatura_gerador`, então 0.
  - `possui conta não gera mais`: `qualif_possui_conta_energia` para `true`, então 0.
  - `forma de pagamento: check`: `'boleto'` é recusado; os 4 valores passam.
  - `forma de pagamento: RLS`: o usuário de outra empresa não altera `qualif_forma_pagamento` do negócio (0 linhas afetadas, valor igual). O preenchimento a partir de `qualif_busca_financiamento` é provado no Step 4, porque a migration já foi aplicada antes dos testes.
  - `regra vai financiar`: regra `busca_financiamento` ligada como quente (ordem 1). Com `qualif_forma_pagamento = 'financiamento'`, `temperatura_negocios` retorna quente com sinal `busca_financiamento`. Com `'a_vista'`, retorna morno. `qualif_busca_financiamento = true` sozinho retorna morno.
  - `regras por negócio`: `regras_temperatura_negocios` retorna uma linha por regra ligada, `atendida` coerente com os campos, e `dias` de `sem_atividade` preenchido mesmo sem atender. Regra desligada não aparece. Usuário de outra empresa recebe 0 linhas.
  - `temperatura igual à de antes`: os casos que já existem em `tests/temperatura-negocio-db.test.ts` continuam passando sem mudança (é a prova de que a reescrita não mudou o resultado).

- [ ] **Step 2: Rodar e ver falhar**

  Run: `pnpm test tests/perfil-lead-mercado-db.test.ts`
  Expected: FAIL (coluna e função inexistentes).

- [ ] **Step 3: Escrever a migration**

  Antes, leia a skill `supabase-postgres-best-practices`. Conteúdo, nesta ordem:
  1. `alter table public.negocios add column qualif_forma_pagamento text null`, com check nos 4 valores. Depois, `update … set qualif_forma_pagamento = 'financiamento' where qualif_busca_financiamento and qualif_forma_pagamento is null`. Confira se esse update dispara `registrar_negocio()` e se cria eventos: não pode criar. A condição de qualificado só olha prazo e decisor, que não mudam, mas comprove.
  2. `create or replace function public.registrar_negocio()`: copie **inteira** a última definição (`20261002160000_gamificacao_deal_won_beneficiario.sql`) e troque só os dois blocos:
     - **Conta recebida.** No ramo de INSERT, quando `coalesce(new.valor_conta_energia, 0) > 0`. No ramo de UPDATE, quando `coalesce(new.valor_conta_energia, 0) > 0 and coalesce(old.valor_conta_energia, 0) <= 0`. Nos dois, só se ainda não existe evento desse tipo para o negócio. Mesmo insert de hoje: ator, entidade e payload `{}`. A condição por `qualif_possui_conta_energia` sai.
     - **Qualificado.** Gatilho: `new.qualif_prazo_instalacao is distinct from old.qualif_prazo_instalacao or new.qualif_e_decisor is distinct from old.qualif_e_decisor`. Critério: telefone do contato não vazio, `new.qualif_prazo_instalacao is not null` e `new.qualif_e_decisor is not null`. Mantém `profile_at_event` e o "uma vez por negócio".
  3. `create or replace function public.registrar_anexo()`: copie a última definição (`20261029230000_tarefas_setor_anexos.sql`) e acrescente, no INSERT com `new.categoria = 'fatura_gerador' and new.negocio_id is not null`, o mesmo insert de `deal.energy_bill_received`. A empresa vem do negócio, o ator é `new.enviado_por` e vale a mesma checagem de "uma vez". Confira que essa função já é `security definer`; se não for, o insert em `eventos` falha por RLS, e você precisa me avisar antes de mudar o tipo da função.
  4. `regras_temperatura_negocios`: as mesmas laterais `s` (contrato, dias sem atividade, dias desde a proposta, dias da tarefa atrasada) e a mesma tabela de `case` de hoje, agora no `select` como `atendida` (com `coalesce(…, false)`) em vez de no `where`. A única mudança de regra: `busca_financiamento` passa a ler `n.qualif_forma_pagamento = 'financiamento'`.
  5. `temperatura_negocios`: com a mesma assinatura, pega a primeira regra com `atendida` por `ordem` de `regras_temperatura_negocios`. Sem nenhuma, `morno` com sinal e dias nulos. `dias` só para o sinal escolhido, como hoje. Para cada negócio aberto pedido, uma linha, mesmo sem regra ligada.
  6. Permissões das duas funções como hoje: `revoke` de public, anon e service_role, e `grant execute` a authenticated.

- [ ] **Step 4: Aplicar localmente, gerar os tipos e provar o preenchimento**

  Nunca `pnpm db:reset` (regra do `.claude/AURORA.md`): o banco local tem dados. A sessão principal já guardou uma cópia dele. Aplique só a migration nova com `pnpm exec supabase migration up` e rode `pnpm db:types`.
  Depois, no banco local (via `psql` com o `DB_URL` de `pnpm exec supabase status -o env`), crie um negócio com `qualif_busca_financiamento = true`, rode o `update` de preenchimento da migration e confira `qualif_forma_pagamento = 'financiamento'` e nenhum evento novo para o negócio. Expected: 1 linha preenchida, 0 eventos.

- [ ] **Step 5: Rodar os testes do banco**

  Run: `pnpm test tests/perfil-lead-mercado-db.test.ts tests/temperatura-negocio-db.test.ts tests/gamificacao-conquistas-marco.test.ts`
  Expected: PASS. Ajuste o `gamificacao-conquistas-marco` para provocar os eventos pelos campos novos: prazo + decisor, e valor da conta.

- [ ] **Step 6: Atualizar `docs/regras-negocio.md` e os textos de `src/lib/gamificacao.ts`**

  Descreva os dois gatilhos com os critérios da spec ("Decisões do Evandro") e a data 04/12/2026, e diga que eventos anteriores não mudam.

- [ ] **Step 7: Commit**

  `feat(banco): forma de pagamento, gatilhos de conta e qualificação e regras de temperatura por negócio`

### Task 2: Critérios de qualificação e ação que salva uma resposta

**Files:**
- Modify: `src/lib/qualificacao.ts`
- Modify: `src/lib/tipos.ts` (perto de `PRAZOS_INSTALACAO_QUALIF`, linha ~325)
- Modify: `src/lib/acoes/negocios.ts` (`atualizarQualificacao` ~246, `enviarParaVendas` ~291)
- Test: `tests/qualificacao.test.ts` (crie se não existir; inclui os testes de `esquemaRespostaPerfil`) e o caso novo em `tests/perfil-lead-mercado-db.test.ts`

**Interfaces:**
- Consumes: coluna `qualif_forma_pagamento` (Task 1).
- Produces:
  - `calcularStatusQualificacao(telefoneValido: boolean, prazo: string | null, eDecisor: boolean | null): StatusQualificacao` (mesmo tipo de retorno; critérios `[telefoneValido, prazo !== null, eDecisor !== null]`).
  - `FORMAS_PAGAMENTO_QUALIF` (lista `{ valor, rotulo }` no mesmo formato de `PRAZOS_INSTALACAO_QUALIF`), `type FormaPagamento`, e `ROTULO_CURTO_PRAZO_INSTALACAO: Record<PrazoInstalacao, string>` com os rótulos curtos.
  - Em `src/lib/qualificacao.ts` (arquivo puro; `src/lib/acoes/negocios.ts` é `"use server"` e só pode exportar funções assíncronas): `type CampoPerfil = "qualif_prazo_instalacao" | "qualif_e_decisor" | "qualif_participantes_decisao" | "qualif_forma_pagamento" | "qualif_orcamento_outra_empresa" | "qualif_observacoes"`.
  - `esquemaRespostaPerfil`, também em `src/lib/qualificacao.ts`: Zod, união discriminada por `campo`, com o valor aceito por campo (enum ou `null`; booleano ou `null`; texto aparado de até 500 caracteres, vazio vira `null`).
  - `salvarRespostaPerfil(negocioId: string, campo: CampoPerfil, valor: string | boolean | null): Promise<ResultadoAcao>`: grava **só** a coluna `campo`, recusa negócio que não está `aberto` com "Negócio fechado: o perfil fica só para leitura." e faz `revalidatePath` da ficha.

- [ ] **Step 1: Testes que falham**
  - `calcularStatusQualificacao`: os 3 critérios dão Qualificado; prazo sem decisor dá Parcialmente; nada respondido dá Não qualificado; objetivo preenchido não conta.
  - `esquemaRespostaPerfil`: aceita `{campo:"qualif_forma_pagamento", valor:"cartao"}` e `valor:null`; recusa `"boleto"`; recusa campo fora da lista (`qualif_tipo_cliente`); `qualif_observacoes` com `"  "` vira `null`.
  - Em `tests/perfil-lead-mercado-db.test.ts`, com o cliente do vendedor, `salvar prazo mantém tipo de cliente e distribuidora`. Prepare o negócio com `qualif_tipo_cliente` e `qualif_distribuidora` preenchidos e faça o update do jeito que a ação faz (só a coluna). Os dois continuam iguais.

- [ ] **Step 2: Rodar e ver falhar**

  `pnpm test tests/qualificacao.test.ts tests/perfil-lead-mercado-db.test.ts`

- [ ] **Step 3: Implementar**
  - Siga o padrão de autorização de `atualizarQualificacao` (sessão, empresa atual, cliente do usuário; o RLS de `negocios` decide quem escreve).
  - Em `enviarParaVendas`, use os critérios novos (`negocio.qualif_prazo_instalacao` no lugar do objetivo) e acrescente `qualif_forma_pagamento` ao `qualificacao_snapshot`.

- [ ] **Step 4: Rodar os testes**

  Expected: PASS. Rode também os testes que usam `calcularStatusQualificacao` (`grep -rl calcularStatusQualificacao src tests`).

- [ ] **Step 5: Commit**

  `feat(qualificacao): critérios por prazo e decisor e salvar uma resposta por vez`

### Task 3: Perfil do lead (M2)

**Files:**
- Create: `src/components/botoes-resposta.tsx`
- Rewrite: `src/app/(app)/negocios/[id]/qualificacao.tsx` (componente `PerfilLead`)
- Modify: `src/app/(app)/negocios/[id]/aba-visao.tsx` e `dados-ficha.ts` (carregar `qualif_forma_pagamento`; passar a temperatura, o papel do usuário e se ele é o responsável)
- Test: `tests/botoes-resposta.test.tsx` (se o projeto já testa componentes com Testing Library; se não, a lógica de alternar fica numa função pura `alternarResposta<T>(atual: T | null, tocado: T): T | null`, testada em `tests/qualificacao.test.ts`)
- Modify: `e2e/25-ficha-negocio-abas.spec.ts`

**Interfaces:**
- Consumes: `salvarRespostaPerfil`, `CampoPerfil`, `FORMAS_PAGAMENTO_QUALIF`, `ROTULO_CURTO_PRAZO_INSTALACAO`, `calcularStatusQualificacao` (Task 2); `SeloTemperatura`.
- Produces:
  - `BotoesResposta<T extends string | boolean>({ legenda, id, opcoes: { valor: T; rotulo: string }[], valor: T | null, aoMudar: (v: T | null) => void, desabilitado?: boolean })`: `fieldset` + `legend`, botões com `aria-pressed`, altura mínima de 44 px, e tocar no marcado devolve `null`. A Task 10 reusa.
  - Âncoras das perguntas: `id="pergunta-prazo"`, `"pergunta-decisor"`, `"pergunta-pagamento"`, `"pergunta-orcamento"` (a Task 4 aponta para elas).

- [ ] **Step 1: Teste que falha.** `alternarResposta("a","a") === null`, `alternarResposta(null,"a") === "a"` e `alternarResposta("a","b") === "b"`.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar o perfil.** Siga o quadro M2 do canvas (`MercadoPerfil`):
  - No topo, o título "Perfil do lead", o selo da temperatura atual e "N de 4 respondidas · um toque em cada".
  - As 4 perguntas.
  - "Com outra pessoa" mostra o campo "Quem mais decide?" (`qualif_participantes_decisao`), que salva ao sair do campo.
  - "Anotado antes: …" só quando `qualif_objetivo` tem texto, acima de Observações.
  - Observações salva ao sair do campo.
  - Selo de qualificação.
  - Rodapé "Salva ao tocar. As respostas mudam a temperatura na hora."

  Comportamento:
  - Estado otimista por pergunta. Em erro, volta ao valor anterior e mostra a mensagem.
  - O selo de temperatura vem das props, atualizado pelo `revalidatePath`.
  - Negócio não aberto: botões desabilitados e sem campos editáveis.
  - "Enviar para vendas" some quando o usuário é vendedor e é o responsável; continua para SDR, gestor e admin.
  - Mesmo perfil no solar e no eletroposto.
- [ ] **Step 3b: Apagar o caminho antigo.** Procure usos de `atualizarQualificacao` e `esquemaQualificacao` (`grep -rn`). Se só o perfil antigo usava, apague os dois.
- [ ] **Step 4: Rodar os testes e ajustar o e2e da ficha** (troque os seletores dos campos antigos pelos botões; inclua o caso "Anotado antes" se o e2e já prepara negócio com objetivo).
  Run: `pnpm test tests/qualificacao.test.ts` e `pnpm exec playwright test e2e/25-ficha-negocio-abas.spec.ts`
- [ ] **Step 5: Commit** `feat(negocios): perfil do lead em 4 perguntas de um toque`

### Task 4: Bloco "O lead" na ficha (M1)

**Files:**
- Create: `src/app/(app)/negocios/[id]/resumo-lead.tsx`
- Modify: a página da ficha (`src/app/(app)/negocios/[id]/page.tsx`), entre o cabeçalho e as abas
- Modify: `e2e/25-ficha-negocio-abas.spec.ts`

**Interfaces:**
- Consumes: os rótulos da Task 2; as âncoras da Task 3.
- Produces: `ResumoLead({ negocioId, prazo, eDecisor, formaPagamento, orcamentoOutra, somenteLeitura })`.

- [ ] **Step 1: Implementar** como o quadro `MercadoFicha`, em toda ficha (solar e eletroposto) e para todos os papéis que a veem:
  - Título "O LEAD" e "Editar".
  - Grade 2×2 com "Quer instalar", "Quem decide", "Como paga" e "Outro orçamento?".
  - Sem resposta, a caixa tracejada mostra "Responder" e leva ao link da aba onde está o perfil, mais a âncora da pergunta. Use o mesmo esquema de aba por URL que a ficha já usa.
  - `somenteLeitura` (negócio não aberto) tira "Editar" e "Responder" e mostra "Não informado".
- [ ] **Step 2: e2e.** Na ficha de um negócio sem respostas, "Responder" em "Quer instalar" leva ao perfil e foca a pergunta. Depois de responder "Até 30 dias", o bloco mostra "Até 30 dias".
  Run: `pnpm exec playwright test e2e/25-ficha-negocio-abas.spec.ts` (Expected: PASS)
- [ ] **Step 3: Commit** `feat(negocios): resumo do lead no topo da ficha`

### Fechar a PR 1

- [ ] `pnpm lint && pnpm typecheck && pnpm test && pnpm build`, tudo verde.
- [ ] Abrir a ficha no navegador local, no celular (390 px): responder as 4 perguntas, ver o selo mudar, desmarcar uma, ver o bloco "O lead".
- [ ] Push e PR **rascunho** com "NÃO MESCLAR antes de aplicar a migration" no topo. No corpo: o que muda para o SDR (os dois gatilhos), as colunas congeladas e como testar.
- [ ] Parar e avisar o Evandro (aplicação da migration e merge são decisões dele).

---

## PR 2 — temperatura visível (`feat/temperatura-visivel`)

Parte da `main` depois da PR 1 mesclada. Se o Evandro mandar seguir antes, parte da branch da PR 1 e a PR aponta para ela.

### Task 5: Rótulos das regras e o detalhe por negócio

**Files:**
- Modify: `src/lib/temperatura.ts`
- Modify: a tela Configurações › Temperatura, se ela monta o rótulo por conta própria (`grep -rn ROTULO_SINAL_TEMPERATURA src`)
- Test: `tests/temperatura.test.ts` (crie se não existir)

**Interfaces:**
- Produces:
  - `rotuloRegra(sinal: SinalTemperatura, parametros: Json, nomesEtapas: Map<string, string>): string`:
    - "Contrato gerado".
    - "Quer instalar logo e é o decisor" quando `exige_decisor`; senão "Quer instalar logo".
    - "Está na etapa Visita, Proposta".
    - "Etapa de negociação".
    - "Proposta emitida há até 7 dias".
    - "É o decisor".
    - "Vai financiar".
    - "Tem orçamento de outra empresa".
    - "Só pesquisando".
    - "7 dias ou mais sem atividade".
    - "Tarefa atrasada há 3 dias".
  - `ROTULO_SINAL_TEMPERATURA` com os mesmos textos sem número (base de `rotuloRegra` e da tela de configuração).
  - `textoPorque(null, null)` devolve `"Sem sinais ainda"`; os textos com dias continuam como hoje.
  - `type RegraDoNegocio = { regraId: string; sinal: SinalTemperatura; temperatura: "quente" | "frio"; atendida: boolean; rotulo: string; detalhe: string | null }`
  - `detalheRegra(sinal, dias: number | null, negocio: { prazo: string | null; eDecisor: boolean | null; formaPagamento: string | null; orcamentoOutra: boolean | null }): string | null`. Exemplos:
    - prazo: "Prazo: não informado" ou "Prazo: Até 30 dias".
    - decisor: "Quem decide: não informado" ou "Quem decide: Ele mesmo".
    - forma: "Pagamento: Financiamento".
    - sem_atividade: "Última atividade há 2 dias".
    - tarefa_atrasada: "Nenhuma tarefa atrasada" quando `dias` é nulo ou negativo.
    - proposta_emitida: "Proposta emitida há 5 dias" ou "Nenhuma proposta emitida".
    - demais sinais: `null`.
  - `carregarRegrasDoNegocio(supabase, negocioId, negocio, nomesEtapas): Promise<RegraDoNegocio[]>`: chama `regras_temperatura_negocios`, ordena por `ordem` e devolve `[]` se a consulta falhar (não derruba a ficha).

- [ ] **Step 1: Testes que falham** com cada exemplo acima (texto exato) e `textoPorque(null, null) === "Sem sinais ainda"`.
- [ ] **Step 2: Rodar e ver falhar.** `pnpm test tests/temperatura.test.ts`
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Rodar e ver passar**, mais `grep -rn "Nenhuma regra se aplica" src e2e tests` vazio.
- [ ] **Step 5: Commit** `feat(temperatura): rótulos simples e detalhe de cada regra no negócio`

### Task 6: Selo tocável com o quadro da temperatura e chance no selo da etapa

**Files:**
- Create: `src/components/quadro-temperatura.tsx`
- Modify: `src/components/selo-temperatura.tsx` (variante botão), `src/app/(app)/negocios/[id]/cabecalho.tsx`, `dados-ficha.ts`
- Modify: `src/components/janela.tsx` só se ele não oferecer "abre de baixo no celular" e "fecha ao tocar fora e com Esc". Nesse caso, acrescente uma prop opcional sem mudar o comportamento de quem já usa (o `ModalComentarioEtapa` precisa continuar fechando só pelos botões).
- Modify: `e2e/25-ficha-negocio-abas.spec.ts`

**Interfaces:**
- Consumes: `RegraDoNegocio`, `carregarRegrasDoNegocio`, `textoPorque` (Task 5).
- Produces: `QuadroTemperatura({ temperatura: TemperaturaNegocio, regras: RegraDoNegocio[], linkPerfil: string, aoFechar })`.

- [ ] **Step 1: Implementar** como o quadro "Ficha · depois" do canvas:
  - Título com a temperatura e o `porque`.
  - Listas "Esquenta · +10 pontos na chance" e "Esfria · −10 pontos na chance", com atendida (ícone de check) ou não (círculo vazio), rótulo e detalhe.
  - Botão "Responder no perfil do lead".
  - Rodapé "Regras definidas pela empresa em Configurações › Temperatura".
  - Lista vazia: "Nenhuma regra ligada nesta empresa."

  No cabeçalho:
  - O selo de temperatura vira `button` com `aria-haspopup="dialog"`, e o foco volta a ele ao fechar.
  - O selo da etapa mostra "Proposta enviada · 60%" quando a etapa tem chance.
  - No negócio fechado o selo de temperatura não aparece (a função só avalia negócio aberto, como hoje).
- [ ] **Step 2: e2e.** Tocar no selo abre o quadro com "Esquenta"; Esc fecha e o foco volta ao selo.
  Run: `pnpm exec playwright test e2e/25-ficha-negocio-abas.spec.ts` (Expected: PASS)
- [ ] **Step 3: Commit** `feat(negocios): quadro da temperatura ao tocar no selo`

### Task 7: Conta da chance no Forecast

**Files:**
- Modify: `src/lib/forecast.ts`, `src/components/forecast/lista.tsx` (item do celular ~142 e linha do computador)
- Test: `tests/forecast.test.ts`
- Modify: `e2e/27-forecast.spec.ts`

**Interfaces:**
- Produces: `textoChance(chanceBase: number, temperatura: Temperatura | null): string`. Exemplos:
  - `(60,"quente")` dá "60% etapa + 10 quente = 70%".
  - `(60,"frio")` dá "60% etapa − 10 frio = 50%".
  - `(60,"morno")` e `(60,null)` dão "60% da etapa".
  - `(95,"quente")` dá "95% etapa + 10 quente = 100%" (o total usa `chanceAjustada`).

- [ ] **Step 1: Testes que falham** com os 5 exemplos.
- [ ] **Step 2: Rodar e ver falhar.** `pnpm test tests/forecast.test.ts`
- [ ] **Step 3: Implementar** e mostrar no item o selo de temperatura (`SeloTemperatura`, só quente e frio) e `textoChance`.
- [ ] **Step 4: Rodar os testes e ajustar o e2e do Forecast.** `pnpm exec playwright test e2e/27-forecast.spec.ts`
- [ ] **Step 5: Commit** `feat(forecast): mostra como a chance foi calculada`

### Fechar a PR 2

- [ ] `pnpm lint && pnpm typecheck && pnpm test && pnpm build`, tudo verde; abrir ficha e Forecast no navegador local (390 px e desktop).
- [ ] Push, PR pronta (sem migration), parar e avisar o Evandro.

---

## PR 3 — Kanban e pergunta ao avançar (`feat/kanban-proximo-passo`)

### Task 8: Data prevista reaproveitável

**Files:**
- Modify: `src/lib/forecast-dados.ts`
- Test: `tests/forecast-dados.test.ts`, se `carregarForecast` já tiver teste; senão, cobre pela Task 9

**Interfaces:**
- Produces: `carregarPrevisoesFechamento(supabase, empresaId: string, negocios: { id: string; dataInformada: string | null }[]): Promise<Map<string, { data: string; estimada: boolean }>>`. Usa os mesmos `primeirosEnvios`, `ciclo_proposta_ganho_dias` e `dataDeFechamento` de hoje, e `carregarForecast` passa a usá-la (uma regra só para a data).

- [ ] **Step 1:** Extrair a função sem mudar o resultado do Forecast.
- [ ] **Step 2:** Rodar `pnpm test tests/forecast*.test.ts`: PASS, sem mudar asserção.
- [ ] **Step 3: Commit** `refactor(forecast): data prevista reaproveitável`

### Task 9: Cartão do Kanban (M4)

**Files:**
- Create: `src/lib/cartao-negocio.ts`
- Modify: `src/app/(app)/negocios/page.tsx` (montagem dos cartões, ~470–506) e `kanban.tsx` (`Card`, o corpo do cartão, `PrazoOuDesde`)
- Test: `tests/cartao-negocio.test.ts`

**Interfaces:**
- Consumes: `chanceAjustada` (forecast.ts), `carregarPrevisoesFechamento` (Task 8), `carregarLeadsParados` (leads-parados.ts, com o limite padrão da empresa).
- Produces:
  - Campos novos em `Card`:
    - `chance: number | null`: etapa sem chance dá `null`.
    - `previsto: { data: string; estimada: boolean } | null`.
    - `diasSemAtividade: number | null`: só quando o negócio está na lista de parados.
    - `prazoInstalacao: string | null` e `eDecisor: boolean | null`, para a Task 10.
  - `linhaProximoPasso(card: Pick<Card, "tarefaTitulo" | "tarefaVenceEm" | "diasSemAtividade">, agora: Date): { tipo: "tarefa"; texto: string } | { tipo: "parado"; texto: string } | null`. Exemplos:
    - tarefa "Ligar" que vence amanhã às 10h dá "Ligar amanhã, 10h". Use o formato relativo que `PrazoOuDesde` já usa.
    - sem tarefa e `diasSemAtividade = 9` dá "Sem atividade há 9 dias · sem próximo passo".
    - sem tarefa e não parado dá `null`.
  - `textoChancePrevisto(chance, previsto): string | null`. Exemplos:
    - "70% · previsto 20/12".
    - "60% · previsto 10/01 (estimada)".
    - só chance: "70%".
    - só data: "previsto 20/12".
    - nenhum dos dois: `null`.

- [ ] **Step 1: Testes que falham** com os exemplos acima.
- [ ] **Step 2: Rodar e ver falhar.** `pnpm test tests/cartao-negocio.test.ts`
- [ ] **Step 3: Implementar**, como o quadro `MercadoKanban`:
  - Selo só para quente e frio.
  - Linha "chance · previsto".
  - Linha de baixo com o ícone de calendário para a tarefa, e a caixa com o ícone de relógio para o parado.
  - Mantém nome, número, título, valor e responsável.
  - Os filtros "Com tarefa atrasada" e "Sem próxima tarefa" continuam funcionando.
  - Carrega temperatura, previsões e parados em paralelo, só para status aberto, como a temperatura já faz.
- [ ] **Step 4: Rodar** os testes e `pnpm exec playwright test e2e/23-engenharia-kanban.spec.ts` (para garantir que o Kanban da Engenharia, se usar o mesmo `Card`, não quebrou).
- [ ] **Step 5: Commit** `feat(negocios): cartão do Kanban com chance, previsão e próximo passo`

### Task 10: Pergunta ao avançar de etapa (M3)

**Files:**
- Modify: `src/lib/qualificacao.ts`
- Modify: `src/components/comentario-etapa.tsx`, `src/components/mover-etapa.tsx` (`MoverEtapa` e `AvancarEtapa`), `src/app/(app)/negocios/kanban.tsx` (`Coluna` ganha `ordem` e `chance`)
- Modify: a ficha, para passar às duas `etapas` com ordem e chance, mais prazo e decisor
- Test: `tests/qualificacao.test.ts`

**Interfaces:**
- Consumes: `BotoesResposta` (Task 3), `salvarRespostaPerfil` (Task 2), `Card.prazoInstalacao` e `Card.eDecisor` (Task 9).
- Produces:
  - `type PerguntaEtapa = "prazo" | "decisor"`
  - `perguntasAoAvancar(origem: { ordem: number }, destino: { ordem: number; chance: number | null; fechaComo?: "ganho" | "perdido" | null }, negocio: { prazo: string | null; eDecisor: boolean | null }): PerguntaEtapa[]`: devolve `[]` a menos que `destino.ordem > origem.ordem`, `!destino.fechaComo` e `destino.chance !== null && destino.chance >= 40`. Nesse caso, devolve as que faltam, na ordem prazo e decisor.
  - `ModalComentarioEtapa` ganha `perguntas?: PerguntaEtapa[]`.

- [ ] **Step 1: Testes que falham.**

  Não pergunta (`[]`):
  - mover para trás;
  - mesma ordem;
  - destino de ganho;
  - destino de perda;
  - destino com chance `null`;
  - destino com chance 39;
  - destino com chance 40 e as duas respondidas.

  Pergunta:
  - destino com chance 40 e nada respondido: `["prazo","decisor"]`;
  - destino com chance 60, só o decisor respondido: `["prazo"]`.

- [ ] **Step 2: Rodar e ver falhar.** `pnpm test tests/qualificacao.test.ts`
- [ ] **Step 3: Implementar**, como o quadro `MercadoEtapa`.

  Com `perguntas` não vazio, o modal mostra no topo "Duas perguntas antes de <etapa>" (ou "Uma pergunta…"), a linha "Elas ajudam a preparar a visita e a prever o fechamento." e só as perguntas que faltam, em `BotoesResposta`. O comentário obrigatório e o motivo de perda continuam como hoje (decisão de quem constrói: o comentário já é regra do CRM e não sai).

  Botões:
  - **"Salvar e mover"**: grava as respostas marcadas com `salvarRespostaPerfil` e depois chama `moverEtapa`.
  - **"Agora não, só mover"**: chama só o `moverEtapa`.
  - **"Cancelar"**: fica como hoje.

  Os dois primeiros exigem o comentário. Sem `perguntas`, o modal fica igual ao de hoje. Se a gravação de uma resposta falhar, o modal não move e mostra o erro. O banco continua conferindo os campos obrigatórios da etapa depois.
- [ ] **Step 4: Rodar os testes** e conferir no navegador local o arrasto no Kanban e o "Avançar" na ficha (para frente com chance ≥ 40 pergunta; para trás não pergunta).
- [ ] **Step 5: Commit** `feat(negocios): pergunta prazo e decisor ao avançar de etapa`

### Fechar a PR 3

- [ ] `pnpm lint && pnpm typecheck && pnpm test && pnpm build`, tudo verde; Kanban e ficha no navegador local (390 px e desktop).
- [ ] Atualizar `docs/PROJECT_STATUS.md` (Ponto de retomada) com as 3 PRs.
- [ ] Push, PR pronta, parar e avisar o Evandro.
