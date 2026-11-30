# LESSON-0002 — Conferir descoberta Jest no sandbox Windows

Validada em S10-T007,2026-11-24. [Evidência e limites](../../sprints/S10/T007_TEST_REPORT.md).

O perfil de contas descobria os testes unitários no workspace, mas os padrões com `<rootDir>` e wildcard deixavam de os encontrar no sandbox Stryker Windows: o dry-run executava somente27casos HTTP. O caminho expandido misturava separadores. Não era ausência dos ficheiros nem falta de cobertura funcional comprovada.

Globs independentes da raiz (`**/test/unit/password*.spec.ts` e os dois ficheiros HTTP explícitos) produziram os mesmos5ficheiros nas duas composições e53testes no dry-run final. Comparar `jest --listTests` e a contagem real do dry-run antes de confiar no score de um perfil isolado; a opção `enableFindRelatedTests:false` sozinha não corrigiu este caso. A primeira execução parcial não é evidência aprovável.

Isto comprova o comportamento das versões instaladas neste projeto/Windows, não uma falha universal de `<rootDir>`. A configuração canónica do backend permanece intacta; a correção está no novo perfil de contas. Crescimento de memória do runner é outro problema: a reciclagem a cada25mutantes limita o processo, sem mudar o inventário ou converter reinícios em deteções.
