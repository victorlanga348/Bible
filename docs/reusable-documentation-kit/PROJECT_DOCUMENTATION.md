# Guia documental de `<PROJECT_NAME>`

## 1. Visão geral

- Problema resolvido: `<PROBLEM>`
- Utilizadores: `<USERS>`
- Resultado esperado: `<OUTCOME>`
- Estado atual: `<STATUS>`
- Ambiente suportado: `<ENVIRONMENTS>`

## 2. Mapa de fontes

| Pergunta | Fonte canónica |
|---|---|
| O que o produto deve fazer? | `docs/product/` |
| Como é construído? | `docs/architecture/` |
| Como a API funciona? | `docs/integrations/` |
| Como validamos? | `docs/quality/` |
| Como executar e recuperar? | `docs/operations/` |
| O que está planeado? | `docs/roadmap/` e `docs/sprints/` |
| Por que uma decisão foi tomada? | `docs/architecture/adr/` |

Em caso de conflito, interromper a implementação, registar o conflito e obter uma decisão explícita.

## 3. Fluxo de mudança

```text
requisito → spec/contrato → tarefa aprovada → implementação → testes → revisão → documentação atualizada
```

## 4. Arquitetura resumida

```text
browser/frontend → API/backend → application/domain → adapters → database/services
```

Substitua este desenho pelo fluxo real do projeto e ligue-o a `architecture/system-overview.md`.

## 5. Arranque rápido

1. Pré-requisitos: `<RUNTIME_VERSIONS>`.
2. Instalação: `<INSTALL_COMMAND>`.
3. Configuração: copie `<ENV_EXAMPLE>` para o ficheiro local e preencha apenas valores locais.
4. Banco/serviços: `<SETUP_COMMANDS>`.
5. Desenvolvimento: `<DEV_COMMAND>`.
6. Testes: `<TEST_COMMAND>`.

Comandos devem existir no `package.json` ou na documentação do runtime. Não documente comandos hipotéticos.
