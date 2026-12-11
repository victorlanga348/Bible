# S10-T013 — revisão integral do frontend

Estado: IN_PROGRESS após retoma explícita do utilizador e libertação de memória. Pedido explícito de2026-12-02: analisar e corrigir todo o frontend, incluindo skills da agy e navegador. Esta autorização retoma a colaboração agy antes suspensa. T012 e alterações locais preexistentes ficam preservadas; este incremento não certifica os seus gates.

## Escopo e decisões antes de implementação

Refinar a identidade editorial existente e os percursos Bíblia, Estudo, Assistente, Fontes, estudos guardados, painel contextual e conta. Português coerente com o uso moçambicano (`pt-MZ`, tratamento por tu), sem alterar o texto bíblico admitido, citações originais, atribuições/licenças ou contratos HTTP. Remover jargão de implementação e promessas de auditoria da leitura principal; conservar proveniência verificável através de divulgação progressiva. Reduzir instruções repetidas e manter avisos necessários junto da ação pertinente.

Plano: inventariar/reproduzir problemas; obter revisão agy sem escrita com skills locais; fixar critérios e testes de comportamento antes das correções; corrigir texto, hierarquia e reflow; verificar no Chrome os cinco percursos e estados em320/390/768/1024/1440px, temas claro/escuro, teclado e ecrã de altura curta; executar regressão, cobertura, build/lint, mutação pertinente e revisão documental.

Alternativa de substituição visual integral rejeitada: aumentaria o risco de regressão sem servir o pedido de finalizar a aplicação existente. A simplificação progressiva preserva funcionalidades e rastreabilidade, mas exige verificar que os detalhes continuam acessíveis. Conteúdo original em inglês conserva idioma próprio e identificação; não traduzir fontes automaticamente nem fabricar informação histórica.

Codex implementa e revê. Agy recebe apenas revisão de código permitida, sem escrita, segredos, instalações, serviços externos ou outros agentes; saída tratada como proposta. Não há novas dependências, mudanças backend, inferências pagas ou publicação neste escopo. Serviços pessoais existentes preservados. RTK usado quando compatível; PowerShell para leitura UTF-8/descoberta e Node para automação Chrome e artefactos sem filtragem.

## Critérios verificáveis

- Navegação com nomes claros e portugueses; interface sem Workspace/CAS/NestJS/SHA na leitura principal.
- Conteúdo e licenças originais preservados; detalhes de proveniência continuam consultáveis.
- Leitura com espaço suficiente em1024px; painel auxiliar não compete com o texto ao abrir a aplicação.
- Sem transbordo horizontal nos cinco percursos a320–1440px; seletores, ações e diálogo acessíveis também em altura curta.
- Controlos com nomes acessíveis, estado selecionado e alvos de toque adequados; pesquisa de fontes com rótulo independente do placeholder.
- Assistente com orientação breve, envio/cancelamento/anexo preservados, sem contador de bytes permanente nem botões redundantes.
- Erros de leitura explicam recuperação; preferências de tamanho em português, sem códigos SM/MD/LG/XL expostos.
- Testes e limitações relatados como PASS/FAIL/BLOCKED/NOT_RUN, sem converter doubles de HTTP em integração real.

## Análise e correções

Agy devolveu `SUCCESS`,156,206s, revisão sem escrita com12grupos de achados, lendo efetivamente `design-auditor`, `ux-writing-skill` e `frontend-design` em `~/.gemini/config/skills`. Parecer bruto local: `reports/agy-frontend-review-20261202.json`; versão legível `.txt`. A primeira tentativa perdeu a saída na interrupção do servidor; não é usada como prova. Codex reviu as propostas e implementou as correções, sem ficheiros escritos pela agy.

| Área | Resultado implementado |
|---|---|
| Português e navegação | `pt-MZ`, tratamento por tu, datas locais, Bíblia/Estudar/Assistente/Fontes históricas/Meus estudos; guardar/eliminar em vez de salvar/excluir |
| Jargão e excesso de texto | Retirados CAS, Workspace, termos de backend e contadores permanentes de bytes; instruções e confirmações encurtadas; botões duplicados e rodapé repetitivo removidos |
| Identidade | Mantida a paleta editorial e a tipografia aprovada; livro/conversa/ferramentas substituem Ω e os ícones Sparkles repetidos |
| Leitura e hierarquia | Painel complementar fechado ao iniciar, navegação desktop mais estreita, fontes e hashes por expansão, detalhes de IA recolhidos |
| Referência manual | Campo preservado durante digitação e carregamento inicial; referências reconhecidas sincronizam livro/capítulo/versículo sem reescrever o texto. Ao usar um seletor, volta à seleção assistida; intervalo aberto pelo leitor preservado. RED/GREEN da retoma abaixo |
| Reflow e toque | Altura dinâmica, seletores em grelha, ações/elementos flexíveis, diálogos com quebra de hashes e fecho44px, tamanhos de botão44/48/52px, campos16px em toque |
| Acessibilidade | Rótulos independentes de placeholder, tamanhos de leitura em português, seleção dos separadores, menu com estado expandido, versos com botão nativo, foco e teclado preservados |
| Conta e erros | Acesso direto à conta nas páginas privadas vazias, retorno de foco, conta ligada sem repetir Google, erro de leitura com tokens de contraste e recuperação explícita |

As declarações originais de direitos, limites, citações e atribuições permanecem integrais. Não se traduziu nem se afirmou ter traduzido o corpus inglês. A disponibilidade das fontes conserva três estados distintos: disponível/restrita/ausente. A instrução operacional de configurar o serviço aparece apenas no estado real `STUDY_SETUP_REQUIRED`, onde ajuda a resolver a indisponibilidade, e não no percurso habitual.

## Evidências e gates

- RED inicial: `npm.cmd run test -- src/test/app-navigation.spec.tsx src/test/sources-quality.spec.tsx src/test/reader-quality.spec.tsx src/test/bible-chat.spec.tsx`,4falhas esperadas/34PASS, `reports/frontend-t013-red.log`.
- RED da digitação: `npm.cmd run test -- src/test/study-selector.spec.tsx`,1falha esperada/6PASS, `reports/frontend-t013-reference-red.log`.
- RED de acesso direto: `PLAYWRIGHT_CHANNEL=chrome npm.cmd run test:e2e -- e2e/frontend-refinement.spec.ts --grep directly --workers 1`,2falhas esperadas por ausência do botão. A tentativa anterior falhou no import JSON do harness; não conta como RED.
- GREEN dirigido: seis ficheiros/55PASS, `reports/frontend-t013-green-final.log`. Testes existentes adaptados aos novos rótulos, mantendo verificações de pedidos HTTP, versões/CAS, fronteiras UTF-8, cancelamento e conteúdo original.
- Chrome158:8percursos PASS, desktop/Pixel5 emulado, matriz de cinco páginas×cinco larguras×dois temas por projeto, altura500px em768px; conta/foco/teclado/fontes e conversas longas com anexo preservado. `reports/frontend-t013-browser-final.log`. Doubles HTTP identificados, sem inferência/persistência reais atribuídas a estes testes.
- Leitura pública pela aplicação/API já existentes:25capturas e medições de320/390/768/1024/1440px, zero transbordos/erros JavaScript (`reports/frontend-review-20261202/after/report.json`). Tentativas iniciais do harness foram bloqueadas pela abertura automática do diálogo ao redimensionar; ficaram registadas sem aprovação fictícia de capturas anteriores às correções.
- Detector Impeccable executado uma vez sobre features/shared UI/CSS/HTML: dois avisos `overused-font` para Inter; nenhum outro achado devolvido. São avisos estéticos contra uma escolha expressa da S09, não motivo para substituir a identidade aprovada. `reports/frontend-t013-detector.json`.

Build/typecheck, regressão/cobertura finais, lint/tooling, mutação e revisão documental estão em fecho. As execuções globais intermédias com rótulos antigos, CSS anterior ao último build e timeouts sob concorrência ficam preservadas como FAIL; não autorizam aumentar limites ou retirar testes. Gates de backend, persistência, modelos e avaliação semântica não são repetidos por fontes inalteradas; os respetivos resultados históricos não certificam este incremento. Sem DONE global enquanto houver gates obrigatórios pendentes.

Limites: testes de viewport/toque emulado não comprovam dispositivo físico iOS/Android; inferência externa e login Google pessoal não foram repetidos nesta revisão de interface. A última alteração semântica do botão de versículo e a atualização dos nomes do menu exigem a validação final registada abaixo.

Validação com pouca memória: Windows reportou410320KiB livres de8165168KiB. O build mais recente completou typecheck e2170módulos, com bundle emitido e `built in 1m 12s`; avisos de duração dos plugins foram convertidos em NativeCommandError pela redireção PowerShell, pelo que o código1 do wrapper não é apresentado como código nativo comprovado do Vite. A execução de cobertura com JSON em curso deixou de ser certificadora após novas regressões necessárias do seletor e está a ser substituída por validação serial. A cópia de validação usa `<PRIVATE_RUNTIME_DIR>/validation/frontend-t013-20261202`, fontes/configurações públicas e dependências já instaladas, sem `.env`/credenciais. O marcador `.git` deste diretório serve apenas para localizar a raiz no teste de CSS; não se apresenta a cópia como checkout Git. O script novo `test:mutation:serial` conserva todo o inventário e limiares globais com concorrência1, sem instalar dependências ou reduzir escopo.

## Pendências que impedem a versão final

1. Obter resultado executável dos dois testes adicionais de `study-selector.spec.tsx`. Tentativa com padrão composto terminou1 sem resultado verificável dos casos; repetição nativa com `--testNamePattern preserves` foi iniciada para eliminar ambiguidades do wrapper. Não converter ausência de resultado em RED nem avançar para GREEN presumido.
2. Depois do RED observado, preservar `initialReference` durante o carregamento inicial; ao digitar uma referência reconhecida, sincronizar livro/capítulo/versículo conservando o valor digitado. Ao usar um seletor, voltar à seleção assistida. São correções pendentes, não funcionalidades entregues nesta revisão.
3. Executar build/typecheck, regressão/cobertura globais e verificações nativas sobre as fontes finais, em sequência. As execuções intermédias FAIL/abortadas ficam preservadas. Não aumentar timeouts, retirar casos ou atribuir as métricas históricas à revisão final.
4. Executar `npm.cmd run test:mutation:serial` e o verificador global existente; ainda NOT_RUN, sem score ou PASS. A limitação de recursos não dispensa o gate.
5. Concluir lint/tooling e auditoria documental/diff final. Revisão técnica não autoriza DONE por haver melhoria visual ou por o build intermédio ter emitido ficheiros.

A execução antiga de cobertura foi encerrada apenas após identificar a árvore própria pelo argumento único `reports/t013-final-tests.json`; processos pessoais/dev/API foram preservados. A tentativa de cópia de dependências terminou1 sem comprovativo de conclusão integral; diretório parcial preservado, sem reinstalação nem claim de ambiente validado. Aguardar disponibilidade suficiente da máquina para obter resultados verificáveis, mantendo o pedido de libertar memória já apresentado ao utilizador. Nenhum commit, push ou publicação foi feito neste incremento.

Diagnóstico confirmado da repetição nativa: código1, zero casos executados, `vitest-pool: Failed to start forks worker` / `Timeout waiting for worker to respond`,62,07s após o arranque do runner (`reports/frontend-t013-reference-final-red.log`). A alternativa com o mesmo Vitest/casos/asserções e `--pool threads --maxWorkers 1` também terminou1, zero casos, `Failed to start threads worker` / `Timeout waiting for worker to respond`,61,26s (`reports/frontend-t013-reference-threads-red.log`). São falhas de ambiente, não RED funcional. Nenhum timeout, limiar ou teste foi removido/relaxado para obter aprovação. As duas execuções terminaram; não há uma validação final em curso a apresentar como futura garantia de PASS. Retomar quando a máquina permitir iniciar o worker, usando primeiro os testes adicionais do seletor.

**Existe alguma alteração no projeto que não esteja refletida em /docs ou no README?** As alterações deste incremento, o script serial, as limitações e as correções ainda pendentes estão descritos aqui e no README frontend. O encerramento documental global permanece pendente dos resultados finais; este registo não declara a versão pronta.

## Retoma após libertação de memória — 2026-12-02

O utilizador confirmou a libertação e autorizou continuar. Windows reportou1426076KiB livres de8165168KiB; não se retomaram PIDs históricos. O registo BLOCKED acima preserva a execução anterior, não o estado atual.

`npm.cmd run test -- src/test/study-selector.spec.tsx --maxWorkers 1 --testNamePattern preserves`: RED funcional finalmente observado,2FAIL/6SKIPPED,7,02s. Livro esperadoEXO/recebidoGEN; intervalo esperadoGEN1:1–3/recebidoGEN1:1–31. Prova: `reports/frontend-t013-resumed-selector-red.log`.

Correção mínima: preservar a referência inicial enquanto o capítulo carrega e sincronizar seletores apenas quando o texto corresponder ao padrão reconhecido, conservando entradas parciais e espaços digitados. Mudanças por seletores retomam a composição assistida existente. Nenhum contrato HTTP ou conteúdo bíblico alterado.

`npm.cmd run test -- src/test/study-selector.spec.tsx --maxWorkers 1`: GREEN,8PASS/zero falhas,6,69s, `reports/frontend-t013-resumed-selector-green.log`. Os pontos1–2 da lista histórica de pendências foram resolvidos; regressão/cobertura, build, navegador e mutação finais continuam em validação serial.

Regressão global da retoma:469PASS/58ficheiros, cobertura99,06%linhas/95,93%ramos (`reports/frontend-t013-resumed-coverage.log`, JSON em `frontend/reports/t013-resumed-tests.json`). O build subsequente completou com código nativo0 e bundle em3,04s (`reports/frontend-t013-resumed-build.log`).

Verificação tátil adicional: RED mediu campos de13,2/14/13,2px apesar da intenção de16px. A regra dentro da camada base perdia para utilidades de componente; regra tátil específica passou para fora da camada, com largura mínima44px para botões. O primeiro GREEN dirigido teve79PASS/1falha de harness: mediu botões de largura desktop ocultos no telemóvel como0px. Corrigida a recolha para medir os cinco controlos visíveis, sem ignorar controlos pequenos visíveis. Fonte do conteúdo e licenças inalteradas.

Retorno de foco da conta: RED provou foco perdido quando a ação de entrada desaparece após autenticar. Correção procura o controlo atual e, quando já não existe, foca a área principal acessível. O GREEN dirigido final teve120PASS/7ficheiros, incluindo Chrome nativo, reabertura do estudo após GET falhado, navegação a partir das ferramentas e contrato legado de perguntas sem repetição automática (`reports/frontend-t013-directed-final.log`, `frontend/reports/t013-directed-final.json`). Não se removeu código próprio do inventário de mutação para contornar falta de cobertura.

Preparação da mutação serial: preservar inventário/limiares/checker TypeScript/runner Vitest globais. O esquema instalado permite `symlinkNodeModules:false`; será usado apenas no perfil serial local, mantendo o sandbox sob o frontend para resolução normal pelos diretórios ascendentes. `cleanTempDir:false` preservará o sandbox como evidência. Esta escolha evita a repetição do incidente real de limpeza/junction registado em T012, sem mutar fontes no lugar nem limpar diretórios do utilizador. Configuração global e política da CI permanecem iguais; o verificador global reconstitui todo o inventário a partir das fontes correntes.

Vistoria dos controlos de leitura: regressão global474PASS,100%linhas/95,93%ramos. Antes de fechar, RED adicional confirmou falta de fecho desktop das ferramentas e sobreposição da saída do modo de leitura em320px: fundo do botão49,97px/60px sobre seletor a24px, nos dois projetos Chrome. Plano mínimo: manter um único controlo Abrir/Fechar no desktop, conservando foco e acesso durante a rolagem; colocar a saída da leitura no fluxo do cabeçalho para reservar a própria altura. Unificar rótulos visíveis e acessíveis do modo de leitura. Fontes: `reports/frontend-t013-tools-red.log`, `reports/frontend-t013-reading-mode-red.log`. Sem alterações de domínio ou chamadas de IA.

GREEN dos controlos:33PASS em navegação/shell/preferências; build/typecheck código0 (`frontend-t013-tools-green.log`, `frontend-t013-reading-build.log` em `reports/`). Chrome final10PASS/2,1min, desktop e Pixel5 emulado; sem sobreposição da saída em320px e Abrir/Fechar ferramentas com foco preservado (`reports/frontend-t013-reading-browser.log`). A cobertura simultânea teve timeouts de medições Chrome sob pressão de memória; será repetida isoladamente, sem relaxar limites.

O perfil serial local guarda incremental oficial em `reports/mutation/global/incremental-serial.json` para permitir retoma auditável. A primeira análise não tem seed; não se copiaram resultados históricos nem se atribuiu reutilização presumida. Scope/checker/operadores/limiares globais mantidos; apenas Stryker decide eventual reutilização em nova execução, e o verificador global continua obrigatório.

Último achado11da revisão agy confirmado: estudo com `reading` repete os mesmos versículos no cabeçalho e no contexto expansível. Critério: conservar a passagem no contexto e nas bases bíblicas de cada resposta, com atribuição/licença integrais; não repetir o texto no cabeçalho quando existir `reading`. Estudos antigos sem essa estrutura continuam a apresentar a passagem no cabeçalho. Aplicar com RED antes da condição mínima; nenhuma remoção ou tradução de conteúdo original.
