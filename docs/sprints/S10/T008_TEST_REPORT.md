# S10-T008 — Evidências

2026-11-26. IN_PROGRESS; não é DONE nem aprovação dos sete gates.

## Baseline delegada à agy

Conversa `c5741ca6-9372-4e3b-b1e7-9522a4728620`, retorno verificável SUCCESS, 222,87s. A opção anunciada `--mode auto` não está disponível nesta conta; a CLI avisou que usou o modo predefinido. Comandos seguintes e resultados retornados pela agy, revistos quanto ao âmbito:

| Verificação | Comando | Resultado |
|---|---|---|
| Estudo backend | `rtk npm --prefix backend run test -- test/integration/study-builder.spec.ts` | BLOCKED: três testes não chegaram à prova funcional porque PostgreSQL de teste em 55433 estava inacessível. Não é RED de produto. |
| Estudo frontend | `rtk npm --prefix frontend run test -- src/test/study.spec.tsx src/test/study-quality.spec.tsx src/test/study-context-flow.spec.tsx src/test/persisted-study-flow.spec.tsx` | PASS:20 testes/4 ficheiros,36,21s. Esta baseline não testa as cinco perguntas. |

Codex confirmou por inspeção o fallback genérico em `generate-structured-study.ts`, o array vazio de interpretações e o perfil restrito de seleção inglesa. A agy confirmou independentemente a repetição na renderização das seis secções e no bloco de limitações. Modificações de produto ainda não executadas nesta baseline.

Plano/contrato: [T008_STUDY_SPEC](T008_STUDY_SPEC.md). Gates deste incremento pendentes; testes posteriores não serão inferidos da baseline.

## RED revisto antes das alterações de comportamento

Conversa agy `758d3531-b9ec-4716-ba2e-d733acc1c131`: criou os três ficheiros novos de testes. A CLI atingiu360s; a retoma atingiu240s sem síntese verificável. Codex recolheu diretamente os logs já concluídos dessa mesma conversa, antes de implementar:

- `task-94.log` → `backend/reports/s10-t008-domain-red.log`:9 falhas/1 aprovação/5 casos fora do filtro. O domínio ignorava `reading`, não preservava respostas nem recusava violações de ordem, cardinalidade, referências e texto.
- `task-105.log` → `backend/reports/s10-t008-application-red.log`:4 falhas/1 aprovação/10 fora do filtro. O construtor não chamava a porta, não reportava indisponibilidade e a biblioteca não encaminhava `guided`.
- `task-95.log` → `backend/reports/s10-t008-frontend-red.log`:2 falhas/1 aprovação. A UI não mostrava as perguntas e o POST não continha `guided:true`.

Os testes iniciais incluíram contexto/créditos inexatos, doubles locais sem prova semântica e limpeza frontend incompleta. Codex pediu à agy correção das fixtures; não enfraqueceu a validação para aceitar dados diferentes da edição. O texto bíblico e os créditos do estudo devem coincidir exatamente, inclusive whitespace. Os exemplos de respostas nos doubles não certificam conteúdo teológico.

Uma execução delegada de integração (`task-106.log`) selecionou mais ficheiros do que o pretendido e falhou por schema `app` ausente no alvo de teste recém-iniciado. Resultado BLOCKED de infraestrutura, não RED nem regressão de produção. Passou-se a pedir `--testPathPatterns` explícito e npm nativo para impedir que argumentos variádicos de `--selectProjects` consumam o filtro. O custo/tempo das tentativas interrompidas não é apresentado como validação concluída.

## Primeiro GREEN e correção intermédia

Conversa agy `a1faf338-79f9-4f05-822e-ab2b799e896a`, SUCCESS,238,63s: fixtures corrigidas pela agy. `npm.cmd --prefix backend run test -- --selectProjects unit --testPathPatterns=study-reading.spec.ts`:15/15 PASS. Frontend novo:2/3 PASS, uma falha porque o hook de criação ainda omitia `guided`. Essa falha é um defeito intermédio, não um RED novo nem resultado final aprovado. Codex corrigiu o alvo do patch no hook `useCreateStudy` e restaurou o resolver de referências. Nova execução aguarda a agy.

## Provider e persistência

Conversa agy `d456da35-069b-47d3-a5e0-c085629a7c97`, SUCCESS,457,55s:

- Provider:8 casos novos, RED4 falhas/4 aprovações antes da implementação, comando `npm.cmd --prefix backend run test -- --selectProjects unit --testPathPatterns=local-study-reading.spec.ts`. Log `backend/reports/s10-t008-unit-red.log`. Codex leu o RED antes de implementar a geração.
- Frontend novo:3/3 PASS; domínio/coordenação:15/15 PASS.
- Migrações de teste:10 relacionais e1vetorial, alvo `biblia_test` independente, sem migração/dados de desenvolvimento.
- Persistência real:2/2 PASS (`--selectProjects integration --testPathPatterns=study-reading.spec.ts`),65,565s; `backend/reports/s10-t008-integration-pass.log`. A geração é um double identificado nestes casos; não comprova inferência real.

## QA em curso

Checkpoint histórico em `backend/reports/s10-t008-qa-status.json`, produzido pela agy e interrompido após reprovação semântica. Não representa execução atualmente ativa. Resultados recolhidos por Codex nessa fase:

- Estática: primeiro typecheck detetou TS7006 num callback novo do domínio; Codex tipou os callbacks sem mudar comportamento. Testes tiveram imports/variáveis não utilizados corrigidos pela agy. Reexecução de typecheck/lint/build/arquitetura backend e lint/build frontend PASS, exit0 (estado observado11:39).
- HTTP/integração:4suites/41testes PASS, exit0 (estado observado11:43). Comando `npm.cmd --prefix backend run test -- --testPathPatterns="test/(integration/study-(builder|reading)|e2e/study(-reading)?)\.spec\.ts"`. Novo teste usa Nest/Supertest/PostgreSQL reais, porta de geração controlada explícita e módulo global de teste; não é prova do modelo.
- Inferência real, navegador, cobertura, mutação e auditoria final continuam pendentes nesta atualização. Nenhuma soma dos casos anteriores substitui os gates finais.

## Gate IA — primeiro candidato FAIL

A agy executou o modelo instalado sem doubles para GEN1:1 (130151ms), JHN3:16 (114062ms) e EST1:1 (111652ms), total355933ms. O script classificou o protocolo como PASS: cinco respostas, referências existentes e textos distintos. Bruto preservado em `backend/reports/s10-t008-real-study-v1-proof.json`.

**A revisão semântica do Codex reprovou este candidato** (`s10-t008-semantic-review.json`):

- GEN1:1: interpretação/aplicação desviadas para luz/trevas dos versículos3–4; associação moral e simbolismo não sustentados pela janela fornecida.
- JHN3:16: chamou a comparação com a serpente de parábola e afirmou que o Filho foi levantado do céu, confundindo descer com ser levantado.
- EST1:1: inventou Assuero como rei de Judá e atribuiu ações/dependência a Deus que não aparecem no texto fornecido.

Não são falhas aceitáveis por estarem rotuladas de reflexão. O PASS estrutural não aprova o Gate6, nem a funcionalidade pretendida. Etapas dependentes4–6 foram interrompidas por mensagem na mesma conversa agy `66bbb6ba-c541-4daf-859b-58db6e353844`; a agy confirmou ausência de tarefas/processos de teste ativos. O cliente antigo foi encerrado sem tocar no serviço agy do utilizador.

V2: RED delegado recolhido antes de implementar,27casos/3falhas/24aprovações (`s10-t008-v2-red.log`). Duas falhas causais provam ausência de ancoragem da interpretação/aplicação na seleção; a terceira prova ausência do texto principal separado no payload. O teste adicional do provider para vizinhos já passou por ausência do verso2 na fixture: não é RED do novo critério e requer correção da fixture. Codex implementou a guarda e o novo payload/prompt; avaliação real da v2 pendente. Nenhuma contratação, chave ou modelo novo foi assumido.

## Transição autorizada para fornecedor gratuito

Agy corrigiu a fixture do provider v2;27/27 unitários e build PASS. A prova real de EST1:1 não aprovou a geração: retorno `AI_RUNTIME_PROCESS_FAILED`, sem saída aproveitável. Este código também pode representar rejeição/erro dentro do callback; não comprova por si só que o processo nativo caiu. Houve tentativas de diagnóstico e falhas de argumentos; não atribuir causa de negócio sem dados. Nenhuma v2 foi aprovada semanticamente.

O utilizador aceitou fornecedor externo apenas sem custos. Codex consultou documentação oficial e o catálogo público do OpenRouter: `google/gemma-4-31b-it:free`, preços0 de entrada/saída e suporte a `response_format`. [Contrato vigente e fontes](T008_FREE_PROVIDER_SPEC.md). Credencial real não foi fabricada nem capturada no chat.

RED gratuito delegado:8 falhas/19 aprovações/27 casos, dois ficheiros unitários (`s10-t008-free-red.log`). Configurador:4 falhas/1 aprovação/5 casos (`setup-red.log`). Codex leu os resultados antes de implementar provider, carregamento de chave e helper. GREEN intermédio:30/30 unitários (`s10-t008-free-green.log`); configurador5/5 (`setup-green.log`), incluindo entrada oculta, preservação de ficheiro, ACL/modo privado e limpeza do TTY. São doubles/ficheiros técnicos de teste, não autenticação OpenRouter real.

UI de configuração: RED novo (`s10-t008-frontend-setup-red.log`) por falta do comando/orientação persistente. Codex acrescentou guia sem input de segredo e removeu a referência a geração local no loading. GREEN/estática atualizados pendentes nesta entrada. A ação pessoal solicitada é apenas guardar a chave privada com o configurador já validado; testes técnicos continuam com a agy.

## Estado de entrega após a mudança de fornecedor

O fornecedor gratuito ainda não foi autenticado nem avaliado semanticamente: `openrouter.key` ausente na verificação de metadados, sem leitura de segredo. [EXT-008](../../external-actions/REQUIRED_ACTIONS.md) e [USER_ACTIONS](../../operations/USER_ACTIONS.md) registam a ação pessoal. Nenhum crédito comprado, chamada paga ou modelo alternativo autorizado.

| Gate | Resultado deste incremento | Evidência ou pendência |
|---|---|---|
| 1 — Contrato/plano | Documentado | T008_STUDY_SPEC e T008_FREE_PROVIDER_SPEC; cinco perguntas do utilizador e limite de custo0 |
| 2 — TDD | RED/GREEN parcial | Logs acima; UI atual4/4 PASS na chamada curta agy |
| 3 — Estática/build/arquitetura | PASS nas verificações registadas | Builds/lints PASS; typecheck corrigido PASS; arquitetura9/9 PASS |
| 4 — Integração real | PASS parcial | Persistência/HTTP com PG real e geração controlada; percurso completo externo/browser NOT_RUN |
| 5 — Cobertura/mutação | NOT_RUN final | Executar após validar qualidade real para evitar trabalho repetido sobre candidato rejeitado |
| 6 — IA | FAIL local; BLOCKED externo | Erros factuais registados; nova chave privada necessária antes de avaliação semântica |
| 7 — Documentação/governança | Em atualização | Requisitos, contrato, operação, roadmap e ação pessoal refletidos; auditoria final pendente |

T008 continua IN_PROGRESS. Nenhum gate global, DONE, commit ou push deste incremento é presumido por resultados parciais. Alterações preexistentes do utilizador preservadas.

O rascunho de navegador foi retirado da descoberta automática de `*.spec.ts`: `frontend/e2e/study-reading.real.ts`. Ainda precisa de configuração exclusiva, worker único e correção do percurso de versões antes de executar. A tentativa anterior não abriu páginas e não vale como prova. A chamada de estado da conversa longa agy terminou por timeout de90s sem resposta verificável; os contadores retornados são cumulativos da conversa, não desta chamada. Uma tarefa curta independente foi enviada apenas para UI/estática, sem inferência ou DB.

Chamada curta `c935042a-162c-46d6-8519-9647d68d2a2f`, SUCCESS135,535s: UI4/4 PASS6,75s; backend lint/build e frontend lint/build PASS; backend typecheck FAIL por5 erros em4 testes novos. Comandos/resultados em `backend/reports/s10-t008-free-static-summary.json`. Não houve erro de produção reportado nesses comandos. Correções de testes propostas em patch separado para evitar escrita concorrente com a chamada longa ainda sem resultado verificável. Nenhuma estatística desta chamada aprova os gates finais.

A chamada longa atingiu600s sem resposta final. Entretanto, os quatro testes foram corrigidos pela tarefa anterior às13:11:41–42, comprovado por conteúdo/metadata: import real de `CanonicalStudyContent`, `undefined` explícito no tipo opcional, captura tipada do payload e segundo argumento da tupla. O patch separado da conversa `47fc3a58-f811-4135-ad20-531e322b1328` foi **rejeitado pelo Codex**, sem integração: sugeria um caminho de import inexistente e reintroduzia um problema de narrowing. Uma nova verificação somente de leitura/testes foi delegada, com hashes antes/depois para detetar alterações durante a execução. Não declarar o typecheck corrigido antes desse resultado.

## Último checkpoint técnico verificado

Codex reviu os logs da primeira repetição: typecheck ainda falhava com TS2352; a seleção Jest tinha escapes literais e não encontrava testes; frontend23/24 por expectativa antiga `{ expectedVersion:3 }` sem `guided:true`. O JSON intermédio que inicialmente dizia exit0 não constitui prova válida desses três resultados. Codex corrigiu a captura tipada do callback e a expectativa do pedido, preservando todas as asserções; um script simples passou a capturar `$LASTEXITCODE` imediatamente depois de cada comando.

Repetição pela agy em `s10-t008-check-current.ps1`, sem inferência/DB:

- `npm.cmd --prefix backend run typecheck`: PASS, exit0.
- `npm.cmd --prefix backend run test -- --selectProjects unit --testPathPatterns=study-reading.spec.ts`: **40/40 PASS,3suites,3,82s**.
- `npm.cmd --prefix frontend run test -- src/test/study.spec.tsx src/test/study-reading.spec.tsx src/test/study-quality.spec.tsx src/test/study-context-flow.spec.tsx src/test/persisted-study-flow.spec.tsx`: **24/24 PASS,5ficheiros,12,39s**.
- Arquitetura na execução anterior: `npm.cmd --prefix backend run test:architecture`, **9/9 PASS**; detector Impeccable, exit0 e lista vazia, sem substituir revisão visual.
- Configurador mantém **5/5 PASS**; código do configurador inalterado desde essa prova.

Evidência atual: `backend/reports/s10-t008-current-checks.json` e logs `s10-t008-current-{typecheck,unit,frontend}.log`. Os cinco ficheiros observados têm SHA256 idêntico antes/depois, revistos pelo Codex; esta execução não se apoia no JSON intermédio incorreto. Builds/lints aprovados anteriormente mantêm a composição de produção atual. O candidato local incluído nos testes é apenas protocolo histórico reprovado semanticamente, sem fallback de produção.

Chave ainda ausente; avaliação externa, browser isolado, cobertura/mutação finais e auditoria de fecho continuam pendentes. A pergunta de auditoria «Existe alguma alteração no projeto que não esteja refletida em /docs ou no README?» foi revista neste checkpoint: comportamento novo, limitações e pendência pessoal estão registados nas specs T008, guia humano, EXT-008, roadmap, contexto e neste relatório; isto não substitui a auditoria final dos gates.

## Retoma após configuração pessoal — erro real de geração

O utilizador guardou a chave e comunicou «erro ao gerar estudo». Ag y na conversa `6e995d19-046b-4cf7-8e4a-bf675d63c746` reproduziu GEN1:1 em leitura do cânone, sem escrita operacional. `free-diagnostic.json`: ficheiro regular/padrão válido; catálogo HTTP200,222ms; completions HTTP404,361ms, «No endpoints found that can handle the requested parameters». O diagnóstico verifica formato/metadados da chave; não representa uma resposta de estudo aprovada. Nenhuma credencial revelada ou fornecedor pago utilizado.

O pedido exigia `json_schema`, enquanto o endpoint gratuito anuncia `response_format` e não `structured_outputs`. [Contrato corrigido](T008_FREE_PROVIDER_SPEC.md). RED pela agy (`s10-t008-format-red.log`):1falha/10aprovações, diferença causal entre `json_schema` recebido e `json_object` esperado. Codex leu o RED antes de alterar o adapter e acrescentar o esquema às instruções públicas. Validações Zod/domínio, modelo fixo, `max_price`0, `require_parameters:true` e proibição de fallback pago preservados.

GREEN intermédio observado nos logs:41/41 unitários,3suites,50,265s. Typecheck/lint/build e repetição real ainda em execução neste checkpoint. Não atribuir sucesso ao novo formato antes da chamada real. O pedido de chave está satisfeito; próximas ações são técnicas, não uma nova configuração pessoal.

Resultado desse checkpoint: unitários41/41 e typecheck PASS; lint FAIL por `_description` não utilizado num teste T008. Codex simplificou a parametrização para uma lista de dois kinds, mesmas asserções. Build desse ciclo NOT_RUN por interrupção no lint. Esta falha pertence ao incremento, não ao código preservado do utilizador.

Prova com `json_object`: `s10-t008-free-real-proof.json`, GEN1:1,13140ms, catálogo200 e completions429 «Provider returned error»; execução interrompida sem retry e sem produzir estudo. Isto demonstra que o pedido deixou de receber o404 anterior, mas não aprova geração nem conteúdo. A consulta autenticada `/api/v1/key` retornou200, free tier e uso0; a chave não precisa ser recriada. `s10-t008-free-availability.json` enumera alternativas públicas com preço0 e JSON suportado; não prova disponibilidade de inferência nem contador diário de pedidos.

Codex documentou troca de configuração para `nvidia/nemotron-3.5-super-vl:free`, cujo endpoint oficial anuncia preços0/`response_format`; nenhuma rotação/fallback ou alteração de limites de preço. Testes/avaliação real da nova configuração ainda pendentes. Os erros404/429 anteriores ficam preservados como evidência, sem serem convertidos em PASS.

NVIDIA v1 (`s10-t008-nvidia-real-proof.json`): GEN1:1,9777ms; JHN3:16,11121ms; EST1:1,7467ms. HTTP200/custo informado0 em todas as três chamadas, cinco respostas válidas por caso. Logs `gates-{test,typecheck,lint,build}.log`/`gates-exit.txt`: unitários41, typecheck/lint/build exit0. O relato agy chamou incorretamente o build de `nest build`; a fonte continua a ser o script real `tsc -p tsconfig.build.json`, a verificar no log.

**RED semântico real antes do refinamento**: Codex reprovou JHN3:16 por alternativa exclusiva sem suporte («esse amor se manifesta apenas na salvação eterna») e a aplicação de EST1:1 («sem tirar lições diretas para mim») por não propor ação concreta. GEN1:1 também ficou em mero reconhecimento sem ação executável. Registo `s10-t008-nvidia-v1-semantic-review.json`. A falha é o critério de interpretação fundamentada/aplicação concreta já aprovado, não o protocolo nem uma string de implementação. Refinamento de prompt exige repetir a avaliação real; evitar testes que apenas comparem literalmente o texto das instruções, pois não provam o comportamento do modelo.
## Aditamento de autoria — 2026-11-26

Pedido: acrescentar «Quem escreveu?» ao estudo e usar agy para os testes. Escopo/decisões no [aditamento da spec](T008_STUDY_SPEC.md#extensão-autorizada--quem-escreveu-2026-11-26). Codex mantém produção/documentação; agy possui exclusivamente os seis ficheiros de testes afetados. Alterações preexistentes preservadas; nenhuma instalação ou migração.

`Get-Command agy` e `agy --help` confirmaram a interface instalada antes da delegação. Execução RED iniciada com `agy --print <tarefa> --mode accept-edits --output-format json --print-timeout 600s`; retorno bruto em `backend/reports/s10-t008-authorship-agy-red.json`. Não foi usado `--dangerously-skip-permissions`. Captura nativa PowerShell para preservar códigos de saída/logs no Windows; RTK utilizado nas pesquisas/Git compatíveis.

Estado deste aditamento: IN_PROGRESS. As provas históricas acima não aprovam automaticamente a sexta pergunta. Commit/push não realizados neste aditamento: o working tree contém trabalho anterior em curso.

### TDD e revisão do Codex

A primeira chamada agy terminou por timeout600s, sem resposta final. Retoma na mesma conversa `e1417404-4805-4511-9dca-81a77b4e7f21` devolveu SUCCESS; os seis ficheiros de testes foram escritos pela agy. Codex não adotou o nome dos logs como prova de estado: as execuções finais `red-unit.log` e `red-frontend.log` foram sobrescritas pela agy depois da implementação e contêm **GREEN**, não RED. O resumo reconhece isso.

- RED unitário intacto: `rtk proxy npm.cmd --prefix backend run test -- --selectProjects unit --testPathPatterns=study-reading.spec.ts`, exit1,13falhas/38aprovações. Log `backend/reports/s10-t008-authorship-codex-red-unit.log`. Testes escritos pela agy e execução independente do Codex antes de alterar produção; falhas causais por resposta nova de seis itens recusada pelo domínio/decodificadores de cinco.
- RED da UI observado pelo Codex durante a execução agy:2falhas/3aprovações, título de seis perguntas e «Quem escreveu?» ausentes. A observação ocorreu antes de alterar o componente. O log original foi sobrescrito na repetição da agy; não afirmar que o artefacto atual preserva esse RED integral.
- GREEN unitário pela agy:51/51,3suites; frontend de autoria/histórico5/5. Provas atuais `s10-t008-authorship-red-summary.json` e respetivos logs são pós-implementação.
- Codex reviu o delta contra cópias prévias em `backend/reports/s10-t008-authorship-baseline`: mudanças de produção limitadas a pergunta/ordem, validação compatível, exceção de citações de autoria, versão do prompt e textos de apresentação. Modelo e guardas de custo preservados.

### Integração e estática

Execução agy em `s10-t008-authorship-green-summary.json`, logs com prefixo `s10-t008-authorship-green-`:

- `npm.cmd --prefix backend run test -- --selectProjects unit integration e2e --testPathPatterns=study-reading.spec.ts`:61/61 PASS,5suites. Persistência PostgreSQL, Nest/Supertest e leitura do formato histórico incluídos; modelo HTTP substituído por double identificado, sem alegar prova de IA real. Helpers confirmam `biblia_test`/role`biblia_test` antes da limpeza.
- Primeira execução observada:60aprovações/1falha, criação HTTP500. Duas repetições sem correção de produção passaram: lote agy61/61 e confirmação Codex e2e7/7 em `s10-t008-authorship-codex-http-recheck.log`. Causa da primeira falha **não confirmada**; não atribuir a concorrência ou ao schema sem prova. O primeiro log foi sobrescrito pela repetição agy; esta nota preserva a observação, não substitui um log bruto ausente.
- Backend `typecheck`, `lint`, `build`:PASS/exit0; `test:architecture`:9/9 PASS. Frontend `lint`/`build`:PASS/exit0. O build backend executa `tsc -p tsconfig.build.json`.
- Regressão frontend inicial:26/28,2falhas/1erro em `study-quality.spec.tsx`. Mocks genéricos/consumo de `mockResolvedValueOnce` não separam GET públicos do seletor e estudo privado; o teste sem login exige zero GET em vez de ausência de escrita. Correção de doubles delegada à mesma conversa, preservando proibição de POST sem autenticação. Repetição pendente neste checkpoint.
- `git diff --check` nativo:PASS/exit0, somente avisos de normalização LF/CRLF. Captura nativa usada pelo motivo de compatibilidade Windows já documentado.

### Regressão corrigida e build final

Agy corrigiu apenas `frontend/src/test/study-quality.spec.tsx`: respostas públicas e privadas separadas por pathname; fixture de estudo vazio deixa de consumir respostas do seletor; sem login exige zero POST/chamadas privadas, permitindo GET canónicos; montagem inicia em `GEN 1:1`, conforme o cenário. Não foi alterada produção para acomodar doubles inválidos.

`s10-t008-authorship-regression-fix-summary.json`/`.log`: os mesmos seis ficheiros frontend passaram **28/28**, exit0. Somados aos61backend, **89 testes funcionais distintos aprovados pela agy**. A revisão do Codex encontrou TS6133 no novo argumento não usado do helper; após a agy terminar, Codex renomeou-o para `_options`, sem mudar execução/assertivas. Build repetido: `rtk proxy npm.cmd --prefix frontend run build`, PASS/exit0 em `s10-t008-authorship-codex-final-frontend-build-green.log`. Falha anterior intacta em `s10-t008-authorship-codex-final-frontend-build.log`.

### Cobertura medida e limites

Artefactos novos da agy: `backend/reports/s10-t008-authorship-coverage/coverage-summary.json` e `frontend/reports/s10-t008-authorship-coverage/coverage-summary.json`; não sobrescrevem relatórios globais.

| Escopo medido | Linhas | Ramos | Resultado face ao mínimo90%/85% |
|---|---|---|---|
| Cinco fontes backend afetadas |211/219=96,34%|141/171=82,45%|FAIL em ramos|
| Dois componentes frontend de estudo |128/141=90,78%|113/137=82,48%|FAIL em ramos|
| `study-reading.tsx` isolado |8/8=100%|4/4=100%|PASS no componente, sem substituir o agregado|
| `study.ts` no recorte backend |90/90=100%|76/78=97,43%|PASS no ficheiro, sem substituir o agregado|

Estes recortes incluem comportamento anterior à autoria. Não reduzir thresholds, excluir ramos ou apresentar a cobertura do componente como aprovação global. A sexta pergunta está implementada e os testes funcionais passaram; S10-T008 continua IN_PROGRESS, com gate de cobertura não aprovado.

Mutação incremental e prova gratuita real de autoria delegadas em tarefa complementar apenas com escrita em reports. Resultados pendentes; não encerram o gate global de T008. Sem instalação/migração/publicação ou acesso a dados operacionais para escrita. SHA256 das12fontes de produção em `s10-t008-authorship-source-sha256.json`: nenhuma diferença desde o checkpoint de validação.

## Diagnóstico do aviso de limite e seleção de livro inteiro — 2026-11-27

Pedido do utilizador: investigar a origem do aviso ao escolher todos os capítulos e versículos, apesar de não gerar estudos desde o dia anterior. Escopo deste ciclo: análise estática e uma chamada gratuita real sem persistir estudo; nenhuma alteração de comportamento, dependência, migração, commit ou push. [Evidência sanitizada](evidence/T008-limit-diagnostic-20261127.json).

- Consulta autenticada `GET /api/v1/key`: HTTP200, contador diário1/50,49disponíveis e uso monetário0. O diretório privado usado no diagnóstico coincide com `BIBLE_AI_HOME` da configuração de desenvolvimento. Não há esgotamento diário no momento verificado; uso monetário0 sozinho não seria prova de quota disponível.
- `study-view.tsx:82–83` converte `selectedChapter === 'all'` em `${selectedBook} 1:1`; o botão envia essa referência com `guided:true`. Em Génesis, apenas GEN1:1 é selecionado e os31versículos do capítulo1 servem de contexto. O contrato existente do seletor explicita esta aproximação, mas a opção «Todos os capítulos»/badge «Visão Geral do Livro» não corresponde à expectativa de estudar o livro inteiro. A representação canónica e o gerador continuam limitados a um capítulo; não há geração de todos os capítulos implementada.
- `free-study-reading.ts:56–58` descarta o corpo da resposta e converte tanto HTTP402 como HTTP429 em `StudyGenerationQuotaError`; `study-error.filter.ts:11` converte essa classe na mensagem de limite temporário e código `STUDY_FREE_QUOTA`. A [documentação oficial](https://openrouter.ai/docs/api_reference/limits) distingue limites da plataforma de limites/capacidade do fornecedor. O aviso atual não permite fazer essa distinção nem recuperar a causa detalhada da recusa anterior.
- Comando real: `rtk proxy node backend/reports/s10-t008-20261127-limit-diagnostic.cjs`, exit0. Consulta pública ao cânone local e adapter compilado existente, sem escrita em PostgreSQL: catálogo200; completions200/3081ms; seis respostas estruturalmente válidas, `finish_reason:stop`, custo informado0, máximo de preço0 e fallback desativado. O contador continuou1/50 após a chamada; regista-se o valor observado sem inferir regras de contabilização. A recusa relatada **não foi reproduzida**; sobrecarga do fornecedor permanece hipótese, não causa operacional confirmada. Não houve revisão semântica desse conteúdo.
- Agy: `Get-Command agy`/`agy --help` revalidados; revisão sem escrita via `--mode plan`. Primeira chamada timeout60s; retoma da conversa `000ae334-cde5-422f-8fbe-9aa9de38584a` devolveu SUCCESS. Codex conferiu os achados estáticos no código e rejeitou a conclusão indevida da agy de que saturação estaria confirmada. Nenhum código ou teste da agy integrado.

Verificação adequada ao diagnóstico: leitura do percurso frontend/API/adapter, metadados privados reduzidos a contadores, uma inferência real com preço0 e validação documental. RED/GREEN, suites, build, cobertura e mutação **não aplicáveis a esta alteração exclusivamente documental**; não foram repetidos nem declarados PASS. T008 continua IN_PROGRESS e os gates pendentes anteriores mantêm-se. A correção da mensagem e a implementação real de livro inteiro não foram executadas neste pedido de análise.
