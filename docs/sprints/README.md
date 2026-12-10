# Sprints — Backend Bíblia App

Prioridade2026-12-02: [S10-T013](S10/T013_FRONTEND_REFINEMENT.md) IN_PROGRESS após libertação de memória e retoma autorizada. Revisão agy/correções aplicadas, seletor RED/GREEN e regressão intermédia474PASS; controlos de leitura corrigidos e gates finais em validação. T012 READY preservada. As referências históricas a Codex sem agy abaixo não substituem esta autorização posterior; não declarar versão final antes dos gates.

Seguimento2026-11-30: [S10-T005 recuperação e testes adicionais](S10/PROVIDER_RECOVERY_TEST_REPORT.md), IN_PROGRESS. Limites/espera corrigidos, cinco inferências Chrome gratuitas PASS incluindo NUMcompleto/revisão, regressões/cobertura e mutação dirigida documentadas; gates globais/encerramento permanecem separados.

Retoma2026-11-30: S10-T005 concentra a aceitação no navegador e os gates finais. [Provas, correções e429preservados](S10/BROWSER_ACCEPTANCE_REPORT.md).

Integração autorizada2026-11-30: todas as branches seguem para main, conservando históricos e gates pendentes. [Relatório e testes de encerramento](S10/BRANCH_INTEGRATION_REPORT.md).

Prioridade vigente2026-11-28: [S10-T011](S10/T011_STUDY_QUESTIONS_SPEC.md) IN_PROGRESS, assistente com campo de pergunta e resposta sobre a versão aberta de passagem/livro inteiro. Codex sem agy; investigação de outras páginas cancelada como prioridade. T010 READY, sem fecho dos seus gates. [Provas T011](S10/T011_TEST_REPORT.md). Registos seguintes preservam o histórico.

Prioridade2026-11-28: [S10-T010](S10/T010_AUTHORSHIP_SPEC.md) IN_PROGRESS, autoria documentada nos66livros, com correção imediata da vista dos estudos guardados sem nova inferência. Codex sozinho, sem agy por instrução posterior do utilizador. T009 READY com mutação pendente, sem encerramento presumido. [Provas T010](S10/T010_TEST_REPORT.md).

Atualização2026-11-26: [S10-T008](S10/T008_STUDY_SPEC.md) IN_PROGRESS por pedido de correção do estudo pelas seis perguntas; testes com agy, produção com Codex. T007 READY para retoma dos seus gates, sem fecho presumido. [Provas deste incremento](S10/T008_TEST_REPORT.md).

Atualização2026-11-24: S10 reaberta apenas para [T007](S10/T007_ACCOUNT_SPEC.md), cadastro/entrada por email e remoção de token manual da interface. Estado IN_PROGRESS; [validação própria](S10/T007_TEST_REPORT.md). Os fechos anteriores abaixo são históricos.

Atualização2026-11-06: S10-T006 DONE, sete gates/auditoria documental PASS na `feat/biblia-integracao`. CI42268953701 PASS/gates auditados, arranque completo `npm run dev` na raiz e guia humano verificados; autorização vigente permite encerramento/commit/push normal. [Evidências atuais](S10/T006_TEST_REPORT.md), [ações humanas](../operations/USER_ACTIONS.md). Referências anteriores à branch backend/sem agentes são históricas para esta retoma; agy foi expressamente autorizada e coordenada.

Estado2026-10-29: S00–S07 DONE técnico sob autorização integral; [fecho S07](S07/T007_COMPLETION_REPORT.md), CI40900841329 oito SUCCESS/provas nativas/revisões PASS. S08 DONE técnico/T004–T007 DONE/gates/recuperação/auditoria PASS, uma tarefa por vez/sem agentes. [Retoma breve](../megabrain/agent-context/project-state.md).

| Sprint | Objetivo | Estado | Dependência/aceite |
|---|---|---|---|
| [S00](S00/README.md) | Governança e planeamento | DONE | Consolidação documental aprovada |
| [S01](S01/README.md) | Fundação técnica | DONE | Gates e encerramento aprovados |
| [S02](S02/README.md) | Cânone e integração bíblica | DONE | Inclui T006/T007 retomadas e corpus nativo real |
| [S03](S03/README.md) | Biblioteca de fontes | DONE | Corpus/curadoria/pesquisa/HTTP reais |
| [S04](S04/README.md) | Estudos estruturados privados | DONE | CI40338249693/907testes/gates/revisão |
| [S05](S05/README.md) | IA e RAG | DONE | T004–T007; CI40660972664/1706testes/14casos e revisão semântica PASS |
| [S06](S06/README.md) | Conversas contextuais | DONE | Nove turnos nativos/semântica e sete gates aplicáveis demonstrados |
| [S07](S07/README.md) | Referências cruzadas e workspace | DONE | S06 concluída |
| [S08](S08/README.md) | Hardening e release | BLOCKED | Release anterior DONE; gates automáticos Google PASS; conta pessoal adiada |
| [S09](S09/README.md) | Frontend da Plataforma de Investigação Bíblica | DONE | S08 e autorização formal do frontend |
| [S10](S10/README.md) | Integração da aplicação e validação real | IN_PROGRESS | Integração na main autorizada; T004/T007–T011 com gates finais pendentes |

Cada sprint mantém PLAN, TASKS, ACCEPTANCE_CRITERIA, TEST_REPORT e REVIEW. README da sprint é fonte do estado da sprint; TASKS dos estados das tarefas. Fontes normativas em /docs, ADRs aceites e autorização vigente do AGENTS; histórico não substitui normas/estado atual.

Fluxo: BACKLOG→READY→IN_PROGRESS→REVIEW→DONE; BLOCKED exige causa e prova de desbloqueio. DONE somente com critérios e sete gates aplicáveis demonstrados. PASS/FAIL/BLOCKED/NOT_RUN são resultados de execução, não estados de tarefa. Gate obrigatório pendente impede fecho.

Antes de cada tarefa identificar Sxx-Txxx, consultar apenas docs/MegaBrain pertinentes e fixar contratos/decisões/plano/dependências antes de código. Manter TDD RED→GREEN→REFACTOR e provas reais; testes afetados durante implementação, gates completos nos marcos. Uma tarefa/branch feat/biblia-backend, sem subagentes; main preservada. Autorizações/decisões delegadas não dispensam requisitos, direitos ou qualidade.

Fichas pelo [template](../tasks/template.md); IDs nunca reutilizados, legados em [HISTORY](../roadmap/HISTORY.md). Entradas scope/backlog/acceptance apontam às fontes canónicas. Fecho inclui docs/README/ADRs/MegaBrain/roadmap, revisão e auditoria da pergunta: **Existe alguma alteração no projeto que não esteja refletida em /docs ou no README?** A autorização integral dispensa interromper para repetição de permissão.
