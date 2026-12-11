# Governança documental

## Princípios

- O README orienta; as fontes canónicas definem comportamento.
- Código, testes, contratos e documentação devem permanecer coerentes.
- Mudanças aprovadas não são alteradas silenciosamente; preserve histórico.
- Uma aprovação vale apenas para o escopo explicitamente descrito.
- Evidência executada deve ser separada de plano, expectativa e hipótese.

## Estados documentais

`DRAFT` → `PROPOSED` → `APPROVED` → `IMPLEMENTED` → `SUPERSEDED`.

Cada transição deve indicar responsável, data, referência e impacto.

## Matriz de impacto

| Alteração | Rever |
|---|---|
| Regra de negócio | produto, specs, testes, modelo e contratos |
| Banco ou migração | modelo, repositórios, ambientes, recuperação e integração |
| API | contrato, schemas, consumidores e testes HTTP |
| Serviço externo | integração, segredos, custos, limites e runbook |
| Segurança ou acesso | autenticação, autorização, privacidade e auditoria |
| UI/UX | páginas, acessibilidade, copy e testes de navegador |
| Qualidade | gates, scripts, critérios, relatório e CI |

## Fechamento

Antes de marcar uma entrega como concluída, confirmar critérios, testes, riscos, documentos afetados e pendências.

Pergunta obrigatória: **Existe alguma alteração no projeto que não esteja refletida em `/docs` ou no README?**
