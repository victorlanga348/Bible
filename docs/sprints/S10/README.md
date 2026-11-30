# S10 — Integração da aplicação

Correções solicitadas2026-11-30: os11achados da [auditoria de skills](AGY_SKILLS_AUDIT_REPORT.md) foram corrigidos e repetidos no Chrome, incluindo contraste, controlos móveis, foco, idioma, abas, formulário e contexto após recusa. [Plano](AGY_SKILLS_REMEDIATION_PLAN.md) e [provas/gates atuais](AGY_SKILLS_REMEDIATION_REPORT.md). S10-T005 permanece IN_PROGRESS para os gates globais; integração Git não equivale a encerramento do projeto. A auditoria original conserva a matriz44skills e o diagnóstico anterior.

Correção adicional2026-11-30: **S10-T005 IN_PROGRESS**, [recuperação do fornecedor e testes ampliados](PROVIDER_RECOVERY_TEST_REPORT.md). Prazo de espera seguro/sem retry e classificação503vs429 implementados; GEN1:1/JUD/revisãoJUD/NUMcompleto/pergunta36:13 reais PASS/custo0. Regressão/cobertura global e repetição dos timeouts documentadas; mutação dirigida não substitui gates globais/CI pendentes. Fontes e versões antigas preservadas.

Retoma de aceitação2026-11-30: **S10-T005 IN_PROGRESS**, [testes reais no navegador](BROWSER_ACCEPTANCE_REPORT.md). Dois defeitos de UI corrigidos com TDD; três percursos de IA recusados429, cobertura/mutação e encerramento continuam pendentes. Estados anteriores abaixo são históricos.

Integração autorizada2026-11-30: commits/merge/push normal para main, sem fecho técnico presumido. [Inventário e testes de encerramento](BRANCH_INTEGRATION_REPORT.md); gates pendentes preservados.

Prioridade vigente2026-11-28: **S10-T011 IN_PROGRESS**, [perguntas ao assistente de estudo](T011_STUDY_QUESTIONS_SPEC.md). Campo visível e resposta bíblica para passagens/livros completos, API privada e fornecedor exclusivamente gratuito. Pergunta real verificada, cache de sessão para conservar o painel entre layouts; [provas e pendências](T011_TEST_REPORT.md). T010 fica READY com mutação própria pendente. O utilizador cancelou a investigação de outras páginas como prioridade; Codex sozinho, sem agy. Os estados abaixo são históricos.

Pedido posterior2026-11-28: **S10-T010 IN_PROGRESS**, [autoria documentada dos66livros](T010_AUTHORSHIP_SPEC.md), para corrigir «Quem escreveu?» em estudos novos e já guardados. Catálogo local com fontes/classificação, sem nova inferência para corrigir a leitura antiga e sem reescrever o JSONB histórico. Codex trabalha sozinho; agy interrompida por ordem do utilizador. [Provas atuais](T010_TEST_REPORT.md). T009 fica READY com a mutação própria pendente; os estados seguintes são históricos.

Prioridade explícita2026-11-28: **S10-T009 IN_PROGRESS**, [estudo estruturado de livro inteiro](T009_BOOK_STUDY_SPEC.md). «Todos os capítulos» passa a gerar a partir do livro integral, com seis respostas, plano completo, citações capítulo:versículo e persistência/versionamento. [Provas e gates](T009_TEST_REPORT.md). T007/T008 ficam preservadas para retoma, sem as concluir neste incremento; os parágrafos seguintes são históricos.

Pedido2026-11-26: **S10-T008 IN_PROGRESS**, estudo bíblico pelas seis perguntas fornecidas pelo utilizador. Codex altera produção; agy escreve/executa testes. [Contrato e plano](T008_STUDY_SPEC.md), [evidências e pendências](T008_TEST_REPORT.md). T007 fica preparada para retoma dos seus gates, com implementação e alterações preexistentes preservadas. As métricas históricas não aprovam este incremento.

Incremento solicitado2026-11-24: **S10-T007 IN_PROGRESS**, cadastro/entrada com conta própria e remoção do token manual da interface. [Contrato/plano](T007_ACCOUNT_SPEC.md), [validação](T007_TEST_REPORT.md). O fecho T006 abaixo permanece histórico; não comprova os gates deste incremento.

Estado: DONE 2026-11-06; sete gates aplicáveis e auditoria documental PASS. S10-T006 corrigiu e validou a integração: [plano](T006_REVIEW_PLAN.md), [evidências atuais](T006_TEST_REPORT.md) e [ações específicas do utilizador](../../operations/USER_ACTIONS.md). Branch `feat/biblia-integracao`, criada a partir de frontend5210a54; frontend/backend/main preservadas. [Tarefas](TASKS.md), [contrato de integração](SPEC.md), [critérios](ACCEPTANCE_CRITERIA.md), [testes históricos](TEST_REPORT.md), [revisão](REVIEW.md).

CI42268953701/d3e4438 PASS:351testes, cobertura99,89%/95,66%, mutação global86,02247191011236%, zeroNoCoverage/RuntimeError e inventário35fontes auditado. Arranque completo **`npm.cmd run dev` na raiz**, API/PG/browser/IA local confirmados com limites explícitos. T001–T005 permanecem históricos; T006 é a validação atual. Login pessoal Google continua adiado. Sem contratação paga ou deploy público.
