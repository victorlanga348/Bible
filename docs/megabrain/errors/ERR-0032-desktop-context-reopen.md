# ERR-0032 — Painel fechado no móvel sem reabertura no desktop

Confirmado2026-11-30/S10-T005 por Chrome real e RED unitário. Fechar o drawer em375px conserva isContextOpen=false ao regressar a1366px; o único botão existente está num cabeçalho lg:hidden. O estado fechado era legítimo, mas faltava uma forma visível de o utilizador o reverter no desktop.

Correção mínima: botão Reabrir assistente e anotações no palco central, só em desktop/fechado/fora do modo foco/com callback e ferramentas disponíveis. Não abrir automaticamente nem alterar dados. RED1FAIL/8SKIPPED→GREEN; regressão final30PASS e prova nativa por Enter, com rascunho do contexto carregado preservado. [Relatório](../../sprints/S10/BROWSER_ACCEPTANCE_REPORT.md). Mutação/cobertura globais atuais pendentes.
