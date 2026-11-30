# S10-T005 — recuperação do fornecedor e testes adicionais

Seguimento diagnóstico2026-11-30: a [varredura por skills](AGY_SKILLS_AUDIT_REPORT.md) reproduziu perda de contexto após recusa de uma **nova criação** quando já existe um estudo aberto. A prova de revisão recusada deste relatório permanece válida; não cobre esse caminho distinto. AUD-008continua OPEN, sem alterar os resultados brutos anteriores.

Retoma2026-11-30 após «corrija e faca mais». Branch fix/study-provider-recovery, base f8a9bfd. Codex executa sozinho; sem agy/subagentes, instalações, pagamento ou publicação de serviço. [Plano e contrato anteriores ao código](PROVIDER_RECOVERY_SPEC.md). T005 continua IN_PROGRESS; integração Git não comprova fecho dos gates.

## Comportamento entregue

O adapter distingue indisponibilidade do fornecedor de limite da plataforma quando existem metadados estruturados suficientes, sem expor esses detalhes. Aceita um Retry-After seguro em429/503, bloqueia novas chamadas no mesmo processo durante esse prazo e só volta a contactar o serviço por uma ação explícita posterior. A instância configurada conserva a espera enquanto a chave é a mesma e relê o ficheiro privado a cada ação para respeitar rotação. Não há retry, fila, mudança de modelo ou fallback pago.

Criação de passagem/livro, revisão e perguntas conservam o erro específico até ao filtro HTTP:503/STUDY_PROVIDER_BUSY ou429/STUDY_FREE_QUOTA, header opcional de1–86400segundos. Os dois clientes frontend apresentam o prazo validado. RespostasHTTP200com erro no topo ou no primeiro choice são recusadas antes de persistir conteúdo; choice.error=null continua compatível com sucesso. Modelo fixo Baidu e limites de preço0 mantidos. [Contrato público](../../integrations/api-contracts.md), [guia](../../operations/USER_ACTIONS.md).

## TDD e verificações dirigidas

Artefactos brutos em backend/reports e frontend/reports, ignorados pelo Git; nenhuma mensagem privada do fornecedor é publicada.

| Critério | RED | GREEN/comando real |
|---|---|---|
| Classificação, espera, expiração e corpos interrompidos |7FAIL/7PASS/16SKIP,4,711s; provider-recovery-red.log |30PASS,3,859s; provider-recovery-green.log |
| Preservar erro na aplicação, incluindo pergunta |3FAIL/19PASS,3,36s; provider-application-red.log |Incluído nas102regressões abaixo |
| HTTP/PG/sessão/ausência de estudo parcial |2FAIL/7SKIP,7,432s; provider-http-red.log |Incluído nas102regressões abaixo |
| Compatibilidade choice.error=null e espera no catálogo |2FAIL/32SKIP,4,187s; provider-compatibility-red.log |Incluído nas102regressões abaixo |
| Clientes apresentam prazo sem repetir envio |2FAIL/26PASS,4,16s; provider-client-red.log |28PASS,3,95s; provider-client-green.log |

Backend afetado: `npm.cmd run test -- --selectProjects unit e2e --testPathPatterns='free-study-reading|provider-recovery|study-questions|study-reading'`,102testes/7suites PASS22,604s, provider-recovery-affected-final.log. PostgreSQL real biblia_test/biblia_test, alvo conferido;10migraçõesapp e1ai aplicadas. Doubles HTTP são identificados e provam protocolo/classificação, não capacidade/semântica de IA.

Backend typecheck/build/lint e9verificações de arquitetura PASS. A primeira typecheck encontrou atribuição undefined com exactOptionalPropertyTypes; corrigido o tipo interno da espera e repetidas as verificações, sem esconder a tentativa falhada. Frontend build/lint PASS, zero erros/seis avisos existentes; tooling14PASS.

Frontend:30testes de transporte e cobertura do helper novo100%linhas(6/6),100%ramos(17/17),2/2funções; provider-boundary-green.log e reports/provider-delay-coverage. A revisão dos sobreviventes de mutação revelou ausência de exemplos +2/2e1/0x10 e Retry-After num500; acrescentados quatro testes de contrato sem alterar fonte:34PASS/6,86s, provider-mutation-regression.log.

## Gates globais e mutação

Cobertura frontend posterior à alteração dos clientes: `npm.cmd run test:coverage`,433testes/57ficheiros PASS392,72s;40fontes,1114/1121linhas=99,37%,1107/1158ramos=95,59%,funções98,86%,statements98,22%. provider-recovery-coverage-final.log. As seis adições posteriores são testes de limites/regressões, com fonte de produção idêntica e34casos dirigidos PASS; não atribuir ao global433 os testes acrescentados depois. Uma execução anterior425testes usava fonte anterior e não aprova a mudança.

Mutação dirigida do helper: `node node_modules/@stryker-mutator/core/bin/stryker.js run stryker.provider-recovery.config.cjs`, perfil sem cache e operadores/checker existentes; todos os39mutantes instrumentados. Primeira execução28Killed/4Survived/7CompileError, zeroNoCoverage/RuntimeError, score bruto28/32=87,5%,6m26s. Reinstrumentação independente confirmou texto/inventário/assinaturas e score estritamente>85, audit.json local. Relatório inicial preservado em reports/mutation/provider-recovery-initial. Mutantes sobreviventes motivaram os quatro testes adicionais; nova execução registada separadamente. Não há exclusões novas no gate global nem equivalência declarada para evitar testes.

Segunda mutação dirigida:39mutantes,31Killed/1Timeout/7CompileError, zeroSurvived/NoCoverage/RuntimeError; score bruto32/32=100%,6m53s. Reinstrumentação independente PASS, fonteSHA256 3b181473c77d66cb2b4fe35afb8774af0cdde1baae1060e08e1088e77314c157, relatórioSHA256 31bfce9aed5fadadbdefe47f9b60f80106249465e65e4f76ba1397fa956b0f7b. O timeout id19 substitui toda a condição de validação numérica da linha6 por false, fazendo a função devolver undefined; os contratos de30segundos/limites detetam esse comportamento. Mantido como Timeout no bruto e no cálculo prescrito, sem o reclassificar como Killed nem alegar um timeout funcional do produto. Os quatro sobreviventes iniciais foram eliminados pelos novos contratos, sem exclusões/alteração de fonte.

Backend global: `npm.cmd run test:coverage`,137suites/2746testes,1492,582s, exit1:2709PASS/37FAIL em quatro suites. Cobertura medida2885linhas,2876cobertas=99,68%;2227ramos,2134cobertos=95,82%; funções99,48%,statements98,83%. Os limiares de cobertura foram atingidos, mas o comando é FAIL. Falhas: Query read timeout em1SA/2TI no teste integral dos66livros, timeout de hooks/transações nas suites study/study-authorship e leitura de workspace em release-workspace. Mensagens process.exit do exit-guard são ruído esperado do wrapper do Jest, não uma suite falhada. Execução coincidiu com a mutação frontend; carga concorrente é hipótese ambiental, não causa declarada como provada. Não aumentar timeouts nem excluir testes para obter aprovação. Repetição integral dessas quatro suites sem mutação concorrente em curso.

Repetição das quatro suites: `npm.cmd run test -- --selectProjects acceptance e2e integration --testPathPatterns='book-study-corpus|test/e2e/study.spec.ts|study-authorship|release-workspace'`,4suites/106testes PASS218,692s, provider-recovery-global-recheck.log. Os66livros foram executados de novo, sem mutação concorrente, sem alterar produção/testes/timeouts. As37falhas iniciais estão resolvidas nesta repetição. Os137ficheiros/2746casos têm resultado positivo nesta fonte ao combinar a regressão inicial e a repetição integral das quatro suites; o comando global inicial conserva exit1 e a sua cobertura não é apresentada como uma nova execução global exit0.

Arranque/configurador: `npm.cmd run test:dev`,10PASS; `npm.cmd run test:study-setup`,5PASS. Lint frontend repetido após as últimas adições de testes: PASS/zero erros/seis avisos anteriores. Mutação global atual frontend/backend permanece separada; relatório dirigido de um helper não a substitui. CI de hashes anteriores não aprova as fontes modificadas.

## Diagnóstico real e limites

GET metadados da chave200 às13:15:40UTC:2/50pedidos diários usados,48restantes, usage/usage_daily0; não comprova capacidade por minuto nem a causa dos429passados. Uma tentativa diagnósticaGEN1:1 com a fonte anterior passou200/custo0; catálogo200 e nenhum Retry-After. Script baseline guardou o texto real para revisão. Não prometer que o tratamento de erro resolve capacidade externa. [Documentação primária consultada](https://openrouter.ai/docs/api_reference/errors-and-debugging), [limites](https://openrouter.ai/docs/api_reference/limits).

Orçamento da retoma cumprido: seis inferências exclusivamente gratuitas, uma diagnóstica e cinco pelo Chrome, todasHTTP200/custo0, sem repetição por caso. Simulações identificadas de429não contam como inferência real. Google pessoal continua adiado, sem novo pedido.

## Aceitação Chrome e revisão dos artefactos

Chrome158.0.8127.38 instalado, API32123/Vite5174 próprios, produção compilada e PostgreSQL isolado.15checks brutos:13PASS e2FAIL de instrumentação preservados. Primeiro, referência digitada GEN1:1 sem espaço recebeu400correto; corrigido para GEN 1:1, sem chamada externa consumida. Segundo, seletor details também selecionava o details ancestral e37summaries; corrigida a seleção do summary específico após abrir o texto integral, sem nova geração. Os dois percursos repetidos passaram; nenhum defeito do produto foi ocultado ou convertido em PASS no bruto.

| Percurso | Resultado verificado |
|---|---|
| Cadastro e desktop |201/conta técnica,1366px sem overflow |
| Espera controlada5s |503/STUDY_PROVIDER_BUSY/Retry-After5 visíveis; segundo clique bloqueado localmente sem GET/POST; nenhum pedido automático após expirar; metadados privados ausentes |
| GEN 1:1 real |201/versão1/seis respostas;31versículos de contexto idênticos ao cânone; reabertura200 e375px/desktop PASS |
| JUD real |201/versão1/seis respostas,1capítulo/25versículos |
| Revisão recusada controlada |503; estudo/contexto/JSONB da versão1 preservados; nenhum retry |
| Revisão JUD real |201/versão2/seis respostas; versão1 permanece idêntica após leitura |
| Pergunta recusada controlada |503/Retry-After5; rascunho e contexto da versão2 conservados |
| NUM real |201/versão1/seis respostas,36capítulos/1288versículos até36:13, texto integral igual ao corpus admitido |
| Pergunta real sobre NUM36:13 |201/basis scripture; texto da citação canónica exato; estudo/versão/JSONB inalterados |
| Texto e cache móvel |Capítulo36/versículo13 consultáveis; resposta permanece ao fechar/reabrir painel e alternar375/1366px; sem nova inferência/overflow |
| Segurança entre contas |Logout limpa pergunta; outra conta recebe404para leitura/revisão/pergunta, sem chamar fornecedor; proprietário volta a entrar200 e recupera estudo200 |
| Invariantes finais |Zero pageErrors; cincoPOSTreais200/custo0/preço máximo0; trêsPOSTtécnicos identificados; CLOSED/exit0 |

As três recusas controladas são doubles de transporte identificados no mesmo percurso API/PG/UI, não falhas reais do fornecedor nesta fase. A consulta autenticada da chave não esgotada, a linha de base e os cinco sucessos atuais não permitem atribuir retroativamente a causa dos429da execução anterior nem garantir capacidade futura.

Conferência adicional, sem rede/DB/inferência: comparação profunda de todos os capítulos/versículos dos documentos JUDv1/JUDv2/NUM e do contexto GEN1 com readCanonSnapshot admitido: EXACT. As capturas de prazo, contexto móvel e resposta móvel foram inspecionadas. Revisão manual de GEN/JUDv1/JUDv2/NUM e da resposta36:13: temas e contexto correspondem ao livro, autoria tradicional é identificada, aplicação é reflexão pessoal e plano NUM cobre1–36. Limite de precisão observado: a lista de referências da resposta humanidade em NUM não aponta isoladamente a cada afirmação — a oração por Miriã/confissão aparecem em12:13/21:7 no contexto integral, enquanto a lista inclui12:1/21:5. Não certificar suporte de cada frase apenas pela existência das citações nem anunciar garantia semântica global. O texto integral permanece disponível para conferência; este incremento não modifica prompts ou respostas históricas para esconder a limitação.

Artefactos ignorados: reports/provider-recovery-browser-20261130, baseline/diagnóstico e logs. [Manifesto sanitizado](evidence/PROVIDER_RECOVERY_20261130.json) conserva resultados, dez fontes comSHA256normalizado, dez digests de artefactos, contagens/cobertura/inventário de mutação e verificação canónica. Não contém contas, palavras-passe, tokens, chave ou raw privado.

## Preservação, gates e entrega

Commits técnicos por área: backend c9c1809 (`fix(study): classify provider limits and honor recovery delays`); frontend 8aa6217 (`fix(ui): show validated provider recovery delays`). Documentação/manifesto seguem em commit próprio na mesma branch, para integração por avanço normal da main autorizada pelo utilizador.

Chrome/API/Vite próprios encerrados com exit0; portas5174/32123livres. Contentor de teste devolvido ao estado parado inicial. Aplicação5173/PID17320preservada e3000continua disponível; o watcher da API trocou o PID durante o ciclo de alterações/build, sem encerrar manualmente o serviço do utilizador. Stashes/dados/segredos/serviços alheios preservados.

Gates desta correção: plano/contrato e TDD PASS; estática/build/arquitetura PASS; HTTP/PG/migrações e percursos nativos PASS; regressão completa com as quatro suites repetidas PASS agregado, mantendo o FAIL inicial explícito; cobertura supera90%/85%. Mutação dirigida PASS, mas mutação global atual/CI/auditorias de encerramento continuam PENDING. Avaliação localT004 e fechoT007–T011 não são aprovados por estes testes. S10-T005 permanece IN_PROGRESS. Integração/commit/push normal autorizados, sem DONE presumido.

Pergunta de auditoria: **Existe alguma alteração no projeto que não esteja refletida em /docs ou no README?** Contrato/guia/spec/estado/testes/limitações desta retoma sincronizados; auditoria dirigida final registada antes do commit. Rastreio sinalizou uma fixture antiga com formato de chave, já presente em HEAD; comparação privada confirmou que não é a chave configurada. Mantida e identificada como fixture revista, sem publicar o valor nem alegar zero correspondências brutas.

Auditoria dirigida:27ficheiros,9Markdown/115links locais, nenhum destino em falta e nenhuma credencial nova encontrada; a única fixture preexistente sinalizada foi revista como descrito acima. git diff--check repetido após retirar uma linha vazia final de documentação. Sem alteração de dependências, corpus, chave, modelo ou infraestrutura de produção.
