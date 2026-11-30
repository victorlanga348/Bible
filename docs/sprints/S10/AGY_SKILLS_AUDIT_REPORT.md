# S10-T005 — auditoria com as skills do agy

Atualização após o pedido «resolva»: os11achados abaixo foram corrigidos e os critérios funcionais repetidos no Chrome. Consultar [correções, regressões e gates atuais](AGY_SKILLS_REMEDIATION_REPORT.md). As medições, pontuações e achados deste relatório permanecem o retrato anterior à correção; não representam o estado posterior.

## Relatório de auditoria de design

| Campo | Valor |
|---|---|
| Pedido | Copiar as skills do agy e executar pessoalmente varreduras pertinentes |
| Autor da execução | Codex, sem lançar agy ou subagentes |
| Data |2026-11-30 |
| Fonte da aplicação |3ef6eb442baf940b443220b4dd9f238100b265cf; aplicação não alterada por esta auditoria |
| Tipo | Código React/TypeScript/CSS, build de produção, Chrome/CDP, NestJS e PostgreSQL de teste reais |
| Confiança | Alta nos achados reproduzidos; notas de design são heurísticas, não medição de conformidade global |
| Escopo | Bíblia, estudos, fontes, histórico, conta, assistente, notas e referências; claro/escuro;320/375/683/768/1366px |
| Plano anterior |[AGY_SKILLS_AUDIT_PLAN](AGY_SKILLS_AUDIT_PLAN.md) |
| Evidências |[Manifesto sanitizado](evidence/AGY_SKILLS_AUDIT_20261130.json) |

**Veredito de integridade:** a identidade editorial e o sistema de componentes são coerentes com PRODUCT.md; o detector em seis ficheiros devolveu `[]`. Isso não aprova acessibilidade ou comportamento: a inspeção e o navegador confirmaram os problemas abaixo, que o detector não identifica.

Resultado: **11achados deduplicados**, quatro bloqueadores do objetivo WCAG A/AA, dois problemas críticos de utilização, dois avisos e três oportunidades menores. Nenhum achadoP0 de perda de dados/segurança foi demonstrado. Este relatório entrega diagnóstico e critérios de correção; não apresenta os achados como corrigidos nem fecha S10-T005.

## Pontuação e critérios

Método importado de design-auditor, com dedução por causa distinta: **100 − (4 × 12) − (2 × 8) − (2 × 4) − (3 × 1) =25/100**. A nota é um índice heurístico dos achados neste escopo, não uma percentagem de funcionalidades quebradas, um score Lighthouse ou um parecer legal. «Bloqueador» refere-se ao objetivo de acessibilidade definido pelo projeto; não se infere aplicação de legislação ao uso pessoal local.

Subíndice de acessibilidade dos achados normativos, foco, ARIA e erro de formulário, incluindo a oportunidade de redução da pulsação: **100 −48 −8 −8 −1 =35/100**. O problema de contexto/seleção e as duas sugestões de microcopy não entram nesse subíndice.

| Categoria avaliada | Nota heurística/10 | Evidência principal |
|---|---:|---|
| Tipografia |8 | Famílias de leitura/editorial/UI coerentes; legível nas capturas estreitas |
| Cor e contraste |3 | AUD-001: aviso de limitações claro quase ilegível |
| Espaçamento e layout |8 | Refluxo sem overflow documental nos tamanhos observados |
| Hierarquia visual |8 | Texto bíblico, estudo e painéis distinguíveis; sem redesign |
| Consistência |7 | Tokens comuns, com exceção cromática no aviso das fontes |
| Acessibilidade |3 | AUD-002/003/004/005: nomes, foco e relações ARIA |
| Formulários |6 | Labels/required presentes; erro de confirmação não associado ao campo |
| Movimento |7 | Sem bloqueio de tarefas; pulsação continua com reduced-motion |
| Tema escuro |8 | Nenhum candidato de contraste nos estados escuros medidos |
| Responsividade |8 |320–1366px e navegação por toque emulado; sem dispositivo físico |
| Vazio/carregamento/erro |4 | AUD-008: falha de geração deixa dois contextos incompatíveis |
| Microcopy |7 | Ações claras em geral; unidades/jargão e zero-resultados podem melhorar |
| Idiomas |4 | AUD-007: prosa inglesa herda pt-BR; RTL fora do escopo atual |
| Elevação e sobreposição |8 | Diálogos distinguíveis; retorno de foco avaliado separadamente |
| Ícones |4 | Família consistente; dois controlos móveis sem nome |
| Navegação |7 | Skip link/tabs funcionam; relações entre tabs e painéis incompletas |
| Tokens |7 |35tokens definidos; exceção amber em fontes, não ausência de sistema |
| Design ético |9 | Nenhum padrão enganador sustentado pela análise estática |
| Heurísticas de utilização |6 | Recuperação de erro/contexto e orientação por teclado precisam de correção |

O radar interativo previsto na skill não está disponível neste contexto; a tabela conserva todas as notas e observações. Não foi inventado histórico/delta de uma auditoria anterior.

Perfil técnico impeccable, com outra escala: acessibilidade1/4, desempenho3/4, temas2/4, responsividade3/4, integridade3/4 = **12/20**. As duas escalas não são intercambiáveis e não representam gates aprovados.

## Bloqueadores do objetivo de acessibilidade

### AUD-001 — aviso das fontes ilegível no tema claro — P1

Dois textos do mesmo aviso mediram **1,187667735:1** e **1,021077719:1**, para12,8px e mínimo4,5:1. A captura foi inspecionada: os textos amarelos quase desaparecem no fundo claro. Causa: classes amber concebidas para fundo escuro, sem variante por tema, em [sources-view.tsx](../../../frontend/src/features/sources/sources-view.tsx#L162). O tema escuro não reproduziu esse candidato. Critério: [WCAG1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html). Corrigir usando os tokens semânticos de aviso já existentes e medir novamente os dois textos após composição alfa, nos dois temas. Um achado, dois nós; não descontar duas vezes a mesma causa.

### AUD-002 — botão de pesquisa bíblica sem nome no móvel — P1

Em375px, a árvore de acessibilidade devolve um button com nome vazio. O SVG é decorativo e o único texto, «Ir», usa hidden sm:inline. [reference-search.tsx](../../../frontend/src/features/canon/reference-search.tsx#L63), artefacto reader-mobile-unnamed.json. Critério: [WCAG4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html). O nome da ação deve permanecer programático em320/375px e no desktop; verificar a árvore AX com CSS real, pois um teste sem media queries pode deixar o span visível e esconder a regressão.

### AUD-003 — alternância de tema sem nome no menu móvel — P1

O botão existe e muda o tema, mas contém apenas Sun/Moon, sem nome acessível. A reprodução inicial falhou ao procurar o nome usado no desktop; inspeção do DOM/AX confirmou a diferença, em vez de concluir que faltava a funcionalidade. [shell.tsx](../../../frontend/src/shared/ui/shell.tsx#L313), mobile-theme-button.html/mobile-menu-light.json. Mesmo critério WCAG4.1.2. Atribuir um nome que identifique a ação/destino e confirmar que atualiza após alternar o tema.

### AUD-007 — blocos ingleses sem indicação de idioma — P1

A página declara pt-BR; a prosa inglesa de limitações herda pt-BR e não tem lang próprio. Os blocos de proveniência e excertos ingleses seguem a mesma montagem sem marcação de idioma, em [sources-view.tsx](../../../frontend/src/features/sources/sources-view.tsx#L143). Evidência english-language-markup.json e código dos blocos143/166/222. Não é apenas o título próprio da obra: há parágrafos completos. Critério: [WCAG3.1.2](https://www.w3.org/WAI/WCAG22/Understanding/language-of-parts.html). Identificar o idioma dos textos admitidos, conservando os bytes/proveniência; não traduzir nem substituir silenciosamente a fonte autêntica.

## Problemas críticos de utilização

### AUD-004 — fechar o diálogo de conta perde o foco — P1

Doze passos Tab permaneceram dentro do diálogo e Escape fechou-o, mas o foco terminou em BODY, em vez de regressar ao acionador. [shell.tsx](../../../frontend/src/shared/ui/shell.tsx#L49); account-dialog-keyboard-and-errors contém focusRestored=false. Repetição pontual em produção confirmou o resultado500msdepois, tanto com Escape como com o botão Fechar; APIs totalmente substituídas por fixtures offline nessa confirmação, sem base de dados pessoal. O ciclo de abertura controlada não fornece retorno ao botão que abriu a conta. Critério de correção: abrir por teclado, fechar por Escape/botão e retomar no mesmo acionador, sem deslocar a leitura para o início da página. Não atribuir este problema automaticamente a todos os diálogos não testados.

### AUD-008 — geração recusada conserva o estudo e perde o contexto — P1

Depois de abrir NUMversão1, pedir GEN1:2 e receber uma recusa técnica503, Números/seis respostas continuam no centro, mas o painel pede para abrir um estudo e desativa a pergunta. O documento guardado continua200/versão1. Reprodução em generation-rejected-old-study.png/json; recusa de catálogo simulada e identificada, sem fornecedor real. Causa: [study-view.tsx](../../../frontend/src/features/studies/study-view.tsx#L172) limpa onStudyChange antes de criar e o catch não restaura o estudo anterior. A correção anterior de revisão não cobre este caminho de criação. Critério: preservar/restaurar estudo, versão e contexto coerentes após recusa de nova criação, com RED/GREEN e proteção existente contra respostas obsoletas; nenhuma nova gravação ou inferência automática.

## Avisos

### AUD-005 — tabs apontam a painéis ausentes — P2

Os três controlos têm aria-controls, mas só o painel ativo é montado; dois IDs ficam sem destino nos estados observados. [context-panel.tsx](../../../frontend/src/features/assistant/context-panel.tsx#L155), ramos condicionais de panel-assistant/panel-notes/panel-links. As teclas ArrowRight/Home/End e aria-selected funcionaram. Preservar esse comportamento e tornar as relações válidas também para as tabs inativas. Registo como relação ARIA incompleta; não inventar uma falha de teclado que não ocorreu.

### AUD-006 — confirmação incorreta não associada ao campo — P2

O erro de palavras-passe diferentes aparece em role=alert, mas o campo de confirmação mantém aria-invalid e aria-describedby ausentes. [password-sign-in.tsx](../../../frontend/src/shared/auth/password-sign-in.tsx#L88). A mensagem é anunciável; o problema é reencontrar a causa ao regressar ao campo. Associar a mensagem persistente e o estado inválido ao campo pertinente, limpando-os quando corrigido; manter labels, autocomplete e proteção de sessão existentes. Não chamar isto ausência total de validação.

## Oportunidades menores

| ID | Observação e evidência | Melhoria verificável |
|---|---|---|
| AUD-009/P3 |18pulsos de opacidade de2000ms/infinita durante carregamento, também com reduced-motion; [skeleton.tsx](../../../frontend/src/shared/ui/skeleton.tsx#L10) | Preferir uma alternativa calma sem perder a indicação de carregamento. Opacidade não é automaticamente animação espacial proibida; não declarar violação AA/AAA só por este achado. |
| AUD-010/P3 |«RAG Extrativo Determinístico (Qwen3-1.7B)» e contadores em bytes exigem conhecimento técnico no painel principal | Separar ação/limite compreensíveis de detalhe técnico opcional, preservando os limites reais deUTF-8 e a distinção de IA histórica. Não trocar bytes por caracteres de forma incorreta. |
| AUD-011/P3 |Zero-resultados não repete a pesquisa nem oferece reset dedicado; a query permanece e apagar o texto recupera resultados | Explicitar o termo pesquisado e uma forma de limpar, sem inventar autocomplete/ranking ou novos endpoints fora do contrato. |

## Dívida e prioridade de remediação

Frequência significa pontos de implementação observados, não utilizadores afetados. Esforço é estimativa relativa:1=pequeno,2=médio. Score auxiliar = severidade(3crítico/2moderado/1menor) × frequência / esforço. Tratar P1 antes de ordenar P2/P3 pelo score.

| Grupo | Categoria de dívida | Frequência | Esforço | Score auxiliar | Estado |
|---|---|---:|---:|---:|---|
| AUD-001 | Visual/acessibilidade: duas classes de texto no aviso |2 |1 |6 | OPEN |
| AUD-002/003 | Acessibilidade: dois controlos distintos |2 |1 |6 | OPEN |
| AUD-007 | Acessibilidade/conteúdo: três pontos de montagem ingleses |3 |2 |4,5 | OPEN |
| AUD-004 | Comportamento de foco de um diálogo reproduzido |1 |2 |1,5 | OPEN |
| AUD-008 | Estado/contexto após uma operação de criação |1 |2 |1,5 | OPEN |
| AUD-005 | Relações ARIA de três tabs |3 |1 |6 | OPEN |
| AUD-006 | Estado/descrição do campo de confirmação |1 |1 |2 | OPEN |
| AUD-009/010/011 | Movimento e clareza, três oportunidades |3 |1 |3 | OPEN |

Sugestões de fluxo impeccable: harden para estado/foco/ARIA, colorize para o aviso mantendo a identidade, clarify para os textos e adapt para confirmar controlos estreitos; polish apenas depois das correções verificadas. A auditoria pode ser repetida por área após cada correção. A investigação não autoriza redesign nem a adoção de estruturas server/UX de outra skill.

## O que funcionou e falsos positivos descartados

- Skip link recebeu foco e Enter focou MAIN/main-content com outline; tabs responderam às setas/Home/End; guardar uma nota técnica funcionou em PostgreSQL real.
- Nenhum overflow documental nos estados320/375/683/768/1366px. Capturas estreitas foram inspecionadas e a navegação por tap foi sintetizada num contexto Chrome hasTouch/isMobile; não é um aparelho físico nem teste de swipe/drag.
- No conjunto escuro observado não surgiram candidatos de contraste. No claro, o problema confirmado concentra-se no aviso de fontes; não declarar toda a aplicação conforme por isso.
- Controlos abaixo de44px são candidatos ergonómicos, não falhas AA automáticas. Os alvos abaixo de24px exigem rever as exceções de espaçamento/inline/equivalência de [WCAG2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html); não foram promovidos a violações só pela dimensão.
- A análise encontrou cinco varnames sem definição em App.css. Esse ficheiro não é importado e os cinco nomes não existem no CSS de produção: candidatos descartados, sem erro de tema atribuído.35tokens definidos/35referências dos caminhos ativos resolvem neste inventário.
- O rastreio de padrões enganadores não encontrou evidência suficiente para reportar coerção, falsa urgência, subscrição oculta ou custos escondidos. Login para dados privados não foi tratado como forced action. A pesquisa estática não certifica comportamentos operacionais externos ao repositório.

## Desempenho, execução e limites

Chrome158.0.8127.38/produção em5174, API32123 e biblia_test/biblia_test. Uma amostra local sem throttling/cache de rede: LCP812ms, soma de layout shifts sem interação0,093194488, TTFB4,8ms, zero long tasks observados; trace2026eventos. A soma da janela curta não é uma medição CrUX/INP de campo. Definições consultadas em [Web Vitals](https://web.dev/articles/vitals) e [Chrome DevTools](https://developer.chrome.com/docs/devtools/performance). Não há score Lighthouse, análise automática de todos os insights ou benchmark em telemóvel físico.

Os sete assetsJS/CSS do build totalizam517760bytes sem compressão; é tamanho de ficheiro, não tráfego medido. encodedDataLength em Network.responseReceived representa uma fase incompleta da resposta e não foi usado como tamanho do bundle. As três famílias de fontes têm utilização observada; não foi recomendada remoção sem prova. O resultado local não fundamenta uma alteração de cache/hosting ou promessa de velocidade fora deste PC.

48checks brutos:37execuções PASS/11FAIL preservados. PASS significa que a recolha/observação correu, não que a aplicação passou WCAG: alguns checks PASS contêm focusRestored=false/contextCleared=true. As falhas incluem preparação com drawer aberto, nome de tema inexistente no móvel, menu deixado aberto, seletor «Abrir estudo NUM» quando o botão se chama «Abrir», texto de versículo assumido e painel contextual fechado. Foram resolvidas pela inspeção/seleção correta; o nome ausente do tema foi confirmado como achado real. A recuperação do leitor foi conferida contra o cânone admitido, sem inventar texto bíblico. Nenhum FAIL bruto foi reescrito.

A primeira migração tentou correr antes de o PostgreSQL estar pronto; falhou. pg_isready confirmou readiness e a repetição aplicou10migraçõesapp/1ai. Não conta como RED de comportamento nem foi escondida. Dois estudos/resultados reais anteriores serviram como fixtures identificadas; uma resposta foi reproduzida por double de transporte e uma recusa503foi simulada. **Zero inferências externas novas**. Sem participantes humanos, SUS/NPS, pesquisa Cookiy ou avaliação semântica nova. Google pessoal continua adiado.

Browser/API/preview encerrados com CLOSED/exit0,5174/32123livres; contentor de teste devolvido a parado.5173/3000e serviços alheios preservados. Artefactos locais em reports/agy-skills-browser-20261130:49capturas,42JSONs e umHTMLdiagnóstico;92digests no manifesto. Fonte de produção permanece3ef6eb4. Cobertura/mutação/CI anteriores mantêm o seu estado separado; não repetir os mesmos gates por alterações apenas documentais nem declarar o projeto DONE.

## Instalação e aplicação por skill

Fonte ~/.gemini/config/skills:44skills fora de.system.42copiadas e2já idênticas reutilizadas; as quatro skills anteriores do Codex ficaram preservadas. As variantes diferentes frontend-design/taste-skill usam prefixo agy-. Arquivo de originais e manifesto completo em ~/.codex/imports/agy-skills-20261130; hashes conferidos contra todas as44fontes ativas, sem as modificar.13pacotes upstream foram completados por commits fixos, incluindo recursos de skills que não se aplicam a este projeto. Não foram copiados históricos, perfis, segredos ou runtime interno do agy.

Adaptações: nomes/YAML/metadados, política explicit-only existente do dark-pattern-audit, alternativa Chrome/CDP no cloudflare-web-perf e delimitação dos padrões pessoais de terceiros. A cópia local de governance continha um README genérico; foi substituída pelo SKILL correto do autor, preservando o original no arquivo. Validação estrutural com js-yaml existente:44entradas sem erros. Validador Python original BLOCKED por PyYAML ausente; não foi instalado como dependência do projeto. impeccable conserva o campo version preexistente, reportado como aviso do validador simplificado, sem alterar a skill nativa.

software-ux-research conserva35links ausentes porque o upstream devolveu404; nenhum fork substituto foi inventado. ui-ux-pro-max tem data/scripts como ficheiros-pointers na instalação já existente: checklist usado, busca automática NOT_RUN. As skills instaladas podem ser descobertas pelo Codex no próximo turno; nesta execução foram lidas diretamente dos caminhos locais. **Aplicada** significa o procedimento pertinente executado neste escopo; **parcial** significa apenas a parte indicada, sem afirmar execução de todas as capacidades.

| Skill | Aplicação nesta auditoria |
|---|---|
| algorithmic-art | N/A: nenhuma arte procedural |
| animate-skill | Parcial: carregamento/reduced-motion, sem criar efeitos |
| brandkit | N/A: nenhuma marca externa solicitada |
| canvas-design | N/A: nenhuma peça gráfica solicitada |
| cloudflare-web-perf | Aplicada: trace/rede/DOM/AX e métricas locais via adaptaçãoCDP |
| color-expert | Parcial: contraste e composição alfa; sem criação de paleta |
| content-strategy | Aplicada: cânone/IA/notas/proveniência/ajuda e fontes de verdade |
| copywriting-skill | N/A: campanha/SEO/comercial; microcopy coberta pela skill específica |
| css-animation-skill | N/A: sem demo/walkthrough animado a criar |
| dark-pattern-audit | Aplicada: catálogo e código/copy estáticos, sem padrões comprovados |
| design-auditor | Aplicada:19categorias pertinentes, deduplicação e notas heurísticas |
| design-brief | N/A: sem novo briefing/redesign; PRODUCT/plano existentes usados |
| design-consultation | N/A: sem sistema visual novo |
| design-debt-audit | Aplicada: registo/priorização e critérios acima |
| design-html | N/A: sem implementar mockup/HTML de produto |
| design-impact-reporting | Parcial: baseline técnico; sem métricas humanas/comerciais inventadas |
| design-review-garrytan | N/A: fluxo de reparação/gstack fora do diagnóstico; revisão coberta pelos perfis aplicados |
| design-system-governance | Parcial: projeto pessoal/SSOT/gates; não criar processos multiequipa |
| design-tokens-skill | Parcial: CSS/aliases; DTCG sem ficheiro correspondente é N/A |
| extract-design-md | N/A: sem output Google Stitch |
| fixing-accessibility | Aplicada: nomes, foco, teclado, relações, forms e contraste |
| format-storybook | N/A: Storybook não faz parte do projeto |
| frontend-design | N/A nesta fase: criação/redesign; variante agy-frontend-design preservada para uso futuro |
| impeccable | Aplicada: contexto, cinco dimensões, detector e resultado renderizado |
| information-architecture-and-navigation | Parcial: menus/contexto/tabs; sem card sorting humano |
| interfaces-that-feel | Parcial: feedback/recuperação; sem atribuir emoções a participantes inexistentes |
| make-interfaces-better | Parcial: tipografia/transições; impacto não medido não vira defeito |
| mobile-app-design | Parcial: web estreita e toque emulado; iOS/Android nativos N/A |
| neo-user-journey | Aplicada: percursos Playwright e walkthrough técnico, sem pesquisa humana |
| p5js-hermes | N/A: sem p5.js |
| plan-design-review | N/A: nenhum plano de nova UI/redesign |
| product-position | N/A: sem posicionamentoB2B/SaaS |
| project-standards | Parcial: checks compatíveis; sem trocar stack/diretórios aprovados |
| remotion-best-practices | N/A: sem vídeo/Remotion |
| search-ux | Aplicada: query/zero-resultados/recuperação |
| shader-dev | N/A: sem WebGL/GLSL |
| software-ux-research | Parcial: método local; referências upstream404e pesquisa humana não executados |
| taste-design-stitch | N/A: sem Stitch |
| taste-skill | N/A: sem nova direção estética; variante agy-taste-skill copiada |
| ui-ux-pro-max | Parcial: checklist; busca automática indisponível no pacote existente |
| user-research-cookiy | N/A: sem entrevistas/Cookiy ou envio de dados |
| ux-writing-skill | Aplicada: ações/erro/vazio/ajuda |
| wiggle-claude-skill | N/A: sem animação de logótipo/Lottie/GIF |
| work-with-design-systems | N/A: fluxo Figma sem ficheiro/sessão Figma |

Totais:10aplicadas,12parciais,22não aplicáveis ao pedido atual. A biblioteca importada é sobretudo de design/UX; não substitui pentest, mutação, avaliação de IA ou os sete gates do projeto.

## Fecho da auditoria

Pergunta de governança: **Existe alguma alteração no projeto que não esteja refletida em /docs ou no README?** Plano, importação/adaptações, matriz44, resultados/limites e dívida foram registados; fontes da aplicação permanecem intactas. Auditoria documental e commit/push normal serão conferidos na entrega. A etapa de varredura está documentada; os achados e gates de encerramento permanecem abertos.

Validação documental final:8ficheiros,7Markdown/75links locais, zero destinos ausentes, zero padrões de credenciais/JWT privados encontrados e git diff--check PASS. Apenas documentação foi adicionada/alterada no repositório. Stashes e worktrees existentes preservados. Consulta CI17:53UTC da fonte3ef6eb4: [contas46466294713](https://github.com/victorlanga348/Bible/actions/runs/46466294713) SUCCESS; [backend46466294829](https://github.com/victorlanga348/Bible/actions/runs/46466294829) e [frontend46466294638](https://github.com/victorlanga348/Bible/actions/runs/46466294638) IN_PROGRESS, sem aprovação presumida.
