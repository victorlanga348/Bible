# S10-T005 — varreduras com skills importadas do agy

Pedido do utilizador2026-11-30: aceder às skills existentes no PC, copiá-las para Codex e executar pessoalmente varreduras conforme cada skill. Codex trabalha sozinho; não lançar agy/subagentes, instalar dependências do projeto, publicar serviços ou consumir nova inferência. Branch chore/agy-skills-audit, base main3ef6eb4. É diagnóstico documentado; alterações comportamentais futuras exigem critério e RED/GREEN, sem confundir uma varredura com correção ou fecho do projeto.

## Inventário e importação

Fonte ativa: ~/.gemini/config/skills,44pastas fora de.system. Preservar integralmente as versões originais num arquivo externo ao repositório e conferir hashes. Não copiar histórico de conversas, credenciais, perfis de navegador, caches ou skills internas dependentes do runtime agy. Catálogos em scratch não equivalem a skills ativas instaladas.

42cópias instaladas em ~/.codex/skills; impeccable/ui-ux-pro-max já eram idênticas e são reutilizadas. Versões anteriores frontend-design/taste-skill preservadas, variantes importadas com prefixo agy-. Recursos necessários de design-auditor, dark-pattern-audit e neo-user-journey obtidos dos autores por commits fixos. Mudanças de compatibilidade registadas separadamente: YAML, nome, metadata, política de invocação e alternativa Chrome/CDP ao MCP específico. Não transformar padrões pessoais de terceiros em autorização para reorganizar backend/frontend ou trocar a stack aprovada.

O validador Python fornecido não arrancou por faltar PyYAML. Sem instalar biblioteca nova, usar o parser js-yaml existente para conferir estrutura/nome/descrição e relatar recursos ausentes; não alegar execução positiva do validador Python. Fontes originais e quatro skills anteriores ficam preservadas.

## Método e critérios

1. Matriz das44skills: aplicada, aplicada parcialmente, não aplicável ou bloqueada, com motivo e evidência. Arte/vídeo/shaders/Stitch/Figma/Storybook/marketing B2B não geram tarefas artificiais para um leitor bíblico web.
2. Análise estática dirigida de formulários/autenticação, navegação/pesquisa, estados vazios/erro/carregamento, tokens/temas, microcopy, movimento, contraste e possíveis padrões enganadores. Citar ficheiro/linha, confirmar contexto e deduplicar causas. Não tratar matches de regex como defeitos confirmados.
3. Chrome instalado e Playwright/CDP: páginas principais, diálogos, dados técnicos próprios e layouts375/1366px, claro/escuro; complementar320/768px e zoom quando necessário. Conferir nomes acessíveis, labels/ARIA, teclado/foco/Escape, overflow e alvos de toque. Capturas e árvore de acessibilidade são evidência parcial, não certificação WCAG ou teste físico de dispositivo.
4. Aplicação/API/PG reais em recursos próprios e alvo biblia_test/biblia_test confirmado. Nenhuma escrita em dados pessoais. Estudos reais anteriores podem ser fixtures de auditoria identificadas; não alegar geração nova nem inferência quando se reutiliza um documento. Bloquear e contabilizar qualquer nova chamada externa de IA.
5. Desempenho em build de produção: rede, recursos, paints/LCP/CLS locais e métricas CDP. Sem Lighthouse/INP de campo inventados; ausência de ferramenta/insight fica NOT_RUN. Consultar definições atuais em documentação primária.
6. Registo de dívida com severidade, frequência e esforço, prioridades verificáveis e limites. Resultados por skill/critério, sem PASS universal ou fecho dos gates pendentes por esta auditoria.

Preservar app existente5173/3000, stashes e outros worktrees. Encerrar somente Chrome/API/frontend/contentor de teste próprios e devolver estado inicial. Relatório sanitizado em /docs, artefactos brutos ignorados; validar links/segredos/diff antes de commit/push normal autorizado. TDD não aplicável à análise documental sem alteração de comportamento; os scripts diagnósticos devem efetivamente executar e distinguir falhas do harness das do produto.
