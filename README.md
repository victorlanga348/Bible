# Bíblia App

Assistente bíblico geral: entra na conta e abre **Assistente** na navegação. Podes perguntar sobre a Bíblia sem abrir um estudo; **Anexar estudo** permite escolher um estudo guardado como contexto opcional. A conversa mantém o rascunho durante esta sessão e permite consultar mensagens anteriores. [Como usar](docs/operations/USER_ACTIONS.md#perguntar-ao-assistente), [contrato](docs/sprints/S10/T012_BIBLICAL_CHAT_SPEC.md) e [página do assistente](docs/sprints/S10/T012_ASSISTANT_PAGE.md). O fornecedor continua exclusivamente gratuito e pode ter limites temporários; não há reenvio automático ou fallback pago.

Assistente2026-11-28: abre o estudo e usa **Assistente IA → Pergunta sobre o estudo → Perguntar ao estudo**. O campo funciona também para livros inteiros, com resposta/citações e o mesmo serviço gratuito, sem regenerar o estudo. Perguntas e rascunho conservam-se na sessão ao mudar de layout. [Contrato](docs/sprints/S10/T011_STUDY_QUESTIONS_SPEC.md), [provas e limites](docs/sprints/S10/T011_TEST_REPORT.md), [guia](docs/operations/USER_ACTIONS.md#perguntar-ao-assistente). Sem agy; outras páginas ficaram fora da prioridade por instrução posterior.

Correção2026-11-28: [autoria documentada dos66livros](docs/sprints/S10/T010_AUTHORSHIP_SPEC.md). «Quem escreveu?» usa um catálogo local com fontes, identificando Moisés como autoria tradicional de Números e distinguindo autoria desconhecida/coletiva. Atualizar a página e reabrir um estudo guardado aplica a informação revista sem nova geração nem alteração do documento histórico. [Validação e limites](docs/sprints/S10/T010_TEST_REPORT.md).

Prioridade2026-11-28: [estudo estruturado de livro inteiro](docs/sprints/S10/T009_BOOK_STUDY_SPEC.md). Em **Estudo Estruturado**, selecionar o livro, **Todos os capítulos** e **Gerar Estudo**. O novo percurso usa todos os capítulos/versículos, apresenta seis respostas, plano de leitura e citações capítulo:versículo; conserva o livro completo no estudo guardado. [Validação e limites](docs/sprints/S10/T009_TEST_REPORT.md). Os incrementos anteriores abaixo mantêm os seus próprios estados.

Em validação2026-11-26: [estudo pelas seis perguntas](docs/sprints/S10/T008_STUDY_SPEC.md), com respostas em português e base bíblica consultável. O candidato local foi reprovado; a [integração externa exclusivamente gratuita](docs/sprints/S10/T008_FREE_PROVIDER_SPEC.md) usa chave privada configurada por `npm.cmd run configure:study`. Estudos anteriores conservam as versões. [Resultados efetivamente comprovados](docs/sprints/S10/T008_TEST_REPORT.md).

Também podes executar **`npm run dev` dentro de `backend`** para iniciar backend e frontend juntos. No PowerShell, usa `npm.cmd run dev` se a política de execução bloquear `npm.ps1`.

Para arrancar a aplicação completa neste PC: executar **`npm.cmd run dev` na raiz deste repositório** e abrir **http://127.0.0.1:5173** quando aparecer `Bíblia App pronta`. API, frontend, verificação da IA e serviços locais existentes são coordenados pelo comando. [Passos e limites](docs/operations/DEV_STARTUP.md); [a tua parte](docs/operations/USER_ACTIONS.md).

Atualização2026-11-06: execução técnica [S10-T006](docs/sprints/S10/T006_REVIEW_PLAN.md) concluída, com agy coordenada pelo Codex. [CI42268953701 PASS](https://github.com/victorlanga348/Bible/actions/runs/42268953701):351testes, cobertura99,89%/95,66%, mutação global86,02247191011236%, zeroNoCoverage/RuntimeError e inventário35fontes auditado. [Tudo o que tens de fazer](docs/operations/USER_ACTIONS.md), [provas e limites](docs/sprints/S10/T006_TEST_REPORT.md). Google pessoal continua adiado; IA mantém perfil extrativo local. Restante histórico abaixo não substitui estes resultados.

Trabalho atual2026-10-30: [S10 — integração da aplicação](docs/sprints/S10/README.md), branch nova `feat/biblia-integracao` criada por pedido do utilizador. Frontend/backend/main preservadas. Leitura pela interface e API real já comprovada; sessão Google integrada, percursos privados e ampliação de IA seguem tarefas próprias. O estado/gates atuais estão em [S10](docs/sprints/S10/TEST_REPORT.md); restante texto guarda a release anterior e não comprova os incrementos novos.

Atualização2026-10-30: [S08-T008 Google Sign-In](docs/sprints/S08/tasks/S08-T008-google-login.md) implementado. CI41078164874/db7f08d:2332testes113suites100tooling/100%linhas97,82%branches/mutação90,64%global89,96%IA/zeroRuntimeError+NoCoverage. Confirmação real com a conta Google adiada pelo utilizador, tarefa BLOCKED nessa integração. [Relatório atual](docs/sprints/S08/GOOGLE_AUTH_TEST_REPORT.md). Release anterior e suas métricas abaixo permanecem históricas.

Backend concluído tecnicamente para uso pessoal local: S00–S08, seis módulos NestJS, cânone bíblico, fontes, estudos privados versionados, IA/RAG local, conversas, referências cruzadas, notas, favoritos e eliminação retomável. [Fecho e limites](docs/sprints/S08/T007_COMPLETION_REPORT.md).

Validação da revisão f71a735: [CI40912125811](https://github.com/victorlanga348/Bible/actions/runs/40912125811), oito jobs SUCCESS;2249testes107suites89tooling,100%linhas97,94%branches; mutação90,96%global89,87%IA, zeroRuntimeError/NoCoverage. Backups dos dois bancos restaurados em ambiente isolado, recursos recuperados por HTTP, índice/vetores e dados anteriores preservados. [Relatório](docs/sprints/S08/TEST_REPORT.md).

Para usar, seguir [instalação, arranque e token](backend/README.md). API em127.0.0.1:3000; Swagger em `/docs/`, contrato em `/openapi.json`. [Inventário](docs/operations/environments.md), [backup/recuperação](docs/operations/runbooks.md), [operação IA](docs/integrations/local-ai.md).

Corpus autêntico Bíblia Livre/porbr2018:66livros1189capítulos31102versículos, atribuição/CC BY4.0 conservadas. IA usa quatro parágrafos de Josefo/Whiston e seleciona no máximo uma frase inglesa; também pode declarar evidência insuficiente. As respostas são atribuídas à fonte, com limitações explícitas. Direitos e avaliação cobrem uso pessoal local; frontend e serviço remoto/público permanecem fora deste ciclo backend. T008 acrescenta login Google em escopo próprio. [Escolhas e trabalho necessário para ampliar a IA](docs/integrations/ai-next-steps.md).

[Documentação](docs/README.md), [sprints](docs/sprints/README.md), [estado breve](docs/megabrain/agent-context/project-state.md), [arquitetura](docs/architecture/README.md), [sete gates](docs/quality/quality-gates.md), [AGENTS](AGENTS.md). Branch de entrega feat/biblia-backend; main preservada.

Integração das branches e testes ainda necessários para encerrar o projeto: [relatório de entrega](docs/sprints/S10/BRANCH_INTEGRATION_REPORT.md).

Aceitação2026-11-30: [testes no navegador, correções e bloqueios do fornecedor gratuito](docs/sprints/S10/BROWSER_ACCEPTANCE_REPORT.md).
