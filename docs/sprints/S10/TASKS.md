# S10 — Tarefas

Correção operacional do arranque S10-T006 solicitada2026-12-01: [plano e provas](DEV_FIRST_START_REPORT.md), implementação/testes/arranque real/mutação dirigida96,92307692307692% e fecho documental PASS; fonte `1aac54a` na `fix/dev-first-start`, integrada/enviada na `main`. O estado DONE da linha T006 abaixo conserva o fecho histórico de2026-11-06; não certifica os gates globais posteriores.

| ID | Tarefa | Estado | Dependência |
|---|---|---|---|
| S10-T001 | Comunicação same-origin e leitura real | DONE | RED/GREEN; browser/API/PG leitura;97testes/build/lint;coverage runtime100%/99,04%;mutação93,33%/auditoria/revisão |
| S10-T002 | Login Google e sessão no frontend | DONE | T001 DONE; contrato T002_SESSION_SPEC/ADR-0012; CI frontend41131759411 PASS mutação86,22%/cobertura100%/97,40%; CI backend41126297344 PASS 90,71%/90,13%; browser real dev/preview PASS; conta Google humana adiada |
| S10-T003 | Estudos/workspace/assistente e percursos reais | DONE | T002 DONE; T003_WORKFLOWS_SPEC; T003_TEST_REPORT; cancelamento AbortSignal; propagação estudo ativo; CAS workspace; 184 testes frontend PASS; 1453 testes backend PASS |
| S10-T004 | Ampliação local viável de geração e fontes | READY | Reabertura experimental integrada2026-11-30: coverage-v1/microbatch128/probe com avaliação nativa e gates finais pendentes; fecho anterior histórico. T003 DONE; T004_AI_SPEC; T004_TEST_REPORT; perfil local-extractive-v1; proveniência Josefo autêntica; abstenção estrita comprovada |
| S10-T005 | Gates, revisão e publicação da branch | IN_PROGRESS | AGY_SKILLS_REMEDIATION_REPORT:11achados corrigidos,451testes globais PASS/99,38%linhas/95,98%ramos,25nativos e critérios repetidos no Chrome, zero inferência nova; mutação/CI globais pendentes. Auditoria44skills e relatórios anteriores conservados; sem DONE por integração Git |
| S10-T006 | Vistoria conjunta e conclusão verificável | DONE | CI42268953701/d3e4438 PASS351testes/86,02247191011236%; inventário35fontes, integrações reais e arranque único conferidos; sete gates e auditoria documental PASS; encerramento delegado |
| S10-T007 | Cadastro e entrada por conta própria | READY | Retoma dos gates pendentes após prioridade explícita T008 em2026-11-26; implementação/alterações existentes preservadas; T007_ACCOUNT_SPEC/T007_TEST_REPORT |
| S10-T008 | Estudo bíblico pelas seis perguntas | READY | Preservada sem fecho; prioridade explícita de livro inteiro S10-T009 em2026-11-28 |
| S10-T009 | Estudo estruturado de livro inteiro | READY | Funcionalidade66livros confirmada; mutação final pendente; prioridade posterior T010; agy interrompida por ordem do utilizador |
| S10-T010 | Autoria correta e documentada nos66livros | READY | Implementação e provas funcionais PASS; mutação final PENDING sem fecho técnico; prioridade posterior T011, Codex sem agy |
| S10-T011 | Perguntas funcionais no assistente de estudo | READY | Retoma de aceitação global T005; pergunta real NUM36:13 PASS/custo0 em2026-11-30; Campo visível para passagem/livro; API e IA real gratuitas verificadas; perguntas por estudo/versão na sessão; T011_STUDY_QUESTIONS_SPEC/T011_TEST_REPORT; investigação de outras páginas cancelada |
| S10-T012 | Conversa bíblica geral e página própria do assistente | READY | Implementação e pendências preservadas; prioridade expressa T013 em2026-12-02. [Contrato](T012_BIBLICAL_CHAT_SPEC.md), [extensão da página](T012_ASSISTANT_PAGE.md); sem fecho presumido dos gates |
| S10-T013 | Rever e refinar todo o frontend | IN_PROGRESS | Utilizador libertou memória e autorizou retoma; dois casos do seletor corrigidos com RED2FAIL→GREEN8PASS. Revisão agy e correções principais aplicadas; [provas e pendências](T013_FRONTEND_REFINEMENT.md). Gates finais em validação serial, sem DONE presumido |

Uma tarefa de cada vez. Priorizar integração existente antes de alterar IA. Falha de infraestrutura não é RED e nenhuma ausência de prova se torna PASS.
