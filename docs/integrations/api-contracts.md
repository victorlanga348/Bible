Estado S07-T006: dez operações privadas de workspace implementadas conforme [SPEC S07](../sprints/S07/SPEC.md), com26testes Nest/JWT/Supertest/PostgreSQL PASS. Notas CAS/revision e favoritos idempotentes referem estudo/versão; históricos são metadados sem regeneração. Eliminação retomável devolve204 só após todos os proprietários confirmarem.400/401/404/409WORKSPACE_CONFLICT/503WORKSPACE_UNAVAILABLE sanitizados e OpenAPI real. Gate completo atual e prova nativa ainda pendentes; implementação não equivale a fecho da tarefa. Registos históricos abaixo preservados.

Adenda S10-T002: [bootstrap Google runtime, origens locais5173, cookie e sessao](../sprints/S10/T002_SESSION_SPEC.md), fixada antes de codigo. GET /auth/google/bootstrap e POST /auth/google preservam identidade/seguranca da S08 com whitelist local explicitamente ampliada; sem CORS global. Implementacao/gates em [relatorio proprio](../sprints/S10/T002_TEST_REPORT.md).

# Contratos de API

Adenda2026-11-30, [recuperação S10-T005](../sprints/S10/PROVIDER_RECOVERY_SPEC.md): criação, revisão e perguntas conservam autenticação/rotas e distinguem `503 STUDY_PROVIDER_BUSY` de `429 STUDY_FREE_QUOTA`. Quando o serviço fornece um prazo válido, devolvem `Retry-After` opcional, inteiro entre1e86400segundos. A espera é respeitada no processo API e apresentada pela interface; nenhuma chamada é repetida automaticamente. Erros interrompidos num corpoHTTP200 também são recusados antes de persistir conteúdo. Metadados/mensagens privados do fornecedor nunca são copiados para a resposta pública. Configuração ausente e os restantes erros mantêm os contratos anteriores.

Adenda2026-11-28, [S10-T011](../sprints/S10/T011_STUDY_QUESTIONS_SPEC.md): `POST /studies/:id/questions`, privado, body estrito `{studyVersion,question}` com versão positiva/pergunta até500bytesUTF-8.201retorna `{question,text,basis,references:[{chapter,verse,text}],modelId,promptVersion,authorship?}`; basis scripture/authorship/insufficient-context. Lê a versão/proprietário, não grava/regenera estudo ou conversa. Livro usa contexto integral; citações retornam texto canónico, autoria é curada.400entrada/capacidade,401autenticação,404proprietário/versão ausentes,429quota,503setup/`STUDY_QUESTION_UNAVAILABLE`; sem fallback pago/retry. Mesmo schema usado pela rota/OpenAPI; [evidências](../sprints/S10/T011_TEST_REPORT.md). Investigação histórica anterior mantém contratos separados.

Adenda2026-11-28, [S10-T010](../sprints/S10/T010_AUTHORSHIP_SPEC.md): as três operações de estudos conservam rotas/autenticação/propriedade e acrescentam `StudyView.authorship` opcional, com resumo editorial, classificação, fontes HTTPS e versão do catálogo. A primeira resposta entregue usa essa informação; ao ler documentos antigos, a montagem da vista não altera o JSONB/versão/data. Novas criações/versões guardam a resposta curada. As restantes cinco respostas e os contratos de workspace não mudam. [Provas](../sprints/S10/T010_TEST_REPORT.md), [ADR-0014](../architecture/adr/ADR-0014-reviewed-book-authorship.md).

S07 contratos aceites pelo agente delegado2026-10-29 antes de código: [SPEC S07](../sprints/S07/SPEC.md), relações privadas com fundamento/fontes atuais, notas/favoritos versionados, histórico keyset e eliminação modular repetível. Ainda NOT_RUN; entrega S06 permanece comprovada. Sem campos/endpoints implícitos além da SPEC.

Contratos S06 aceites2026-10-28 pelo agente delegado, antes de implementação: [quatro operações/DTOs/erros/retenção/contexto](../sprints/S06/SPEC.md). POST /studies/:studyId/conversations, GET/DELETE /conversations/:conversationId, POST /conversations/:conversationId/turns; JWT/owner404/expectedRevision obrigatório. Implementadas/verificadas: [fecho S06](../sprints/S06/T007_COMPLETION_REPORT.md), incluindo PostgreSQL/HTTP reais e nove turnos nativos/semântica PASS. APIs S05 mantidas.

Fecho S04 verificado2026-10-26: três operações privadas de estudo abaixo implementadas e verificadas por Nest/JOSE/PostgreSQL reais, dentro de907 regressões e CI40338249693. Gates/fonte corrigida/revisão aprovados; S04 DONE, sem alterar contratos nesta atualização de estado. [Relatório S04](../sprints/S04/TEST_REPORT.md)/[operação local](local-studies.md). Contratos futuros de IA/conversas ainda não são entrega. Notas seguintes históricas.

Estado vigente S04-T0062026-10-22: POST /studies, GET /studies/:id?version e POST /studies/:id/versions implementados e32 testes HTTP reais PASS, conforme [SPEC S04](../sprints/S04/SPEC.md). Bearer local obrigatório, owner só do token, snapshots imutáveis, revalidação atual das fontes, entradas/saídas estritas e OpenAPI com401/400/404/409/500. Prova adicional pelo processo HTTP em loopback contra bible_db do PC, sem tokens em logs. Não há endpoint de emissão, escrita pública de curadoria ou geração IA nesta sprint. Gates integrais S04 ainda pendentes. As notas seguintes são históricas.

Atualização2026-10-22: cinco contratos bíblicos da SPEC S02 agora têm handlers, validação estrita, OpenAPI e provas reais200/400/404/500; preservam a gramática e não acrescentam pesquisa por palavra-chave. O complemento está IN_PROGRESS nos gates finais, não apenas no estado de proposta descrito historicamente abaixo. Banco local bible_db também foi migrado/importado a partir do corpus integral e verificado via Nest/Prisma/HTTP. Contratos/DTOs canónicos na [SPEC S02](../sprints/S02/SPEC.md), evidências no [relatório](../sprints/S02/TEST_REPORT.md). S04 tem refinamento documental preparado, sem handlers de estudo implementados ainda.

Estado: contratos HTTP técnicos implementados e aceites na revisão final S01 em 2026-10-21, definidos na [SPEC S01](../sprints/S01/SPEC.md) e publicados pela aplicação em `/openapi.json`. Liveness, readiness, Swagger e erros técnicos têm testes NestJS/Supertest reais; evidências no [relatório](../sprints/S01/TEST_REPORT.md).
Cinco contratos bíblicos aprovados na SPEC v0.2 S02; restantes capacidades de negócio continuam por especificar/aprovar. As capacidades abaixo não criam métodos, rotas, payloads ou campos por inferência.

Histórico da preparação S02-T004, proposta v0.2 de 2026-10-21: contratos de catálogo/consulta/resolução, DTOs e erros foram concretizados para revisão na [SPEC S02](../sprints/S02/SPEC.md), antes do aceite registado a seguir. Nenhuma rota acima da fundação S01 é apresentada como existente. A SPEC é a fonte para evitar duplicação de campos/contratos nesta entrada.
Aceite posterior pelo «ok»: cinco contratos v0.2 aprovados, mas ainda sem handlers/composição/HTTP bíblico. T005 implementa apenas Domain/parser; provas reais da API/persistência em T006/T007. Manter distinção entre contrato aprovado e rota efetivamente existente.

## Capacidades a especificar

S03: três contratos de catálogo/excertos/pesquisa da SPEC v0.1 implementados após aprovação do plano/refinamento T006 pelo novo «vai enfrente». Nest/Supertest/PostgreSQL reais verificam200/400/403/404/500 e OpenAPI. O403 de negócio é limitado ao filtro source-library; HttpException403 inesperada mantém sanitização500 técnica S01. Não há associação validada a passagens ou suporte semântico automático. Só o banco de teste foi migrado/importado; scripts locais e limites no README do backend, resultados finais no TEST_REPORT S03.
| Necessidade conceptual | Origem | Trabalho necessário |
|---|---|---|
| Resolver seleção bíblica | PRD-01 | Cânone, versões, versificação e PLAN-009 |
| Solicitar estudo estruturado | SS-001 | Aprovar entradas, saída, validação e falhas |
| Recuperar/apresentar fontes | SR-001 | Decidir se exposição é direta ou integrada no estudo |
| Continuar com pergunta | FQ-001 | Contexto, acesso e ciclo de vida |
| Consultar histórico | SH-001 | Acesso, retenção, ordenação e paginação |
| Comparar passagens | PRD-04 | Refinar âmbito e interface antes de assumir endpoint próprio |

Esta lista não determina um endpoint por capacidade.

## Checklist para aprovar cada contrato
Spec e versão, autenticação/autorização, operação, semântica, entradas, validação, saídas, proveniência, erros, limites, repetição de pedidos, concorrência, compatibilidade e consumidor.
Definir política síncrona/assíncrona, cancelamento ou streaming apenas se justificada.
Escolher formato de publicação do contrato e estratégia de versionamento na tarefa correspondente.

## Verificação e alteração
Aplicação NestJS inicializada para testes HTTP; repositórios e Prisma reais quando a operação persiste.
Testes de contrato devem verificar consumidor e implementação. Alteração exige análise de impacto bidirecional sobre specs, frontend, modelo e testes.
Não produzir exemplos JSON com campos presumidos para preencher esta lacuna.

## S10-T012 — Conversa bíblica geral

Contrato implementado: `POST /assistant/questions`, privado por Bearer, independente de estudo. Body estrito `{question, history?, study?}`; pergunta de1–2000bytesUTF-8 após trim, até4pares anteriores `{question,text}` com limites2000/12000bytes e anexo opcional `{id,version}`. A identidade vem apenas da sessão. O servidor lê a versão exata do estudo do seu proprietário antes de contactar o fornecedor; outro proprietário/versão inexistente devolve404. O anexo não limita a conversa ao livro ou trecho anexado e não altera o documento guardado.

Resposta201: `{question,text,references,warnings,modelId,promptVersion,study?}`. Cada referência contém `{bookCode,chapter,verse,text}`, recuperada na Bíblia Livre/porbr2018 pelo cânone local; o texto canónico preserva os bytes de conteúdo, incluindo espaços finais. Uma referência não encontrada é omitida com aviso, não apresentada como citação confirmada. Erros reais de infraestrutura não são convertidos em ausência de evidência. A interface conserva toda a conversa desta sessão, mas envia apenas os últimos4pares; não há nova persistência nem migração.

Erros:400entrada/capacidade,401sessão,404anexo indisponível,429limite gratuito e503configuração/fornecedor indisponível. Ocupação do fornecedor usa a classificação existente `STUDY_PROVIDER_BUSY`; espera válida até86400s pode produzir `Retry-After`. Mensagens são fixas e sanitizadas. Fechar a ligação cancela a chamada externa; o cliente conserva o rascunho e não repete automaticamente. Mesmo modelo gratuito, preços máximos0 e sem fallback pago. A rota de estudo T011 e a investigação histórica de Josefo mantêm os contratos anteriores. [Spec/plano completo](../sprints/S10/T012_BIBLICAL_CHAT_SPEC.md), [página e histórico visual](../sprints/S10/T012_ASSISTANT_PAGE.md).
