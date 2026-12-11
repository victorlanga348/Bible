# Política de qualidade

Adapte os gates à stack real, mas mantenha a separação entre requisito, execução e evidência.

1. **Especificação:** escopo, contratos e dependências aprovados.
2. **Testes:** comportamento testado antes da implementação quando aplicável.
3. **Estática/build:** typecheck, lint, build e regras arquiteturais.
4. **Integração:** banco, HTTP e serviços reais quando afetados.
5. **Cobertura/mutação:** limiares definidos antes da execução; sobreviventes analisados.
6. **Segurança/acessibilidade:** controlos adequados ao risco.
7. **Governança:** documentação, rastreabilidade, operação e revisão sincronizadas.

Defina os limiares do novo projeto em `<PROJECT_THRESHOLDS>`. Não copie métricas históricas nem declare PASS sem um comando executado.
