# S10-T009 — Relatório do estudo de livro inteiro

2026-11-28. IN_PROGRESS. Contrato/plano e critérios em [T009_BOOK_STUDY_SPEC](T009_BOOK_STUDY_SPEC.md). Prioridade explícita do utilizador, com T007/T008 preservadas e sem retoma dos seus gates.

## Implementação e preservação

Codex implementa produção e integra/revê. agy escreve testes em ficheiros exclusivos novos de T009 e atualiza o teste histórico do seletor para a intenção corrigida. Referência de livro explícita, carga integral via serviço público do módulo do cânone, seis respostas e blocos de leitura, citações capítulo:versículo, cópia/validação imutável no domínio, transporte/schema/workspace e JSONB existentes. UI mostra contagens e texto integral com capítulos expandidos sob pedido. Notas/histórico preservados; ações documentais antigas de passagens não são anunciadas como análise do livro inteiro. Sem dependência, migração nova, modelo pago, merge, force push ou escrita em desenvolvimento.

## RED e GREEN observados pelo Codex

- Antes de alterar produção: `rtk proxy node reports/s10-t009-contract-check.cjs`, cwd backend, exit1; encaminhava `JON` para `load` de passagem e não existia `FreeStudyReading.generateBook`. `backend/reports/s10-t009-codex-contract-red.log` preservado. Depois da implementação/build, o mesmo comando passou com quatro capítulos e último versículo JON4:11 (`s10-t009-codex-contract-green.log`). Double técnico identificado para a geração; dados canónicos reais, sem alegação de IA nessa verificação.
- Antes de alterar o seletor: Chrome/Playwright contra a UI local, seleção «Todos os capítulos», falha causal `GEN 1:1 !== GEN` em `s10-t009-codex-selector-causal-red.log`. A primeira tentativa falhou por codificação do rótulo no pipeline PowerShell e não conta como RED; o artefacto causal separado usa identificação compatível e comprova a referência errada.
- Primeira execução unitária dirigida após a implementação:63PASS/13FAIL,76casos. Onze falhas eram a classe pública de erro de domínio (corrigida na fronteira de Study), uma expectativa errada de erro de capacidade no teste e uma validação de tamanho feita tarde demais (corrigida antes da rede). Não apresentar esse log pós-implementação como RED original.

## IA real e revisão semântica

Provas brutas locais com prefixo `backend/reports/s10-t009-real-v*`, preservadas sem credenciais. Chamadas usam catálogo/modelo gratuitos fixos, preço máximo0, sem fallback ou retry automático, fonte canónica admitida e nenhuma conta/nota no payload. A prova indica o último capítulo/versículo realmente transmitido e o hash do texto.

1. V1: JON4capítulos/48versículos e PSA150/2461, HTTP200/custo0; validação estrutural aprovada. Revisão de autoria em PSA reprovada por mencionar atribuições individuais sem referências.
2. V2/promptv2: JON passou; PSA truncado ao gastar8192tokens, `finish_reason:length`, corretamente recusado sem estudo parcial.
3. V3/reserva16384: PSA passou no protocolo,6014tokens/2424raciocínio/custo0, mas a síntese descreveu um espírito quebrado como promessa recebida. FAIL semântico registado antes do refinamento em `s10-t009-v3-semantic-review.json`.
4. V4/promptv3: a resposta curta foi recusada porque o bloco3–18 citava19/23. A guarda de referências funcionou; não se corrigiu a resposta depois de gerar.
5. V5/promptv4: esquema/instruções fixam até12blocos de leitura contínuos e limitam as citações aos capítulos de cada bloco. PSA150/2461 transmitido até150:6,335852bytes; catálogo200/completions200/3286ms; `finish_reason:stop`,9405tokens/6524raciocínio, custo0. Seis respostas/plano validado. Revisão manual do Codex PASS para este resultado: atribuições individuais citadas, temas sustentados pelo texto, cobertura integral, ausência da promessa inventada e aplicação pessoal sem garantia de resultado. Artefacto `s10-t009-final-semantic-review.json`. Não é garantia de toda geração futura.

## Validações em curso

Build backend e frontend executados com os scripts reais; o primeiro build backend encontrou TS7006 em callbacks e passou após tipagem explícita. O primeiro typecheck completo identificou erros nos novos testes e foi devolvido à revisão da agy. Build/lint frontend já executados sem erros, com avisos preexistentes preservados; detector Impeccable nos quatro ficheiros de UI alterados retornou `[]`/exit0. Fixture JON conferida contra o snapshot admitido:48versículos e créditos idênticos.

Ag y: interface revalidada por `Get-Command agy`/`agy --help`; delegação `--mode accept-edits`. Primeira chamada timeout600s depois de escrever os quatro ficheiros de testes/fixture; frontend em curso foi terminado pela própria CLI. Retoma na mesma conversa `4d0d0071-67bd-4cff-8c4c-a09f99d7ea0e`, limite1200s, para corrigir testes e executar GREEN/integração/cobertura. Não há resposta verificável de encerramento neste checkpoint. Execuções pós-implementação não são tratadas como RED.

Gates1–7 pendentes de consolidação: suites/regressões, PostgreSQL/Nest/navegador isolados, estática final, cobertura e mutação ainda em curso. Nenhuma métrica histórica de T006/T008 aprova automaticamente T009. Commit/push NOT_RUN: árvore contém trabalho anterior em curso que não será incluído silenciosamente.

## Retoma solicitada pelo utilizador — 2026-11-28, tarde

O pedido confirma o âmbito de T009: um estudo com as seis perguntas sobre todos os capítulos e versículos do livro. O código de produção encontrado já continha a implementação acima; esta retoma preservou-o e conferiu o frontend efetivamente servido em5173 (`ref = selectedBook`) e a API de desenvolvimento saudável, sem escrever na base de desenvolvimento.

Codex corrigiu exclusivamente o harness de `frontend/src/test/defensive-boundaries.spec.tsx`: as leituras do catálogo/capítulo recebem respostas do formato correto e a seleção vazia verifica ausência de POST, permitindo os GET legítimos do seletor. Não alterou regras de geração, modelo ou preços. Antes da correção, a regressão falhava neste teste com um catálogo `undefined`; depois, os47testes afetados passaram e a regressão completa passou394testes/54ficheiros.

| Verificação | Resultado e evidência local |
|---|---|
| Frontend afetado | PASS47testes/9ficheiros; `npm.cmd run test -- --pool=threads --maxWorkers=1` com os nove ficheiros indicados em `frontend/reports/s10-t009-resume-affected.log`; confirmação pelo runner nativo em `s10-t009-native-affected-green.log` |
| Frontend completo | PASS394testes/54ficheiros,268,10s; `npm.cmd run test -- --pool=threads --maxWorkers=1`, `frontend/reports/s10-t009-resume-all-threads.log`, exit0 |
| Backend afetado, com PostgreSQL/Nest reais | PASS405testes/28suites,96,88s; `npm.cmd run test -- --selectProjects unit integration e2e --testPathPatterns="book-study\|study/\|study-\|free-study-reading\|workspace\|study-adapter"`; `backend/reports/s10-t009-resume-regression-green.log`, exit0 |
| Compilação e estática | PASS `npm.cmd run typecheck`/`npm.cmd run lint` backend e `npm.cmd run build` frontend; logs `s10-t009-resume-static.log`, `s10-t009-resume-lint.log`, `frontend/reports/s10-t009-resume-build-verified.log`, exit0 |
| Arquitetura | PASS9verificações; `npm.cmd run test:architecture`, `backend/reports/s10-t009-resume-architecture.log`, exit0 |
| Cobertura já medida nesta implementação | Backend185testes:99,02%linhas/95,22%ramos no escopo explícito de sete fontes. Frontend35testes:91,15%linhas/85,23%ramos em StudyView/BookStudyReading; o componente novo tem100%linhas/ramos. Não são métricas globais de toda a aplicação. Nenhuma fonte de produção mudou nesta retoma |
| Mutação final | NOT_RUN nesta retoma. A execução backend anterior foi interrompida após instrumentar1548mutantes; não tem score final. A execução frontend anterior falhou no checker por uma opção `exact` inválida num teste, já ausente na fonte atual; compilação/regressão não substituem nova execução Stryker. Gate5 permanece pendente |

A primeira suite backend falhou por PostgreSQL de teste parado após reinício. Foi verificado o contentor existente `biblia-backend-postgres-test-1`, a ligação local55433 e o projeto Compose; apenas esse contentor foi iniciado. A base de teste é temporária e estava vazia: `npm.cmd run db:migrate:test` aplicou as migrações existentes de `app` e `ai`. A suite passou depois, com as guardas de identidade `biblia_test/biblia_test`. Falhas iniciais de infraestrutura não contam como RED. Nenhum volume, serviço alheio ou base de desenvolvimento foi apagado.

RTK foi preferido. Para logs longos e códigos de saída verificáveis, usou-se também `npm.cmd`/`node` nativos por `cmd.exe`, evitando a apresentação de stderr nativo como `NativeCommandError` pelo PowerShell. Tentativas de regressão frontend interrompidas não receberam PASS; o resultado completo acima é de uma execução terminada com exit0.

### Disponibilidade real e percurso do livro

Uma chamada Chrome→proxy→Nest→fornecedor para `PSA`, com todos os capítulos, recebeu429 (`backend/reports/s10-t009-resume-native.json`). O diagnóstico apenas de leitura de `/api/v1/key` respondeu200, uso monetário0 e11/50pedidos gratuitos usados,39disponíveis, às16:02:49UTC (`s10-t009-resume-quota.json`). Portanto, não se comprovou esgotamento da quota diária da conta nem uma rejeição do âmbito de livro pela aplicação.

A chamada de diagnóstico seguinte, sem alterar modelo/prompt/protocolo, passou: catálogo200/completions200,335852bytes,150capítulos/2461versículos atéPSA150:6, seis respostas e plano estruturalmente válidos, `finish_reason:stop`, custo0 (`s10-t009-resume-provider.json`). Esta é prova de transporte/validação estrutural; a revisão semântica aprovada anteriormente continua identificada pelo seu próprio artefacto, sem certificar automaticamente cada saída posterior.

Uma nova criação real pela UI devolveu201 e exibiu o livro completo no desktop (`s10-t009-resume-native-final.json`); o runner terminou FAIL ao tentar localizar o título depois de mudar para mobile sem fechar explicitamente o painel modal. Esse FAIL não foi convertido em PASS. A reabertura/inspeção visual usou o procedimento já verificado de fechar o painel pelo botão: PASS às16:08:40UTC, desktop1366×900/mobile375×812, zero overflow horizontal e zero novas gerações (`s10-t009-resume-visual.json`, runner exit0). O livro guardado manteve150capítulos/2461versículos e as seis respostas no histórico; screenshots locais `s10-t009-resume-visual-desktop.png`/`s10-t009-resume-visual-mobile.png`.

### Colaboração e estado

Codex conferiu a implementação existente, corrigiu o teste, executou/reviu as provas e atualizou este relatório. A interface `agy --help` foi revalidada e houve nova delegação de revisão sem escrita, limitada a quatro fontes de T009, em modo plan/120s. Retornou `status:ERROR`, sem parecer, por timeout (`reports/s10-t009-agy-resume-review.json`); nenhuma proposta foi integrada nem essa tentativa foi apresentada como revisão concluída. As delegações históricas e os testes que já tinham sido escritos pela agy permanecem identificados acima.

T009 permanece IN_PROGRESS: suporte funcional implementado e verificado; mutação/gates finais não concluídos. T007/T008, main, alterações anteriores e segredos preservados. Commit/push NOT_RUN nesta retoma.

Auditoria de fecho: **Existe alguma alteração no projeto que não esteja refletida em /docs ou no README?** A correção do harness, resultados, falhas e pendências desta retoma estão neste relatório; não se declara encerramento nem aprovação de gates pendentes.

## Confirmação de todos os66livros e interrupção da agy — 2026-11-28

O utilizador explicitou que o suporte deve abranger todos os livros e, durante a verificação, mandou parar de usar agy. Codex executou esta verificação sozinho. Antes dessa instrução apenas consultou a ajuda da CLI; não lançou nova delegação neste ciclo. A ordem de não usar agy está preservada no contexto operacional e prevalece sobre referências históricas à colaboração.

Não foi necessária alteração de produção: o seletor, o adapter do cânone, o pedido ao modelo e a persistência recebem o código do livro dinamicamente. Acrescentou-se `backend/test/acceptance/book-study-corpus.spec.ts`, usando o arquivo/snapshot/manifesto admitidos e verificados por SHA-256, CanonLibrary e PostgreSQL de teste real, com guardas de identidade antes da limpeza. Abrange66livros/1189capítulos/31102versículos, incluindo códigos com prefixo numérico e os cinco livros de um capítulo.

Para cada livro, o caso compara **todos** os capítulos e versículos com o corpus admitido, confirma o último versículo efetivamente enviado, verifica os limites de payload/contexto e os preços máximos0, exige as seis respostas/plano, cria e lê o estudo guardado, cria a versão2 e relê as versões1/2 conservando âmbito e texto. O fornecedor é um double de transporte explícito, com respostas técnicas identificadas; não houve chamada externa de IA nem nova avaliação semântica nestes66casos. Estas provas não equivalem a66gerações reais, nem garantem disponibilidade futura do fornecedor gratuito.

Resultados, com comandos reais em cwd backend:

- `npm.cmd run test -- --selectProjects acceptance --testPathPatterns=book-study-corpus`:65PASS/1FAIL por timeout de15000ms no caso PSA;161,075s, exit1. Nenhuma falha de asserção. Log `backend/reports/s10-t009-all-books-acceptance.log` preservado.
- O prazo deste teste de corpus foi ajustado para60000ms, tal como o preparo do corpus completo. Sem mudar produção ou enfraquecer asserções. Repetiu-se somente o caso afetado: `npm.cmd run test -- --selectProjects acceptance --testPathPatterns=book-study-corpus --testNamePattern=PSA`:1PASS/65SKIPPED,23,001s, exit0; `backend/reports/s10-t009-all-books-psalms-confirmation.log`. Com os65casos aprovados da execução anterior, todos os66códigos têm confirmação; não se apresenta isso como uma única execução66PASS.
- `npm.cmd run typecheck` e `npm.cmd run lint`:PASS, exit0; logs `s10-t009-all-books-typecheck.log`/`s10-t009-all-books-lint.log`. A alteração posterior foi apenas o prazo do teste.
- Chrome independente contra a aplicação existente em5173: catálogo real66opções e seleção de **cada** livro, quantidade correta de capítulos, referência igual ao código e todos os versículos selecionados/desativados ao escolher todos os capítulos. PASS66/66, zero POST `/studies` e zero inferências. Artefacto `reports/s10-t009-all-books-selector.json`; runner `node reports/s10-t009-all-books-selector.cjs`, exit0. A primeira tentativa do runner falhou na resolução local do pacote Playwright e foi corrigida antes da execução aprovada; não conta como RED.

Esta ampliação é teste de aceitação de comportamento existente, sem RED retroativo ou novo comportamento de produto. A verificação funcional de todos os livros passou; a pendência de mutação final de T009 permanece inalterada, sem declaração DONE, commit ou push neste ciclo.

## Novo aviso de limite comunicado pelo utilizador — 2026-11-28,16:47UTC

Codex verificou apenas `GET https://openrouter.ai/api/v1/key` com a configuração privada efetivamente usada pelo runtime, sem imprimir a chave. HTTP200 às16:47:52UTC:13/50pedidos diários usados,37restantes, uso monetário0. Zero chamadas de geração e zero escritas em estudos. Prova local: `backend/reports/s10-t009-user-quota-1795884472346.json`. Não usou agy.

A quota diária não estava esgotada nesta consulta. A [documentação oficial de limites](https://openrouter.ai/docs/api_reference/limits#handling-429-errors), consultada nesta data, distingue limites da plataforma por minuto/dia e limites/capacidade do fornecedor; o contador diário não informa a disponibilidade por minuto. O adapter atual agrupa HTTP402/429 em `STUDY_FREE_QUOTA` e descarta o corpo original. Sem os cabeçalhos/metadados da falha comunicada, não se consegue atribuir a causa específica nem indicar um prazo de recuperação. Não afirmar sobrecarga confirmada, quota diária esgotada ou disponibilidade restaurada.

Nenhuma alteração de comportamento, modelo, chave, conta, preços, retries ou fallback neste diagnóstico. TDD/regressões não aplicáveis a esta consulta/documentação; nenhuma nova aprovação de gates inferida. A limitação externa continua a poder impedir uma geração apesar do suporte aos66livros.
