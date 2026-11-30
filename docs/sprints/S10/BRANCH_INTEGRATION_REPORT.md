# Integração de branches e testes de encerramento — 2026-11-30

## Autorização e alcance

O utilizador pediu commits das alterações por tarefa nas respetivas branches, integração de todas na main e indicação dos testes para terminar o projeto. Autoriza commits, merges e push normal nesta entrega; não autoriza force push, apagar branches/stashes, publicação de serviços ou fornecedores pagos. Codex trabalha sozinho, respeitando a instrução de parar o agy de 2026-11-28. A CLI foi apenas localizada e a ajuda consultada; nenhuma delegação executada.

Plano: inspecionar todas as branches/worktrees/remoto; guardar trabalho por assunto; integrar os históricos sem squash/rebase; resolver sobreposições preservando funcionalidades recentes; validar o resultado e publicar branches/main. A alternativa de cherry-pick omitiria a ancestralidade das branches; merge conserva-a. Risco principal: a branch de validação contém versões antigas dos mesmos componentes. Rever conflitos por comportamento e contrato, sem escolher um lado globalmente. Gates pendentes continuam pendentes depois do merge.

## Inventário inicial e commits

| Branch | Estado inicial | Tratamento |
|---|---|---|
| feat/biblia-integracao | cfc8140; alterações T007–T011 e arranque | Commits separados para arranque, regressões de conta e implementação interdependente T008–T011 com testes/specs; documentação operacional própria |
| feat/biblia-integracao-validacao | bf2f8a1; alterações T004 de microbatch/probe | c311f3b guarda ensaio, testes, ADR-0013 e limites; integrar histórico exclusivo |
| feat/biblia-backend | b31d3ce; worktree limpa | Integrar três commits exclusivos de CI/documentação Google, sem novo commit artificial |
| feat/biblia-frontend | 5210a54; já ancestral da integração | Preservar/incluir através da ancestralidade |
| feat/biblia-gemini-integration | 36ef3cb; já ancestral da integração | Preservar/incluir através da ancestralidade |
| docs/s00-t001-governanca-sprints | c3fe4f2; já no histórico remoto principal | Preservar/incluir através da ancestralidade |
| main | 593833e local, d1d25b7 remoto | Atualizar por fast-forward antes dos merges autorizados |

T008–T011 alteram conjuntamente domínio, ports, gerador, API e consumidores. Esses ficheiros partilhados e os testes correspondentes são guardados juntos, identificando todos os IDs, sem inventar versões intermédias independentes. Histórico RED/GREEN mantém-se nos relatórios de cada tarefa; nenhum RED retroativo é alegado. Stashes históricos de outubro e artefactos locais reports/stryker.log são preservados e não entram nos commits. Não aplicar stashes antigos sobre a implementação atual sem revisão própria.

Commits guardados:935c203(arranque),b41f68b(T007),5f01234(T008–T011),852b47f(documentação) na integração; c311f3b(T004) na validação. Merges59548e6(backend) eee72665(validação) preservam os históricos. A revisão executável validada éee72665; atualizações posteriores deste relatório não mudam código.

## Resolução dos merges

Backend: conservar cadastro e documentação atual, incorporando as correções de arquivo privado/CI e os resultados históricos Google. A tarefa Google humana continua adiada, sem nova prova presumida.

Validação: integrar a admissão coverage-v1, importação operacional, testes PG, microbatch/probe e ADR-0013. Guardar o seu relatório em [T004_COVERAGE_TEST_REPORT](T004_COVERAGE_TEST_REPORT.md), distinguindo-o do fecho anterior T004. O estado da tarefa é reaberto para IN_PROGRESS porque as novas avaliações ainda faltam.

No frontend, App/StudyView/ContextPanel/workspace/shell, contratos, hooks e respetivos testes atuais substituem a implementação T003 antiga da branch de validação. Conservar as versões atuais, incluindo cadastro, cancelamento, livro inteiro, autoria, perguntas, diálogo limitado ao viewport e cores acessíveis. Não introduzir em paralelo componentes e suites antigos dependentes de props/fluxos já substituídos; continuam recuperáveis no histórico agora integrado. Aproveitar as diferenças ainda úteis: aria-pressed nas preferências de leitura, TimeoutError como504, associação acessível de erros de Input e testes correspondentes. Cores do Input mantêm os tokens atuais. Registos históricos T003 e erros preservados como histórico; a colisão de ID ERR-0027 entre branches está identificada no índice pelos nomes completos.

Os três workflows existentes passam a executar também em push para main, mantendo gates, escopos e permissões. O frontend verifica também o configurador de estudo da raiz. Nenhuma redução de cobertura/mutação ou troca de dependências.

## Verificações desta operação

Ambiente: Windows/PowerShell, dependências já instaladas; comandos npm/node através de `rtk proxy`. Leituras/edições estruturadas e `git diff --check` nativos por compatibilidade, conforme ERR-0021. Nenhuma dependência instalada nem chamada externa de IA efetuada nesta operação.

- Integração antes dos merges: typecheck/lint/build backend PASS; build frontend PASS; lint frontend exit0, seis avisos existentes. `npm.cmd run test:dev`:10 PASS; `npm.cmd run test:study-setup`:5 PASS.
- Branch de validação: typecheck PASS; `npm.cmd run test -- --selectProjects unit --testPathPatterns=native-runtime`:34 testes/2 suites PASS; `node --test scripts/ai-coverage-tooling.test.cjs`:4 PASS; `npm.cmd run test:architecture`:9 PASS.
- Inspeção dos 119 ficheiros candidatos da integração: zero correspondências nos padrões de credenciais de alta confiança pesquisados. É verificação dirigida, sem alegar ausência universal de segredos. Configurações privadas, corpus operacional e relatórios brutos ficam fora do Git.
- Árvore integrada ee72665: backend typecheck/build/lint PASS,9 checks de arquitetura PASS e104 testes de ferramentas PASS; frontend build PASS, lint exit0/seis avisos existentes e14 testes de ferramentas PASS. YAML dos três workflows válido e trigger main confirmado.
- PostgreSQL de teste inicialmente ECONNREFUSED/BLOCKED. Inspeção confirmou contentor existente biblia-backend-postgres-test-1, rótulos do projeto, loopback55433 e identidade biblia_test. Iniciado somente esse serviço; migrações existentes app10/ai1 aplicadas pelo script protegido `node scripts/migrate-test.cjs`, sem alterar bases de desenvolvimento. Regressão `npm.cmd run test -- --selectProjects unit integration e2e --testPathPatterns="study-reading|book-study|study-authorship|study-question|coverage-admission"`:179 testes/17 suites PASS,63,452s; sem chamada externa de IA.
- Auditoria documental da diferença origin/main→árvore integrada:339 ficheiros Markdown/1636 links locais, zero destinos em falta. Verificação de todas as sete branches locais como ancestrais da árvore integrada PASS. Nenhum .env privado/chave/relatório bruto encontrado entre os caminhos versionados pesquisados.
- Frontend: primeira execução global com cobertura usou o CSS do build anterior ao merge e falhou no estilo de seleção das preferências; tentativa interrompida, exit1, sem relatório/score global aprovável. Não é RED de implementação nem PASS omitindo a falha. Build atualizado gerou CSS novo; `npm.cmd run test -- --pool=threads --maxWorkers=1 src/test/native-styles.spec.tsx`:22/22 PASS,137,78s, incluindo preferências, inputs, contraste, diálogos e layouts com Chrome real. Cobertura global atual continua NOT_RUN final/PENDING; nenhuma percentagem histórica é atribuída a esta árvore.
- Frontend afetado depois dos merges: `npm.cmd run test -- --pool=threads --maxWorkers=1 src/test/ui-primitives.spec.tsx src/test/transport-contracts.spec.ts src/test/password-account.spec.tsx src/test/reader-quality.spec.tsx`:68 testes/4 ficheiros PASS,34,72s. Somam-se à prova visual22/22, sem alegar regressão global completa.
- Cobertura global backend/frontend, mutação atual e novas avaliações de IA NOT_RUN final/PENDING nesta entrega; executar os passos de encerramento abaixo. Os testes não fizeram inferências externas/pagas.
- Publicação Git PASS: `git push --atomic origin main feat/biblia-integracao feat/biblia-integracao-validacao feat/biblia-backend feat/biblia-frontend feat/biblia-gemini-integration docs/s00-t001-governanca-sprints` exit0. `git ls-remote --heads origin` confirmou main/integração em7a31066, validação emc311f3b, backend emb31d3ce, frontend em5210a54, Gemini em36ef3cb e documentação emc3fe4f2. Esta confirmação refere-se à publicação executável/documental anterior a esta nota final; não usa o hash futuro da própria nota. Sem force push, branches apagadas ou stashes aplicados. A main local fica selecionada; seis stashes históricos preservados.
- Limpeza operacional: encerradas as execuções de teste próprias; o contentor de teste iniciado nesta operação foi parado novamente, restaurando o seu estado inicial. Bases/serviços de desenvolvimento, índice e aplicações alheias preservados. CI configurada para main, mas nenhum resultado remoto atual é declarado PASS nesta entrega.

## Testes necessários para encerramento técnico

Executar contra a revisão integrada, com PostgreSQL de teste independente e identidade confirmada antes de qualquer migração/limpeza. Não apontar suites para desenvolvimento. Conservar logs, cobertura, relatório bruto de mutação e revisão de sobreviventes. Scripts reais dos package.json; não reutilizar PASS de fontes alteradas.

1. **Regressão e estática:** na raiz `npm.cmd run test:dev` e `npm.cmd run test:study-setup`; backend `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd run build`, `npm.cmd run test:architecture` e `npm.cmd run test:tooling`; frontend `npm.cmd run build`, `npm.cmd run lint` e `npm.cmd run test:tooling`.
2. **Integração e cobertura:** preparar migrações existentes com backend `npm.cmd run db:migrate:test` e, quando aplicável ao índice separado, `npm.cmd run db:migrate:ai:test`; depois backend `npm.cmd run test:coverage` e frontend `npm.cmd run test:coverage -- --maxWorkers=1`. Exigir linhas>=90%, ramos>=85%, nenhuma suite obrigatória falhada/bloqueada. Backend inclui PostgreSQL/Nest/Supertest e aceitação do corpus dos66livros. Corpus/modelos devem ser os admitidos, sem substituições inventadas.
3. **Mutação atual:** backend `npm.cmd run test:mutation` ou as partições existentes do workflow, com merge e gate IA quando aplicáveis; frontend `npm.cmd run test:mutation:ci`. Exigir score bruto>85%, inventário completo e análise de sobreviventes. Os perfis dirigidos de contas/autoria ajudam no diagnóstico, mas não substituem os gates globais. Não executar suites de mutação concorrentes sobre a mesma base local.
4. **Navegador desktop/mobile:** frontend `npm.cmd run test:e2e`; percursos reais de estudo configurados em `playwright.study.config.ts` são separados e podem consumir a quota gratuita. Confirmar cadastro/login/logout, isolamento entre contas, passagem, livro inteiro curto e longo, seis respostas, autoria/fontes, revisão, perguntas/citações e persistência. Confirmar ainda notas/CAS, favoritos, histórico, fontes, conversas/cancelamento e recuperação após erro. Recarregar/reabrir e alternar layout móvel sem perder o estado previsto; conferir teclado/foco, contraste, scroll e ausência de overflow.
5. **IA e semântica:** rever amostras reais do estudo de passagem/livro e perguntas, incluindo Números36:13 e autoria desconhecida/coletiva. Conferir literalmente citações no texto fornecido, autoria na bibliografia e ausência de afirmações sem suporte; declarar insuficiência quando necessário. Fornecedor gratuito pode devolver quota/indisponibilidade: isso não é PASS e não autoriza fallback pago. Para o ensaio local T004, backend `npm.cmd run test:ai:coverage:probe` é diagnóstico R01; somente `npm.cmd run test:ai:coverage:native` completo R01/E01–E05 e revisão semântica podem aprovar a mudança. Um modelo por vez, sem alterar budgets ou remover casos difíceis.
6. **Operação e documentos:** arranque único `npm.cmd run dev`, HMR e encerramento apenas dos processos próprios; backup/restauro conforme runbooks; identidade dos bancos e migrações; auditoria de links/requisitos/contratos/ADRs/README e relatório dos sete gates. Google pessoal continua adiado por decisão anterior e não é solicitado novamente nesta entrega; se for incluído no aceite final, exige prova humana própria.

T007–T011 e a reabertura T004 não passam a DONE por estarem na main. A revisão final deve distinguir integrações reais, doubles técnicos, replay de UI e avaliações semânticas, com PASS/FAIL/BLOCKED/NOT_RUN por execução. Cobertura dirigida histórica não é cobertura global atual.

Pergunta de auditoria: **Existe alguma alteração no projeto que não esteja refletida em /docs ou no README?** Conferir o inventário acima e os conflitos resolvidos na revisão final; não presumir encerramento por autorização de merge.
