# S10-T005 — Correções da auditoria de skills

Pedido: «resolva». Execução de 2026-11-30 pelo Codex, sem agy ou subagentes. [Plano e critérios](AGY_SKILLS_REMEDIATION_PLAN.md). A [auditoria inicial](AGY_SKILLS_AUDIT_REPORT.md) conserva as medições anteriores; este relatório regista a correção, sem transformar a nota heurística numa certificação de conformidade.

Skills locais aplicadas nesta correção: `fixing-accessibility` e `impeccable`, incluindo as referências harden/craft-floor, preservando a identidade editorial existente.

## Resultado funcional

Os 11 achados foram corrigidos e os critérios abaixo passaram no Chrome 158.0.8127.38 com CSS de produção. API NestJS e PostgreSQL de teste reais, alvo conferido `biblia_test/biblia_test`; cânone autêntico com 66 livros, 1189 capítulos e 31102 versículos. A recusa do fornecedor foi um double HTTP identificado; nenhuma inferência externa foi realizada.

| Achado | Estado | Evidência após correção |
| --- | --- | --- |
| AUD-001 | RESOLVED | Aviso usa tokens warning; texto e título com 6,0949:1 claro e 10,0115:1 escuro, a 375/1366px. |
| AUD-002 | RESOLVED | Botão de pesquisa anuncia «Abrir referência bíblica» em ecrã estreito. |
| AUD-003 | RESOLVED | Menu móvel anuncia a próxima mudança de tema; ambas as ações funcionam. |
| AUD-004 | RESOLVED | Escape e botão de fechar devolvem o foco após 500ms; retorno ao lançador móvel e ao acesso da conta após cadastro real também verificados. |
| AUD-005 | RESOLVED | Três painéis existem, relações ARIA resolvidas; apenas o conteúdo ativo é montado/visível. |
| AUD-006 | RESOLVED | Confirmação recebe aria-invalid e descrição do erro; corrigir qualquer palavra-passe elimina a divergência. |
| AUD-007 | RESOLVED | Trechos e citação integral recebem o idioma declarado da fonte; direitos/limitações editoriais ingleses recebem lang=en, independentemente do idioma da obra. Texto admitido preservado. |
| AUD-008 | RESOLVED | Nova criação recusada503 conserva livro anterior, contexto, rascunho e pergunta habilitada; não cria estudo duplicado. Testes cobrem429/503 e a revisão existente. |
| AUD-009 | RESOLVED | 18 placeholders animados normalmente; zero animações com movimento reduzido, mantendo o feedback visível. É uma melhoria de conforto, sem reclassificar a pulsação anterior como infração WCAG demonstrada. |
| AUD-010 | RESOLVED | Texto principal explica o resultado/ausência de evidência; CPU/modelo/RAG em detalhes opcionais. Limite permanece 500 bytes UTF-8, com explicação das letras acentuadas. |
| AUD-011 | RESOLVED | Zero resultados apresenta a consulta; limpar recupera trechos e foco no campo. |

Refluxo do estudo também verificado em320/375/683/768/1366px: sem overflow documental, controlos sem nome ou candidatos de contraste nos estados capturados. Isto não constitui auditoria universal de todos os estados/tecnologias assistivas.

## TDD e regressões

Antes da implementação, `npm.cmd test --` com cinco suites afetadas reproduziu **10 FAIL/44 PASS** pelas causas esperadas; a suite de limites defensivos reproduziu mais **1 FAIL/10 PASS**, pela ausência do nome da pesquisa. Logs locais: `reports/audit-remediation-red.log` e `reports/audit-remediation-reference-red.log`. A falha inicial de TypeScript num callback opcional foi corrigida; não foi usada como prova RED.

GREEN: `npm.cmd test -- --maxWorkers=2 --no-file-parallelism` seguido das oito suites afetadas: **73 PASS/8 ficheiros**. Uma execução concorrente anterior teve timeouts e foi conservada; só o processo próprio de cobertura foi interrompido. Novas regressões nativas permanentes verificam os dois temas e movimento reduzido usando Chrome e CSS real, sem asserções de nomes de classes.

Regressão global inicial: `npm.cmd run test:coverage -- --maxWorkers=2 --no-file-parallelism`: **447 PASS/1 timeout em448 testes/57 ficheiros**, no caso visual de análise suportada. A repetição nativa com três regressões adicionais teve24 PASS/1 timeout na primeira preparação de CSS, antes das asserções de contraste. O harness passou a preparar o CSS durante o setup do Chrome; limites de3000ms das operações/5000ms dos testes permaneceram iguais. `npm.cmd test -- --maxWorkers=1 src/test/native-styles.spec.tsx`: **25 PASS**, incluindo o caso anterior.

Regressão/cobertura final: `npm.cmd run test:coverage -- --maxWorkers=1`: **451 PASS/57 ficheiros**,309,46s. Linhas **99,38% (1124/1131)**, ramos **95,98% (1123/1170)**, funções98,86% e instruções98,31%. Artefactos locais `frontend/reports/coverage/global/`; log `reports/audit-remediation-coverage-verified.log`. Os resultados falhados anteriores não foram convertidos em PASS: esta foi uma nova execução completa, sem alterações de comportamento após os cenários nativos.

Build `npm.cmd run build` e lint `npm.cmd run lint`: PASS, sem erros; seis avisos já existentes. `npm.cmd run test:tooling`:14 PASS. Backend, contratos, corpus, modelos e dependências não foram alterados; suas suites completas não foram repetidas. A integração nativa acima usa infraestrutura real, sem apresentar fixtures de IA como inferências novas.

Mutação local de contas: **NOT_RUN quanto à execução integral/score**. Comando já usado pela CI, `node node_modules/@stryker-mutator/core/bin/stryker.js run stryker.accounts.config.cjs --force`, perfil completo existente das duas fontes de conta/shell,442mutantes e127testes iniciais PASS. A tentativa local foi interrompida após indicação50/442 (dois sobreviventes, zero timeouts reportados), com previsão restante de cerca de duas horas, depois de confirmar o mesmo perfil integral em execução na CI desta revisão. Processo e filhos próprios encerrados para evitar duplicação; nenhum score final ou PASS de mutação é inferido dos resultados parciais. Nenhum limiar, inventário ou exclusão foi alterado.

## Navegador, provas e limites

[Manifesto sanitizado](evidence/AGY_SKILLS_REMEDIATION_20261130.json): hashes das17fontes/testes alterados,42artefactos locais, harnesses, resultados brutos e critérios finais. Implementação em `b4ab4d2`, após quatro commits: contexto (`a8a9891`), acessibilidade/conta (`d504f73`), fontes (`6b12cd0`) e painéis/movimento (`b4ab4d2`).

Driver local `reports/agy-remediation-browser.cjs`, verificações `agy-remediation-checks.cjs`/`agy-remediation-state-checks.cjs`, artefactos `reports/agy-remediation-browser-20261130/`. Foram20 registos brutos:11 PASS/9 FAIL, com11 critérios distintos finalmente PASS. As nove falhas do harness foram preservadas: uma asserção demasiado ampla contou o aviso Google503 separado do erro de confirmação, gerando sete falhas dependentes pela permanência do diálogo; outra usou um método de contagem inexistente no repositório. Após corrigir exclusivamente o harness, os mesmos cenários passaram, sem nova alteração de produção. O erro inicial de avaliação do driver também não é um teste da aplicação. O log textual da primeira repetição nativa foi sobrescrito na segunda execução; seu resultado24/25 e causa constam do retorno da ferramenta, sem apresentar uma cópia reconstruída como log original.

Chrome, API e preview próprios foram encerrados; PostgreSQL de teste voltou ao estado parado. O driver interativo usou Node diretamente porque precisava manter stdin/TTY; RTK proxy foi usado nos comandos de validação compatíveis. Serviços pessoais, segredos e dados externos preservados. Google pessoal continua adiado; seu aviso503 num ambiente sem client ID é esperado e não constitui login Google validado.

## Gates e revisão

Escopo/plano/autorização, RED/GREEN dirigido, build/lint/cobertura global, integração nativa e revisão documental são evidenciados neste incremento. Mutação global/CI e gates anteriores T004/T007–T011 permanecem separados até resultado verificável; S10-T005 continua IN_PROGRESS. Não há DONE por correção de interface ou integração Git.

Auditoria documental final do diff desde926b893:26ficheiros,7Markdown,78ligações locais, zero destinos ausentes e zero padrões de credencial encontrados. `git diff --check` PASS. Os artefactos sensíveis de configuração permanecem fora do diff e do manifesto.

Verificação da CI anterior: [frontend46466294638](https://github.com/victorlanga348/Bible/actions/runs/46466294638), fonte3ef6eb44, falhou na etapa de mutação após cobertura/build/lint/tooling PASS. Não é resultado destas correções e não há score inferido apenas do nome da etapa. A [CI de contas46466294713](https://github.com/victorlanga348/Bible/actions/runs/46466294713) anterior passou. A validação global desta revisão deve ser acompanhada separadamente.

Entrega `9676a46` enviada normalmente para main e fix/audit-findings, preservando o histórico e a árvore limpa. [CI frontend46495073955](https://github.com/victorlanga348/Bible/actions/runs/46495073955) e [CI contas46495073829](https://github.com/victorlanga348/Bible/actions/runs/46495073829) desta revisão em curso, com build/lint/cobertura já PASS e mutação por concluir na consulta registada no [snapshot datado da CI](evidence/AGY_SKILLS_REMEDIATION_CI_20261130.json). O commit documental posterior conserva a mesma implementação validada; não cria nova aprovação dos gates pendentes.

**Existe alguma alteração no projeto que não esteja refletida em /docs ou no README?** Nesta revisão, todas as oito fontes frontend alteradas e suas regressões estão descritas neste relatório/plano; não foi identificada alteração deste incremento sem correspondência documental.
