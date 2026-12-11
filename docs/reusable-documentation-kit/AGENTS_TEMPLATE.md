# Instruções de trabalho do projeto

## Antes de alterar

- Leia o README e `docs/README.md`.
- Localize a spec, contrato, ADR e tarefa aplicáveis.
- Verifique branch, estado da árvore e alterações existentes.
- Não exponha segredos, tokens, dados pessoais ou ficheiros `.env`.

## Durante a alteração

- Trabalhe apenas no escopo aprovado.
- Para comportamento, siga RED → GREEN → REFACTOR.
- Prefira os scripts existentes no `package.json`.
- Não invente APIs, métricas, comandos ou evidências.
- Atualize a documentação afetada na mesma mudança.

## Antes de concluir

- Execute os testes aplicáveis e registe comandos, ambiente e resultados.
- Revise segurança, acessibilidade, operação e compatibilidade conforme o impacto.
- Classifique cada critério como `PASS`, `FAIL`, `BLOCKED` ou `NOT_RUN`.
- Confirme a pergunta: **Existe alguma alteração no projeto que não esteja refletida em `/docs` ou no README?**

## Git

Preserve alterações existentes. Não use reset destrutivo, force push ou reescrita de histórico. Commit, merge e push exigem a política/autorização do novo projeto.
