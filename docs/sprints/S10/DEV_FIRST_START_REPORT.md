# S10-T006 — Correção do primeiro arranque, 2026-12-01

Pedido: «sempre que tento iniciar esse app dá um erro [...] por que não pode iniciar no primeiro run dev?». Codex sozinho; sem agy ou outros agentes, conforme instrução vigente. Branch `fix/dev-first-start`, baseada na main limpa `0cc2283`. [Plano e contrato](../../operations/DEV_STARTUP.md#correção-do-primeiro-arranque--2026-12-01--s10-t006).

## Causa comprovada

`npm.cmd run dev` falhou em `ensureAiContainer`. A execução isolada de `docker start biblia-ai-index-development` devolveu `ports are not available` / `forbidden by its access permissions`. Não foi timeout: a chamada diagnosticada falhou em123ms. `netsh interface ipv4 show excludedportrange protocol=tcp` e o equivalente IPv6 incluíam55340–55439; um socket Node devolveu `EACCES` na55436, sem processo a escutar nessa porta. A55433 de testes também está nessa reserva; nenhum serviço de teste foi alterado nesta correção.

Outro defeito confirmado no desenho anterior: depois de compilar/iniciar a API, o launcher arrancava outro compilador em watch e reiniciava a API por eventos individuais no `dist`. A janela502 inicial estava documentada em2026-11-20. A execução antiga desta sessão parou antes dessa etapa; não se atribui a esse segundo defeito a falha Docker observada.

## Alterações

- O guard do índice admite apenas45436 ou55436, com as mesmas restrições de ambiente, loopback, role, banco, schema e query. O launcher exige correspondência exata entre a porta configurada e o binding local do contentor identificado pelas labels.
- Publicação local movida de55436 para45436, comprovadamente livre. Original `942595ef…` preservado e parado como `biblia-ai-index-development-port55436-20261201`; novo `dd482a31…` conserva imagem pinada, ambiente, comando e mount, conferidos por igualdade. Mesmo volume `biblia-ai-index-development-v1`; nenhuma remoção, migração, importação ou reconstrução de índice. Só a porta da URL privada em `backend/.env` mudou; credenciais não impressas nem versionadas.
- **Os dois contentores partilham o mesmo volume: não os iniciar simultaneamente.** O original conserva a configuração anterior; não constitui uma cópia independente dos dados. O launcher só inicia o nome ativo, após as verificações existentes. Esta mudança de publicação foi uma operação controlada desta correção, pela API local Docker, não uma criação automática dentro de `run dev`. [Referência oficial da API](https://docs.docker.com/reference/api/engine/version/v1.52/).
- Um único TypeScript watch compila antes da API. Readiness aguarda a primeira compilação sem erros; reinícios posteriores acontecem apenas quando uma compilação completa termina sem erros. `--noEmitOnError` evita publicar saídas parciais de uma compilação falhada. O frontend mantém HMR.
- `docker start` tem120s próprios; consultas rápidas continuam com10s. Porta ocupada/reservada e prazo esgotado recebem mensagens fixas, sem refletir stderr/URLs privados.

## Evidências

Windows/PowerShell, Node24.16.0, npm11.13.0, Docker29.7.2, TypeScript6.0.3. RTK utilizado para leituras Git compatíveis; PowerShell/Node/npm/Docker nativos para os diagnósticos, saída contínua e testes; `git diff --check` nativo conforme preferência/fallback do projeto.

| Verificação / comando real | Resultado |
|---|---|
| RED `npm.cmd run test:dev`, primeira expansão | 3FAIL/10PASS: readiness do compilador, rejeição de erros iniciais e porta45436; sem falhas por módulos ausentes |
| RED `npm.cmd run test:unit -- --runTestsByPath test/unit/ai-target.spec.ts` em backend | 3FAIL/53PASS; a porta45436 era recusada |
| RED adicional `npm.cmd run test:dev` | 1FAIL/13PASS; mensagem não explicava reserva de porta |
| GREEN `npm.cmd run test:dev` | 14PASS |
| `npm.cmd run test:unit -- --runTestsByPath test/unit/ai-target.spec.ts test/unit/runtime-config.spec.ts test/unit/ai-assistant/module-composition.spec.ts` em backend | 107PASS/3suites |
| `npm.cmd run test:coverage -- --selectProjects unit --runTestsByPath test/unit/ai-target.spec.ts test/unit/runtime-config.spec.ts --collectCoverageFrom=src/config/ai-target.ts --coverageDirectory=reports/dev-first-start/coverage` em backend | 105PASS; ai-target100%linhas/100%ramos, escopo explícito |
| `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd run test:architecture` em backend | PASS; zero erros;9testes de arquitetura |
| `node --check scripts/dev.cjs` | PASS |
| Primeiro `npm.cmd run dev` após a correção | PASS; anúncio pronto, página200 e60amostras API/proxy200/database up, zero falhas em15s |
| Leitura GET via proxy `/api/translations/porbr2018/books/GEN/chapters/1/verses` | PASS200/31versículos reais, sem escrita |
| Recompilação real com ficheiro temporário exclusivo | PASS; API10824→8972 depois de0erros; erroTS2322 posterior conservou8972 e readiness200; fonte e artefactos temporários removidos; compilação voltou a0erros |
| Ctrl+C da primeira instância | PASS;3000/5173livres por sockets reais, índice permaneceu ativo. Wrapper devolveu1 pela interrupção, não exit0 de execução normal |
| Segundo `npm.cmd run dev`, índice previamente parado por Codex | PASS; iniciou o contentor existente e chegou a pronto sem repetir comando. Motor Docker e PostgreSQL Windows já ativos; não simula reboot do PC |
| `npm.cmd exec -- stryker run reports/dev-first-start/stryker.config.cjs` em backend, configuração local baseada na existente | PASS;87mutantes,63Killed/2Survived/22CompileError, zeroTimeout/NoCoverage/RuntimeError; score bruto63/65=96,92307692307692%,7min37s |
| Auditoria do JSON Stryker pelo verificador existente | PASS; fonte exata e único ficheiro confirmados; SHA-25665cd32562c1da584e46c72b230e014a31818db9f91834b563aa48a162e949320; todos os estados terminais |
| Documentação/links/diff finais | PASS;10ficheiros/111links locais sem faltas; `git diff --check` exit0, apenas avisos CRLF |

Artefactos locais ignorados: `reports/dev-first-start-port-migration.json`, `reports/dev-first-start-initial-stability.json`, `reports/dev-first-start-canon.json`, `reports/dev-first-start-shutdown.json`, `reports/dev-first-start-cold.json`, `reports/dev-first-start-mutation-audit.json` e `reports/dev-first-start-doc-links.json`; coverage/configuração/JSON de mutação em `backend/reports/dev-first-start/`. A primeira tentativa de mutação foi interrompida sem score após copiar sandboxes históricos e emitir avisos de HTML; a repetição exclui sandboxes/dados do harness, mantendo toda a fonte mutada e operadores/checker. Nenhum resultado foi convertido em PASS.

Sobreviventes revistos sem exclusão:33/StringLiteral remove a aceitação de `postgres:` (os testes positivos usam `postgresql:`); lacuna preexistente de variante válida, não autoriza alvo inseguro e não afeta as duas portas testadas.76/MethodExpression remove o primeiro `trim()` de `home`: equivalente neste guard, pois vazio já é recusado por `!home`, espaços são recusados por `home !== home.trim()` e `isAbsolute` continua obrigatório; não foi excluído do score. Os22CompileError conservam a classificação original do checker. As marcas de testes sem mutantes mortos no relatório textual Stryker não são testes falhados: baseline105PASS.

## Gates e limites

1. Plano/escopo: PASS para esta correção operacional, fundada no pedido atual; nenhum contrato de domínio alterado.
2. TDD: PASS nos RED/GREEN acima; regressões afetadas e provas nativas executadas.
3. Estática/build/arquitetura: PASS; cobertura100%/100% apenas da configuração alterada. Não substitui cobertura global; launcher verificado por testes Node e execução nativa.
4. Integração: PASS no arranque real/índice/readiness/PG/leitura, sem limpar dados. Nenhuma migração alterada. Reboot completo e Docker Desktop inicialmente encerrado não repetidos; serviços alheios preservados.
5. Mutação: PASS96,92307692307692% no escopo alterado da configuração; não substitui a mutação global pendente do projeto nem afirma instrumentação do launcher CommonJS pelo Stryker do backend.
6. IA: inferência não aplicável a esta correção. Hashes/índice conferidos pelo launcher; zero inferências/pagamentos/downloads.
7. Governança: PASS no escopo. Guias de operação, ambiente, integração IA e configuração atualizados; relatório/contexto/índice/tarefas e links conferidos. README principal já encaminha para os guias e não fixa a porta do índice; fontes históricas conservam as portas e resultados originais.

Correção funcional validada; sem declaração de DONE global. Históricos e gates pendentes das outras tarefas preservados. Fonte `1aac54a` guardada na branch `fix/dev-first-start`, integrada por fast-forward na `main` e enviada por push normal de ambas as branches, conforme autorização do AGENTS; sem force push. Esta atualização documental posterior regista o hash existente e não altera a fonte testada. Auditoria de fechamento: **Existe alguma alteração no projeto que não esteja refletida em /docs ou no README?** Não, no escopo desta correção. Os dois launchers de prova foram encerrados; portas3000/5173livres, PostgreSQL/Docker/índice e serviços alheios preservados.
