# S10-T012 — Página do assistente e leitura de conversas longas

Extensão pedida pelo utilizador em2026-12-01 ao [contrato de conversa bíblica](T012_BIBLICAL_CHAT_SPEC.md). Codex sozinho, sem agy; alterações preexistentes da branch `feat/biblical-chat` preservadas.

## Plano e critérios

1. Acrescentar «Assistente» à navegação principal desktop/mobile, como Estudo Estruturado/Histórico. A conversa bíblica online sai do painel contextual e ocupa uma página própria, sem coluna contextual nem drawer sobre a conversa. O painel mantém a investigação histórica local, notas e referências existentes, com atalho para a nova página.
2. Preservar anexação explícita do estudo aberto ou seleção dos estudos guardados, referência/versão, remoção, autenticação e isolamento de conta. Abrir outro ecrã não perde mensagens, rascunho ou anexo; sair da conta limpa a sessão segundo o mecanismo existente. Pedidos pendentes são cancelados ao sair da página.
3. Mostrar os seis pares de pergunta/resposta mais recentes; botão revela blocos de seis anteriores e outro regressa às recentes. Todas as mensagens ficam na sessão; o histórico enviado ao servidor continua limitado aos quatro últimos pares, independentemente da paginação visual. Respostas anteriores ficam recolhidas em elementos `details`, abríveis por teclado; a última fica aberta. Nada é resumido nem eliminado automaticamente.
4. Mensagens com rolagem própria dentro da altura disponível; editor separado, com altura controlada, incluindo em mobile e com textos extensos. «Nova conversa» limpa o conteúdo desta sessão explicitamente. Sem nova persistência, endpoint, dependência, modelo ou alteração backend.

Vantagem: mais largura e editor alcançável, com revisão progressiva do histórico. Custo: mensagens antigas exigem abrir/revelar. Alternativas consideradas: apagar automaticamente mensagens perderia contexto; apenas aumentar a coluna manteria o conflito com o leitor. Riscos: respostas tardias, perda de rascunho e transbordamento mobile; mitigados pelo cancelamento/cache privado existente, testes de navegação, anexo, histórico e medição no navegador.

TDD: executar testes novos antes de alterar UI; comprovar falhas de navegação/ausência do chat no painel/limite visual; implementar; repetir testes afetados e regressão frontend, build/lint, cobertura, verificações nativas de layout e mutação dirigida. Não repetir backend/modelos intactos. Doubles de transporte não comprovam nova integração nem inferência real. Gates globais anteriores permanecem separados.

## Validação

Entrega funcional local; estado global IN_PROGRESS. O utilizador pediu «termine» antes do fecho dos gates. Página verificada no browser; não constitui DONE técnico nem fecho dos gates da conversa bíblica preexistente.

- RED: `npm.cmd test -- src/test/app-navigation.spec.tsx src/test/bible-chat.spec.tsx src/test/study-questions.spec.tsx`:4FAIL/18PASS; falhas esperadas: duas entradas da página inexistentes, chat presente no painel e região/paginação ausentes. Executado antes da implementação.
- Build: `npm.cmd run build` PASS após corrigir tipagem dos novos testes (Testing Library não aceita a opção `exact` de Playwright). `npm.cmd run lint`: zero erros/seis avisos preexistentes. Detector Impeccable nos cinco componentes alterados: `[]`.
- Primeira regressão com cobertura:449PASS/10FAIL/58ficheiros; inclui expectativa antiga de anexo no painel que foi atualizada, consultas assíncronas e timeouts. Não representa PASS; repetição com concorrência limitada e sem aumentar os timeouts em curso.
- Primeiro browser: duas falhas de harness, pois o padrão `**/api/**` também interceptava imports Vite de `src/shared/api/`, devolvendo JSON como JavaScript. Restringido a caminhos que começam por `/api/`. Inspeção Chrome sem interceptação confirmou arranque real da aplicação e entrada Assistente; sem inferência nem escrita de dados.
- Segundo browser: detectou608px de conteúdo num main de584px a320×640; a altura mínima das mensagens e o texto introdutório foram ajustados. Mobile chegou ao screenshot e excedeu o prazo; sem alegação de PASS nessa tentativa.
- Browser final: `PLAYWRIGHT_CHANNEL=chrome npm.cmd run test:e2e -- e2e/assistant-page.spec.ts --workers=1`: **2PASS**, desktop e Pixel5; medições adicionais320×640/900×900/1440×900 PASS. Percurso com oito respostas extensas: seis visíveis, apenas a última expandida, revelar anteriores/abrir por Enter/regressar às recentes, histórico enviado com quatro turnos, anexo exato, rascunho/anexo preservados depois de Histórico→Assistente e Nova conversa. Capturas `frontend/test-results/assistant-page-*/assistant-conversation.png` inspecionadas. HTTP identificado como double; não prova banco/modelo.
- Regressão dirigida seguinte:57PASS/2FAIL; timeout do primeiro teste nativo novo e espera do teste antigo de conversas persistidas. Medições do novo teste nativo agrupadas numa única avaliação do DOM, reduzindo viagens ao browser; nenhum timeout aumentado. Regressão global com um worker em curso.

## Auditoria de escopo

### Limitações finais e incidente operacional

Stryker dirigido instrumentou5fontes/202mutantes, mas o dry run falhou pelo timeout5000ms do primeiro teste visual. **Sem score aprovável**; não foram testados202mutantes com êxito. Preparação tipográfica e fixtures do teste nativo foram antecipadas, sem aumentar limites. A última suite nativa integral terminou26PASS/2FAIL, ambos timeouts; validação dirigida final registada separadamente.

A tentativa de arquivar o sandbox com `Move-Item` atravessou a junction `sandbox-JwRGzp/node_modules` para o `frontend/node_modules`, movendo indevidamente dependências para o arquivo local e interrompendo parte da regressão geral. A execução geral terminou parcialmente236casos/231PASS/5FAIL e erros de carregamento; não é uma regressão global aprovada nem fornece cobertura final. As dependências foram repostas, sem instalação/alteração de manifestos, por movimentos de diretório para os nomes originais; `.bin/oxlint.cmd` e `.bin/vitest.cmd` foram reconfirmados. A junction temporária foi removida sem recursão, preservando o destino. O remanescente temporário ficou preservado porque o Windows recusou renomeá-lo. Nunca voltar a usar movimento recursivo PowerShell sobre um sandbox com junctions; inspecionar ligações antes da arrumação.

Após reposição: build/lint e testes dirigidos finais abaixo. Cobertura e mutação globais permanecem pendentes; nenhuma afirmação de DONE, commit, merge ou push deste incremento. Processos de verificação próprios terminaram; serviços existentes preservados.

Verificações finais após reposição das dependências:

- `npm.cmd run build`: PASS, TypeScript/build de produção sem erros.
- `npm.cmd run lint`: PASS, zero erros/seis avisos anteriores, sem avisos do sandbox.
- `npm.cmd test -- src/test/app-navigation.spec.tsx src/test/bible-chat.spec.tsx src/test/study-questions.spec.tsx src/test/book-context.spec.tsx src/test/study-context-flow.spec.tsx --maxWorkers=1 --reporter=json --outputFile=reports/assistant-delivery-tests.json`: **24PASS/zeroFAIL**.
- `npm.cmd test -- src/test/native-styles.spec.tsx --maxWorkers=1 -t 'contains long assistant messages' --reporter=json --outputFile=reports/assistant-layout-delivery.json`: **3PASS/zeroFAIL/25não selecionados**; medidas reais320/900/1440px sobre CSS de produção e HTML React. Não equivale a28PASS.
- Documentação dirigida:3ficheiros/10ligações locais/zero faltas; `git diff --check` PASS. README do frontend e contexto MegaBrain atualizados. As mudanças simultâneas de outros trabalhos foram preservadas.

Entrega funcional verificada; gates globais de cobertura/mutação continuam pendentes e nenhuma métrica aprovada foi inventada. O incidente operacional ficou recuperado e documentado; não foi necessário instalar dependências ou alterar manifestos.

Codex implementou a página, navegação, apresentação das mensagens, testes e documentação. Nenhuma delegação foi executada ou integrada. Backend, modelo, dependências e persistência não foram alterados por este incremento; alterações preexistentes nesses ficheiros preservadas. Serviços/PIDs existentes preservados. As novas verificações browser usam transporte simulado identificado, sem chamadas de IA nem criação de contas/dados reais.

Pergunta de fechamento: **"Existe alguma alteração no projeto que não esteja refletida em /docs ou no README?"** As mudanças deste incremento estão descritas aqui e no README do frontend; o fecho depende dos resultados finais registados, sem certificar gates preexistentes.

Terminal: RTK instalado; `rtk proxy Get-Content` falhou porque Get-Content é cmdlet PowerShell, não executável. Leituras com cmdlets nativos; Git/runner através de RTK quando compatível. Sem alteração ao RTK.md externo.
