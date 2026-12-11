# Kit portátil de documentação

Este kit transforma a estrutura documental deste projeto numa base reutilizável para outro site ou aplicação web. Ele documenta produto, arquitetura, decisões, qualidade, operação e execução sem transportar nomes, dados, métricas ou regras do projeto original.

## Como usar

1. Copie esta pasta para o novo repositório como `docs/` ou `docs/project/`.
2. Copie `PROJECT_DOCUMENTATION.md` para a raiz do novo repositório e renomeie-o para `README.md` se ainda não existir um README.
3. Substitua todos os campos entre `<PLACEHOLDER>`.
4. Remova as áreas opcionais que não se aplicarem; marque-as como `NÃO APLICÁVEL` com justificativa, em vez de inventar resultados.
5. Crie a primeira decisão arquitetural, a primeira tarefa e o primeiro plano de entrega antes de implementar comportamento.
6. Atualize a documentação na mesma alteração que muda código, contratos, dados ou operação.

## O que este kit inclui

```text
docs/
├── README.md                         entrada e mapa documental
├── PROJECT_DOCUMENTATION.md          guia do projeto
├── documentation-governance.md       fontes, estados e aprovação
├── product/                          problema, regras e roadmap
├── architecture/                     desenho técnico e decisões
│   └── adr/                          Architecture Decision Records
├── integrations/                     API, autenticação e serviços externos
├── quality/                          TDD, testes e gates
├── operations/                       ambientes, arranque e incidentes
├── tasks/                            tarefas e template
├── sprints/                          planos e relatórios por entrega
├── roadmap/                          dependências e rastreabilidade
├── audits/                           segurança, acessibilidade e revisão
├── external-actions/                 credenciais, fornecedores e ações humanas
└── knowledge/                        investigações, erros e lições aprendidas
```

## O que é obrigatório

- entrada documental e mapa de fontes;
- PRD ou descrição do produto;
- arquitetura e regras de dependência;
- contratos de API, quando houver API;
- política de qualidade e relatório de execução;
- instruções de operação e variáveis de ambiente;
- tarefas com critérios verificáveis;
- decisões arquiteturais para escolhas relevantes;
- rastreabilidade entre requisito, tarefa, código e evidência.

## O que é opcional

IA, sprints, autenticação, banco de dados, MegaBrain/knowledge base, auditorias especializadas e ações externas. A ausência deve ser declarada, nunca presumida como concluída.

## Estados e resultados

Estados de tarefa: `BACKLOG`, `READY`, `IN_PROGRESS`, `BLOCKED`, `REVIEW`, `DONE`.

Resultados de execução: `PASS`, `FAIL`, `BLOCKED`, `NOT_RUN`.

`NOT_APPLICABLE` é usado apenas para um critério realmente fora do escopo, sempre com justificativa. Serviço ou credencial obrigatória ausente é `BLOCKED`.

## Regra de portabilidade

Copie os templates e princípios. Não copie dados de produção, `.env`, chaves, fixtures específicas, relatórios com métricas antigas, `node_modules`, artefatos gerados ou regras do produto original.
