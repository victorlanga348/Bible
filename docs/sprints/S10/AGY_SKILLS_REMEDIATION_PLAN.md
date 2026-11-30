# S10-T005 — Correção dos 11 achados da auditoria

Autorização: pedido «resolva», após a auditoria de 2026-11-30. Uma tarefa, executada pelo Codex sem auxiliares. Branch: `fix/audit-findings`.

## Escopo e critérios

| Achado | Correção verificável |
| --- | --- |
| AUD-001 | Aviso de limitações usa os tokens semânticos existentes; texto com contraste >= 4,5:1 nos dois temas. |
| AUD-002 | Pesquisa bíblica mantém nome acessível também em ecrã estreito. |
| AUD-003 | Alternador móvel anuncia a próxima mudança de tema. |
| AUD-004 | Fechar a conta restaura o foco ao botão de origem; no menu móvel, ao lançador que permanece montado. |
| AUD-005 | As três relações aria-controls têm painéis existentes; só o painel ativo monta o conteúdo. |
| AUD-006 | Confirmação divergente fica inválida e ligada à mensagem; corrigir qualquer palavra-passe remove a divergência. |
| AUD-007 | Trechos ingleses usam a língua declarada da fonte; metadados editoriais ingleses recebem marcação própria, sem traduzir ou alterar citações. |
| AUD-008 | Criação recusada restaura o contexto do estudo anterior ainda apresentado. |
| AUD-009 | Skeleton fica estático com preferência por movimento reduzido, preservando a indicação de carregamento. |
| AUD-010 | Explicação principal usa linguagem simples; detalhes técnicos ficam disponíveis; limite continua sendo 500 bytes UTF-8. |
| AUD-011 | Pesquisa sem resultados apresenta a consulta e permite limpar, recuperar os trechos e regressar ao campo. |

## Implementação e validação

Adicionar regressões antes das alterações de comportamento e guardar a execução RED. Os achados visuais já têm reprodução nativa no relatório original; repetir com Chrome e CSS de produção após as correções. Executar testes afetados, cobertura frontend, análise estática/build e mutação pertinente. Não repetir backend/modelos cuja fonte permaneça idêntica. Integração de navegador usa PostgreSQL de teste independente e fixtures autênticas; chamadas externas de inferência ficam bloqueadas. Consentimento Google pessoal continua adiado.

Preferir atributos semânticos e tokens existentes: poucas mudanças, sem dependências, novos contratos ou alteração de corpus/modelos. Preservar a montagem condicional do conteúdo evita pedidos das abas inativas. Capturar o botão de origem explicitamente evita depender do foco implícito do navegador. Riscos principais: foco após mudança de sessão, navegação móvel e respostas assíncronas obsoletas; cobrir com regressões e navegador real. Alternativas descartadas: reescrever o diálogo global ou montar todos os conteúdos ocultos, por ampliarem o escopo e os pedidos em segundo plano.

Gates e encerramento do projeto continuam sujeitos às provas reais; corrigir estes achados não encerra automaticamente as restantes tarefas S10. Resultados e comandos serão registados no relatório de correções.
