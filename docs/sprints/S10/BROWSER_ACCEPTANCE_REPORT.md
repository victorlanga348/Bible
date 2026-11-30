# S10-T005 — aceitação no navegador após integração

Pedido2026-11-30: o utilizador deu acesso ao navegador e pediu que Codex execute os testes de aceitação. Chrome instalado/Playwright existente são usados porque a sessão não expõe controlo direto de abas. Sem agy, dependências novas ou alterações de dados pessoais.

## Plano e critérios antes da execução

Aplicação atual, Vite5174/API32123 próprios e PostgreSQL isolado biblia_test/biblia_test55433. Confirmar identidade antes de preparar dados, usar corpus/licenças admitidos e contas técnicas distintas. Preservar aplicação do utilizador em5173/3000, serviços alheios e credenciais privadas. Artefactos sanitizados em reports, fora do Git.

Executar cadastro/login/logout/isolamento; seletor66livros e leitura real; estudo de passagem, livro curto e livro longo; seis respostas/autoria; perguntas com citações; notas/favoritos/reabertura; fontes e layouts desktop/mobile. Verificar semântica das respostas concretas separadamente da integração HTTP. Não usar replay/double como geração real. No máximo cinco pedidos externos de IA exclusivamente gratuita planeados: passagem GEN1:1, livro JUD, livro NUM, pergunta NUM36:13 e revisão explícita de um estudo. Uma tentativa por caso, sem retry/fallback pago; fornecedor indisponível/quota é BLOCKED nesse caso, sem impedir verificações independentes.

O ensaio local de conversas/IA tem modelos/índice/budget próprios e não é certificado pela geração remota de estudos. Conta Google pessoal continua adiada. Cobertura/mutação são gates separados e não se concluem por uma visita ao navegador.

Harness: atualizar o teste real antigo de cinco para seis perguntas conforme os contratos T008/T010, sem mudar comportamento de produção. Testes de navegador e relatório ficam na branch test/browser-acceptance-20261130 para revisão; não marcar a sprint DONE por antecipação.

Fonte validada das duas correções:75e4e163941580aa6844a26cc317b4eaf92dbfcd; ajuste do contrato do teste real em4c096fa. Integração normal na main abrangida pela autorização de entrega anterior; publicação não representa encerramento dos gates pendentes.

## Resultados

Aceitação de navegador executada com resultados parciais; sem DONE técnico. Chrome158.0.8127.38, desktop1366×900/mobile375×812, aplicação real/API Nest/PostgreSQL de teste e corpus66livros/1189capítulos/31102versículos. Migração inicial bloqueada transitoriamente por PostgreSQL ainda a arrancar; depois de pg_isready, as10migrações app e1ai existentes passaram. Falha de infraestrutura não é RED funcional.

| Percurso | Resultado | Evidência/limite |
|---|---|---|
| Leitor,66livros e seletor de livro inteiro | PASS | Chrome real; versículos desativados/apenas uma opção quando todos os capítulos estão selecionados; zero overflow |
| Cadastro, login, palavra-passe incorreta, logout/reentrada | PASS | Cadastro201/login200/rejeição401; após reload a sessão em memória termina conforme contrato; login recupera estudos |
| Isolamento entre contas | PASS | Segunda conta não vê estudos da primeira; GET de estudo alheio404; reentrada recupera histórico original |
| Notas, favoritos e CAS | PASS | Notas/favoritos reaparecem ao remontar; edição concorrente real200 provoca409 no rascunho antigo; texto preservado, recarga e gravação200/r+2 |
| Fontes, citações e fecho de diálogo móvel | PASS | Catálogo/excertos admitidos reais, quote visível e fecho em desktop/mobile |
| Autoria NUM/HEB/PSA e leitura JUD/NUM | PASS | Moisés tradicional, Hebreus desconhecido, Salmos coletivo; NUM36/1288 e JUD1/25 reais; estudos técnicos identificados para isolar UI, sem os apresentar como geração |
| Pergunta real NUM36:13 | PASS | API201/fornecedor200/custo0; resposta direta sobre campos de Moabe/Jordão de Jericó e única citação canónica exata; documento/versão intactos |
| Geração real do livro JUD | PASS | API201/fornecedor200/custo0; seis respostas/plano,1capítulo25versículos; amostra revista contra o texto fornecido e atribuição tradicional curada |
| Geração real GEN1:1 | BLOCKED | Uma tentativa, API/fornecedor429; mensagem de limite apresentada; nenhum estudo criado |
| Geração real do livro NUM | BLOCKED | Uma tentativa, API/fornecedor429; leitura de fixture integral não substitui esta prova |
| Nova versão real de JUD | BLOCKED | Uma tentativa, API/fornecedor429; versão1/JSONB intactos, currentVersion1 e consulta da versão2 inexistente404 |
| Conversa: criar/eliminar | PASS |201/204/GET posterior404, estudo clássico determinístico com evidência autêntica; sem inferência local |
| Cancelamento de pergunta/conversa | PASS de UI | Transporte suspenso explicitamente por route do Playwright; rascunho preservado e nenhuma inferência; não é resposta real de modelo |
| Reabrir painel após transição móvel→desktop | PASS após correção | Controlo visível, ativação por teclado e rascunho do estudo carregado preservado |
| Contexto após erro de revisão | PASS após correção | Replay identificado do429 já observado; JUD/versão1/escopo livro e rascunho conservados, sem nova inferência |

Foram exatamente cinco tentativas externas planeadas: três429 e duas200/custo0. Todas exigiram preços máximos0 e sem fallback. Disponibilidade intermitente observada, sem afirmar quota diária esgotada, causa específica ou horário de recuperação. Não houve sexta tentativa nem retry de geração. Google pessoal continua adiado; GOOGLE_AUTH_UNAVAILABLE503 neste harness sem client configurado não é falha comprovada da configuração pessoal. Inferência local de conversas, avaliação T004, regressão/cobertura/mutação globais e encerramento continuam NOT_RUN/PENDING nesta entrega.

Revisão semântica é da resposta NUM36:13 e da amostra JUD produzidas nesta execução; não certifica automaticamente cada interpretação futura. As citações de JUD foram conferidas contra os versículos disponíveis; o plano cobre o capítulo integral e a aplicação está identificada como reflexão pessoal.

## TDD e validação da correção

- Painel: RED1FAIL/8SKIPPED,6,91s, falta do botão; `npm.cmd run test -- --pool=threads --maxWorkers=1 src/test/shell-controls.spec.tsx --testNamePattern="reopens contextual tools on desktop"`. Log local `frontend/reports/browser-shell-red.log`. GREEN/regressão inicial23PASS/3ficheiros21,16s, `browser-shell-green.log`.
- Revisão: RED1FAIL/1PASS,7,93s; callback esperado versão1, recebido null. `npm.cmd run test -- --pool=threads --maxWorkers=1 src/test/book-study-revision.spec.tsx`; log `browser-revision-red.log`. Corrigida uma chamada no catch após o guard de geração existente.
- Regressão final30PASS/5ficheiros32,68s: `npm.cmd run test -- --pool=threads --maxWorkers=1 src/test/book-study-revision.spec.tsx src/test/shell-controls.spec.tsx src/test/app-navigation.spec.tsx src/test/study-questions.spec.tsx src/test/study-quality.spec.tsx`. Log `browser-final-regression.log`.
- `npm.cmd run build` PASS, lint exit0/zero erros e seis avisos anteriores. Discovery `npm.cmd run test:e2e -- --config playwright.study.config.ts --list`:1teste reconhecido. Não é execução positiva da geração GEN1:1, que ficou bloqueada. Configuração tipada do teste inclui apiPort e expectativas refletem seis perguntas.
- Skill impeccable: contexto do produto carregado; refinement da interface existente, sem redesign. Detector de shell.tsx e study-view.tsx devolveu `[]`; ambos os resultados e as capturas finais foram inspecionados. Nenhum agente/agy utilizado, backend/modelos/dependências inalterados, sem repetição dos seus gates idênticos.

Comandos npm/node executados por `rtk proxy`; leituras/edições PowerShell e diff nativo por compatibilidade já documentada. Artefactos locais: `reports/browser-acceptance-20261130/` e `reports/browser-acceptance-20261130-resume/`, relatórios JSON, estudos/resposta reais e capturas, fora do Git. Matriz sanitizada/digests em [evidence/BROWSER_ACCEPTANCE_20261130.json](evidence/BROWSER_ACCEPTANCE_20261130.json).

Falhas do harness preservadas: URL relativa sem baseURL, rótulo NUM(v1), toast já expirado, seletor de alertas ambíguo, diálogo contextual sobreposto ao de fontes, literal201 no resumo de login cujo contrato/asserção real eram200, lista em cache após seed e preenchimento antes do contexto de estudo carregar. Este último perdia o rascunho do contexto não selecionado, não demonstrava falha do cache da versão carregada; a prova final espera NUM/versão1 antes de digitar e passou. Primeiro driver terminou por timeout não tratado de um waitForResponse após falha de seletor; estado incompleto preservado e portas próprias confirmadas livres antes de retomar. Resultados finais distinguem essas falhas de instrumentação dos dois defeitos funcionais corrigidos. Nenhum resultado bruto foi reescrito para apagar FAIL.

## Correção encontrada durante os testes — plano antes de código

Reprodução Chrome real: fechar o painel contextual em375px e voltar a1366px mantém isContextOpen=false. O único controlo de abertura está no cabeçalho lg:hidden; o desktop fica sem acesso ao assistente/anotações. Diferente das falhas anteriores do harness (URL relativa sem baseURL, rótulos atuais,200de login, toast expirado e diálogos sobrepostos), este bloqueio corresponde ao código e ao comportamento real.

Critério: conservar o estado fechado e disponibilizar, no desktop, um botão acessível para reabrir o painel. Um clique restaura ferramentas da sessão; não mexer em contas, IA, persistência ou estado dos estudos. Alternativa de abrir automaticamente ao redimensionar descartada porque muda a preferência de fecho. Implementação mínima no AppShell com componentes/tokens existentes, sem dependências. TDD: teste da transição mobile-fechado→desktop deve falhar pela ausência do controlo, passar com a correção e manter regressões de shell/navegação. Confirmar novamente no navegador e executar build/lint/detector. Mutação global permanece pendente, sem DONE presumido.

Segundo defeito confirmado pela recusa real de revisão: StudyView limpa onStudyChange antes de pedir a versão nova, mas não restaura o estudo anterior no catch. Judas continua visível como versão1 enquanto o painel diz que não há estudo selecionado e apresenta controlos de passagem para um livro. Critério antes da correção: após429/erro de revisão, manter as respostas, versão e contexto anteriores; sucesso continua a selecionar a versão nova e respostas obsoletas continuam protegidas pelo contador de geração. TDD parametriza o teste de revisão existente para201/429 e exige último callback da versão1 após a recusa. Correção mínima no catch, sem escrita/endpoint/modelo novos. Verificação nativa posterior usa replay identificado da recusa já observada, sem sexto pedido de IA.

## Preservação e fecho desta execução

Browser/API/Vite próprios encerrados, portas5174/32123 confirmadas livres e contentor de teste devolvido ao estado parado inicial. Aplicação existente5173/PID17320 e3000/PID13620 preservada. O driver final emitiu CLOSED e guardou a evidência antes de interromper apenas a espera restante de stdin; o exit desse terminal não é falha do teste da aplicação. Dados/segredos pessoais, serviços alheios e stashes não alterados. Sem agy/outros agentes, instalação, fallback pago ou publicação de serviço.

Os testes de navegador autorizados foram executados até ao orçamento previsto; três casos não aprovados exigem retoma quando o fornecedor os aceitar. Não pedir nova chave nem repetir Google adiado. S10-T005 permanece IN_PROGRESS para os gates finais; T004/T007–T011 preservadas para retoma, sem DONE por inferência.

Pergunta de auditoria: **Existe alguma alteração no projeto que não esteja refletida em /docs ou no README?** Os dois comportamentos corrigidos, contratos do teste, erros confirmados, guia de uso, estados e limitações foram sincronizados; validação documental final acompanha esta entrega.

Auditoria final:16ficheiros alterados/adicionados,10Markdown/155links locais, zero destinos em falta; zero correspondências nos padrões de credenciais/JWT privados pesquisados; git diff--check PASS. Relatórios, capturas, configurações privadas e corpus operacional continuam fora do Git.

## Seguimento de recuperação — 2026-11-30

Os três percursos recusados nesta execução foram posteriormente aceites pelo fornecedor: GEN1:1, NUMcompleto e revisãoJUD PASS, juntamente com nova criaçãoJUD/pergunta36:13, custo0. Correção de classificação/espera e provas adicionais em [PROVIDER_RECOVERY_TEST_REPORT](PROVIDER_RECOVERY_TEST_REPORT.md); não apagar os429históricos nem atribuir a causa sem prova. Mutação global/CI e encerramento continuam separados.
