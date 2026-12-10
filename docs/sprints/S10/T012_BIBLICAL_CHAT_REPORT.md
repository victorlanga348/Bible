# S10-T012 — Conversa bíblica geral e estudo opcional

2026-12-01. [Contrato/plano](T012_BIBLICAL_CHAT_SPEC.md), [página e conversas longas](T012_ASSISTANT_PAGE.md). Implementação funcional comprovada; verificações finais em curso. Codex não lançou agy nem subagentes. Branch `feat/biblical-chat`, iniciada da main limpa `8d403de`.

## Problema e resultado

O assistente anterior exigia estudo ativo e o prompt proibia conhecimento fora desse estudo. Escrever uma pergunta geral não bastava: o envio era desativado sem estudo. A investigação histórica separada só extraía textos de Josefo. Retirar um bloqueio visual não corrigiria a rota nem o contexto enviado ao modelo.

Novo `POST /assistant/questions` autenticado e uma conversa bíblica sem estudo obrigatório. A pergunta pode tratar a Bíblia em geral; as últimas quatro trocas acompanham perguntas de seguimento. Um estudo guardado só é enviado quando anexado explicitamente; o servidor lê a versão exata do proprietário e não envia owner, conta, notas privadas ou identificadores ao fornecedor. Remover o anexo não impede a próxima pergunta geral. Documento/versão do estudo não são alterados.

Referências são recuperadas por CanonLibrary na Bíblia Livre/porbr2018 e devolvidas com texto canónico preservado. Referências inexistentes são omitidas com aviso; erros reais de infraestrutura não viram evidência vazia. A interface apresenta fonte/licença e avisa que a interpretação pode estar errada. O serviço continua no modelo gratuito já configurado, preços máximos0, sem fallback pago ou reenvio automático. Cancelar/fechar o pedido propaga AbortSignal.

Durante a validação surgiram alterações adicionais da interface na pasta partilhada: página Assistente, navegação e histórico visual progressivo. Foram preservadas e revistas; não se atribui essa execução a um colaborador lançado por esta sessão. A fonte atual segue a extensão documentada: editor separado das mensagens, seis trocas recentes, revelação das anteriores e cache privado da sessão. Uma segunda execução de cobertura frontend foi identificada apenas por leitura de processos; não foi interrompida. A validação final deve corresponder à fonte atual, não à captura anterior do painel.

## TDD e verificações executadas

Windows/Node24.16.0/npm11.13.0, ferramentas instaladas. RTK usado para leituras Git compatíveis; comandos nativos usados para scripts, saída contínua e diagnósticos. PowerShell apresentou execuções lentas; cmd/Node serviram de fallback. Nenhuma dependência instalada, serviço público publicado ou chave pedida/impressa/versionada.

| Verificação | Resultado observado |
|---|---|
| RED Application `npm.cmd run test:unit -- --runTestsByPath test/unit/ai-assistant/bible-chat.spec.ts` |11FAIL pelo comportamento indisponível/validação ausente; contratos/tipos carregavam corretamente |
| RED provider `test/unit/bible-chat-provider.spec.ts` |2FAIL: método ainda recusava o pedido antes do transporte |
| RED interface `npm.cmd test -- --run src/test/bible-chat.spec.tsx` |1FAIL: campo geral ausente, contexto ainda obrigatório |
| GREEN inicial backend afetado |64PASS/5suites, incluindo fornecedor gratuito, perguntas antigas e composição |
| HTTP/Nest/PG reais, conversa nova e rota T011 |5PASS/2suites;201sem estudo,401/400/404, proprietário/versão, documento preservado |
| Cobertura backend ampliada, antes das últimas extensões de testes |89PASS/7suites;97,42%linhas/91,38%ramos no escopo declarado abaixo |
| Testes posteriores de limites, fontes, transporte e configuração |65PASS/5suites; preço/catálogo, JSON inválido, cancelamento, privacidade e erros de infraestrutura |
| Frontend afetado após distinguir botões |14PASS/2ficheiros na fonte com página/histórico e créditos de fonte |
| Regressão frontend anterior à extensão final da página |455PASS/58ficheiros,377,33s; não representa automaticamente a fonte posterior |
| Builds backend/frontend, backend typecheck/lint e arquitetura |PASS;9testes de arquitetura. Repetição final após congelar a fonte ainda a registar |
| Frontend lint |PASS/zero erros;6avisos preexistentes, sem aumentar limites |
| Detector Impeccable, primeiro recorte |`[]`; verificação final da página atual ainda a registar |
| Mutação Stryker backend e frontend |Em execução/revalidação; nenhuma análise parcial constitui score final |

Escopo da cobertura backend: novos `bible-chat*.ts`, adapter `library-bible-chat-sources.ts`, `free-study-reading.ts` e `study-reading.module.ts`. Domain/Application novos100%linhas/ramos, exceto um ramo de Application97,22%; transportes e schemas100%linhas. A cobertura medida não substitui a global do projeto. A primeira medição frontend falhou com89,83%linhas/82,27%ramos; após testes reais de recuperação/paginação/cancelamento atingiu100%linhas/88,6%ramos no recorte inicial. Página/histórico acrescentados depois exigem a medição final correspondente.

## Infraestrutura independente e provas reais

O Windows reserva a55433 habitual de teste neste arranque. Foi criado apenas um PostgreSQL de teste próprio `biblia-chat-test-20261201`, label `com.biblia.target=t012-test`, loopback45433, role/banco `biblia_test`, tmpfs sem volume persistente. Identidade, mounts e binding verificados antes de migrações/limpeza. Migrações app+ai aplicadas; `.env`, `.env.test`, bancos e volumes existentes preservados. Os overrides privados ficam só na memória do harness local. Nenhum seed/cleanup foi executado em desenvolvimento.

Chrome real/API Nest/PostgreSQL independente e fornecedor gratuito real:

- Pergunta geral «O que é uma parábola na Bíblia? Dá um exemplo simples.»:201/fornecedor200/custo reportado0, sem estudo. Na prova com cânone estável, quatro referências MRK4:3/8/14/20 conferidas literalmente.
- Seguimento «Como posso aplicar esse exemplo no dia a dia?»: houve201/fornecedor200/custo0 no primeiro ensaio, com o turno anterior enviado. Esse ensaio não comprova a entrega canónica das referências, devido ao problema de harness descrito abaixo.
- Estudo NUM anexado explicitamente:36capítulos/1288versículos autênticos da fixture versionada, guardados no PG de teste. Seções editoriais eram scaffolding técnico identificado, não prova de geração de um novo estudo. Pergunta sobre NUM36:13 respondeu201/fornecedor200/custo0, cinco referências reais NUM36:13/35:1/33:48/34:2/22:1 comparadas literalmente ao cânone. Documento e versão idênticos antes/depois.
- Remover anexo, rascunho e conversa em desktop/mobile390px:PASS na captura inicial do componente. Os próprios processos API/Vite/Chrome desse ensaio foram fechados. A página própria posterior tem prova de layout/transportes distinta, a registar na extensão.

Foram cinco chamadas reais de completion no conjunto destas provas: quatro200com `usage.cost=0` e uma429do fornecedor, apresentada como503/ocupação segundo a classificação existente. Esse erro foi preservado, sem fallback, reenvio automático ou promessa de disponibilidade. Não houve chamadas reais nas suites com doubles. Nenhuma nova inferência é necessária apenas para testar a disposição da página atual.

Limite semântico: verificar existência e texto das referências não prova todas as interpretações da resposta. A resposta anexada acertou o local pedido, mas acrescentou explicações e afirmações além da pergunta; não se declara validação independente de toda a interpretação. A interface mantém a orientação para conferir o texto.

## Falhas conservadas e corrigidas

1. A saída inicial usava `trim()` também na citação, removendo espaços finais canónicos. Teste HTTP confrontou a fixture e falhou; schema corrigido para validar sem transformar o texto do versículo. O outro erro inicial HTTP era expectativa de harness sobre `Study.reference` em vez de `Study.content.reference`, não defeito de produto.
2. Os dois formulários usavam «Enviar pergunta». O novo envio passou a «Enviar pergunta bíblica», mantendo o contrato histórico de Josefo e os testes de cancelamento.
3. Testes antigos esperavam anexo automático/rodapé «Estudo Conectado». Foram adaptados à anexação explícita; corrigidos mocks de livros/conversas que devolviam a forma errada e só eram expostos após aguardar o novo estado.
4. Testes de CSS tiveram timeouts durante execuções concorrentes de Chrome; falhas não foram convertidas em PASS nem prazos aumentados. A regressão completa posterior455PASS incluiu os25casos CSS, em execução sequencial.
5. Primeiro ensaio nativo sobrepôs-se indevidamente a limpeza do mesmo PG isolado por e2e: respostas reais foram recebidas, mas referências não puderam ser entregues. O fixture de livro tinha ainda seis respostas editoriais iguais, corretamente recusadas pelo domínio. Artefacto conservado como falha de harness. Execuções seguintes separadas e contagem canónica antes/depois de cada pedido asseguraram o conjunto estável; fixture técnico passou a ter respostas distintas.
6. Ensaio seguinte teve a429real, conservada em `native-provider-busy.json`. A prova de anexo foi executada separadamente, sem repetir as perguntas já demonstradas.
7. Primeira seleção Stryker/Jest foi interrompida sem score; o harness final inclui testes existentes do transporte/configuração e fonte nova, sem excluir sobreviventes. Primeira inicialização frontend foi recusada pelo checker TypeScript por assinaturas de mocks/uma opção de testing-library em alterações da interface; corrigidas na fonte atual, sem desativar checker. O conjunto de ficheiros copiados ao sandbox foi limitado a fonte/testes/admissões/configuração necessária, não a artefactos históricos de reports. Mutantes/operadores mantidos.

Artefactos locais ignorados: `backend/reports/bible-chat/{native-first-harness-failure,native-provider-busy,native}.json`, screenshots desktop/mobile, harness e overrides de teste; coverage/JSON de mutação nos diretórios `backend/reports/bible-chat` e `frontend/reports/bible-chat`. Estes ficheiros não contêm chaves reais nem são candidatos a commit. Os resultados originais não foram normalizados para parecerem aprovados.

## Fechamento

PENDENTE nesta atualização: scores finais de mutação/revisão de sobreviventes, verificação da versão atual da página, fonte/hashes, auditoria documental, commit/integração/push e encerramento do PostgreSQL de teste próprio. Não se declara DONE global nem se reabrem os gates antigos de T004/T007–T011. A pergunta obrigatória de auditoria — **Existe alguma alteração no projeto que não esteja refletida em /docs ou no README?** — será respondida após a verificação final.
