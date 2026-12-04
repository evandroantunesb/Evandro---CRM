# Perfil do lead em 4 perguntas e temperatura visível — desenho

Data: 04/12/2026. Prévia aprovada pelo Evandro no canvas https://claude.ai/artifact/R1NGAwvcDFu1cv4tRoYZve (linha "Com o padrão do mercado", quadros M1 a M4; da linha de cima valem o quadro da temperatura aberto e o item do Forecast).

## Por que

Avaliação das telas em 04/12/2026 (app local, celular, papel vendedor):

- A temperatura (quente, morno, frio) é calculada por regras, mas o vendedor não sabe que pode influenciar, nem onde, nem por que a chance dele no Forecast é aquela. O selo da ficha não é clicável e diz "Nenhuma regra se aplica".
- O "Perfil do lead" tem 12 campos (quase duas telas de celular), misturando o que mexe na temperatura com o resto, e repete campos que a ficha já mostra em Conta e sistema.
- Num funil de teste, os 18 negócios abertos estavam todos mornos: o perfil não é preenchido.

Pesquisa de mercado (Pipedrive, HubSpot, RD Station CRM, Agendor, CRMs de solar): poucas perguntas, feitas na etapa certa, chance vinda da etapa e temperatura simples. O atrito de digitação é o principal motivo de o vendedor não preencher.

## Objetivos

1. O vendedor entende o lead em 2 segundos, no topo da ficha.
2. Responder o perfil custa 4 toques.
3. O vendedor vê o que esquenta ou esfria o negócio e o efeito na chance do Forecast.
4. As perguntas aparecem na hora em que fazem sentido (ao avançar de etapa), sem travar.

## Fora do escopo

- Nota de chance por IA.
- Travar a mudança de etapa por falta de resposta (decisão do Evandro: só pergunta). Os campos obrigatórios por etapa que o admin já configura continuam travando como hoje.
- Mudar a fórmula do Forecast, as regras de temperatura ligadas de fábrica ou quem as configura.
- Apagar colunas: as que saem da tela ficam no banco com o que já foi respondido.
- Novo negócio (`/negocios/novo`): continua como está.

## Abordagens consideradas

1. **Manter os 12 campos e só deixar a temperatura visível** (selo tocável, perguntas marcadas). Menor mudança, mas não resolve o motivo de ninguém preencher.
2. **Padrão do mercado: 4 perguntas de um toque, resumo no topo, pergunta na troca de etapa** — escolhida pelo Evandro em 04/12/2026.
3. **Temperatura manual** (o vendedor marca), como em alguns CRMs. Descartada: sem critério, tende a "tudo quente" e estraga o Forecast.

## Decisões do Evandro (04/12/2026)

- Seguir o padrão do mercado (quadros M1 a M4).
- **Gatilhos de pontos do SDR mudam, só daqui para frente** (eventos já gravados não mudam, regra de causalidade):
  - `deal.energy_bill_received` (conta recebida): quando o valor da conta de energia do negócio passa a ser maior que zero, ou quando uma fatura é anexada ao negócio (`anexos.categoria = 'fatura_gerador'`). Continua uma vez por negócio.
  - `deal.qualified` (lead qualificado): telefone do contato + "Quando quer instalar?" respondida + "Quem decide?" respondida. Continua uma vez por negócio. O selo "Qualificado" e o "Enviar para vendas" passam a usar os mesmos três critérios.
- "Imóvel próprio?" sai do perfil.
- O quadro da troca de etapa (M3) só pergunta, com "Agora não, só mover".
- SDR, vendedor, gestor e admin usam o mesmo perfil de 4 perguntas.

## As 4 perguntas

| Pergunta | Respostas (botões) | Onde grava |
| --- | --- | --- |
| Quando quer instalar? | Já · Até 30 dias · 1 a 3 meses · 3 a 6 meses · Só pesquisando | `qualif_prazo_instalacao` (valores de hoje, rótulos mais curtos) |
| Quem decide? | Ele mesmo · Com outra pessoa (abre "Quem mais decide?", texto curto) | `qualif_e_decisor` (true/false) e `qualif_participantes_decisao` |
| Como pretende pagar? | À vista · Financiamento · Cartão · Não sabe | coluna nova `qualif_forma_pagamento` |
| Tem orçamento de outra empresa? | Sim · Não | `qualif_orcamento_outra_empresa` |

Mais um campo de texto, **Observações** (`qualif_observacoes`). Tocar de novo na resposta marcada a desmarca (volta a "não informado"). Salva ao tocar (padrão do CRM desde 01/12/2026).

Saem da tela do perfil, sem perder dado:
- "Tipo de cliente" e "Distribuidora": são os mesmos campos da calculadora, do contrato e da procuração e continuam editáveis em Conta e sistema.
- "Possui conta de energia?", "Imóvel próprio?", "Existe outro decisor?" e "Busca financiamento?": colunas congeladas.
- "Objetivo principal": coluna congelada; quando tiver texto, aparece só para leitura acima de Observações ("Anotado antes: …"), para não sumir o que o SDR já escreveu. (Decisão de quem constrói.)

Banco: migration nova com `qualif_forma_pagamento text null check in ('a_vista','financiamento','cartao','nao_sabe')`; preenche `'financiamento'` onde `qualif_busca_financiamento = true` e a coluna nova está vazia. A regra de temperatura "Busca financiamento" passa a ler `qualif_forma_pagamento = 'financiamento'` (rótulo "Vai financiar"). RLS e permissões de escrita seguem as de `negocios`.

## Telas

### M1 · Ficha: bloco "O lead"

Logo abaixo do cabeçalho, antes das abas, em toda ficha aberta (solar e eletroposto), para todos os papéis que veem a ficha. Quatro caixas em grade 2×2 com a resposta de cada pergunta; sem resposta, a caixa mostra "Responder" e leva ao perfil (aba Negócio) já na pergunta. "Editar" leva ao perfil. No negócio ganho ou perdido o bloco fica só para leitura.

No cabeçalho: o selo da etapa mostra a chance da etapa ("Proposta enviada · 60%"), quando a etapa tiver chance; o selo da temperatura fica tocável (abaixo).

### Quadro da temperatura (tocar no selo)

Como no quadro "Ficha · depois" do canvas: título com a temperatura atual e uma frase do motivo; duas listas, "Esquenta · +10 pontos na chance" e "Esfria · −10 pontos na chance", com as regras **ligadas na empresa**, cada uma marcada como atendida ou não e com o detalhe ("Prazo: não informado", "Última atividade há 2 dias"); botão "Responder no perfil do lead"; rodapé "Regras definidas pela empresa em Configurações › Temperatura". Abre de baixo no celular e como janela no computador. Fecha com o X, tocando fora ou com Esc.

Rótulos novos das regras (no selo, no quadro e em Configurações › Temperatura): "Contrato gerado", "Quer instalar logo e é o decisor", "Está na etapa …", "Etapa de negociação", "Proposta emitida há até N dias", "É o decisor", "Vai financiar", "Tem orçamento de outra empresa", "Só pesquisando", "N dias ou mais sem atividade", "Tarefa atrasada há N dias". "Nenhuma regra se aplica" vira "Sem sinais ainda".

### M2 · Perfil do lead (aba Negócio)

As 4 perguntas em botões (sem lista suspensa), Observações e, no topo, o selo da temperatura de agora, que muda na hora ao responder. Contador "N de 4 respondidas". O selo de qualificação (Qualificado, Parcialmente, Não qualificado) usa os critérios novos. "Enviar para vendas" continua para o SDR, o gestor e o admin, e some para o vendedor que já é o responsável pelo negócio.

### M3 · Pergunta ao avançar de etapa

Ao mover o negócio para frente (Kanban ou ficha) para uma etapa com chance de 40% ou mais, se "Quando quer instalar?" ou "Quem decide?" estiver sem resposta, abre um quadro com só as que faltam: "Salvar e mover" grava as respostas e move; "Agora não, só mover" só move. Mover para trás, para etapa sem chance ou abaixo de 40%, ganhar e perder não perguntam. Os campos obrigatórios da etapa (configuração do admin) continuam sendo conferidos pelo banco como hoje, depois do quadro. (Limite de 40% e "só as duas perguntas": decisão de quem constrói, para pegar Visita e Proposta.)

### M4 · Cartão do Kanban

- Chance (%) da etapa ajustada pela temperatura e a data prevista ("previsto 20/12", "(estimada)" quando for a do Forecast).
- Selo de temperatura só para quente e frio; morno sem selo.
- Linha de baixo: a próxima tarefa aberta do negócio (menor `vence_em`), por exemplo "Ligar amanhã, 10h". Sem tarefa aberta e com o negócio parado: "Sem atividade há N dias · sem próximo passo". Sem tarefa e não parado: sem linha.
- Mantém o que o cartão já mostra (nome, número, título, valor, responsável).

### Forecast, item da lista

Selo de temperatura no item e a conta da chance: "60% etapa + 10 quente = 70%"; morno mostra "60% da etapa".

## Restrições

- Multiempresa e RLS como hoje; a coluna nova é de `negocios`.
- Gamificação: só os dois gatilhos acima mudam, por migration nova (nunca editar a antiga), sem inserir em `eventos` ou `point_ledger` à mão e sem reprocessar o passado. Atualizar `docs/regras-negocio.md` com os critérios novos.
- PR com migration: abrir como rascunho com o aviso "NÃO MESCLAR antes de aplicar a migration" (o preview usa o banco de produção).
- Mobile primeiro; reutilizar `src/components/ui.tsx`; identidade visual sem mudança (dourado para o quente, cinza para o frio; vermelho fora).
- Acessibilidade: respostas como botões com `aria-pressed`, agrupadas em `fieldset`/`legend`; quadro com foco preso e retorno do foco ao selo.

## Fatias sugeridas (o plano decide)

1. Banco e perfil: migration (coluna, preenchimento, gatilhos, regra "Vai financiar"), critérios de qualificação no app, perfil M2, bloco M1, `docs/regras-negocio.md`.
2. Temperatura visível: selo tocável com o quadro, rótulos novos, Forecast.
3. Kanban M4 e pergunta ao avançar de etapa M3.

## Testes

- Banco: `deal.qualified` com os critérios novos (gera uma vez; não gera sem telefone, prazo ou decisor); `deal.energy_bill_received` pelo valor da conta e pela fatura anexada (uma vez por negócio); preenchimento de `qualif_forma_pagamento`; regra "Vai financiar"; RLS da coluna nova.
- App: `calcularStatusQualificacao` com os critérios novos; texto das regras; conta da chance do Forecast; escolha da próxima tarefa e do alerta do cartão; quando o quadro M3 abre.
- e2e: ajustar os testes da ficha, do perfil e do Forecast que dependem dos campos de hoje.

## Fica com quem constrói

Organização dos componentes, consultas da próxima tarefa por negócio no Kanban, formato exato dos textos auxiliares e o comportamento no computador (mesmo conteúdo, largura maior).
