# ERR-0033 — Revisão rejeitada deixa o assistente sem estudo

Confirmado2026-11-30/S10-T005 após429real ao criar nova versão de Judas. A versão1 continuava visível/persistida, mas handleCreateNewVersion limpava onStudyChange antes do pedido e o catch não restaurava o estudo anterior. O painel indicava nenhum estudo e perdia o escopo livro.

Correção mínima: onStudyChange(study) no catch, depois do guard existente contra resposta obsoleta. Não altera versões, dados, fornecedor ou orçamento. RED429 recebeu null em vez de versão1; sucesso201 permaneceu PASS. Regressão final30PASS. Replay nativo identificado do429 confirma JUD/versão1/escopo e rascunho preservados desktop/mobile, zero inferências novas. A recusa real anterior e o JSONB inalterado mantêm-se como provas separadas. [Relatório](../../sprints/S10/BROWSER_ACCEPTANCE_REPORT.md).
