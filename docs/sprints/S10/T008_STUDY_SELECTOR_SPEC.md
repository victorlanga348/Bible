# S10-T008 — Especificação: Seletor Canónico Estruturado para Estudo Bíblico

Data: 2026-11-26.
Status: VALIDADO.

Atualização2026-11-28: a aproximação «Todos os capítulos» → primeiro versículo foi substituída pelo pedido explícito de livro inteiro em [S10-T009](T009_BOOK_STUDY_SPEC.md). O texto abaixo preserva o contrato anterior; a geração integral segue T009, com referência de livro e todos os capítulos/versículos.

## 1. Problema e Motivação
A geração de estudo estruturado exigia a introdução textual livre de referências bíblicas (ex: `GEN 1:1-3`), causando atrito de uso e suscetibilidade a erros de digitação. É necessária uma experiência estruturada com blocos de seleção que reflitam a ordem canónica e permitam estudos de versículos específicos ou estudos gerais.

## 2. Decisões de Negócio Aprovadas
1. **Opção "Todos os Versículos" (Estudo de Capítulo Completo)**:
   - Ao selecionar um capítulo e a opção "Todos" no versículo, o seletor calcula e envia a referência do capítulo integral (ex: `GEN 1:1-31`).
   - O gerador de IA (`FreeStudyReading`) suporta o capítulo integral quando a passagem coincide com o capítulo todo e não excede 16.000 bytes.
2. **Opção "Todos os Capítulos" (Estudo Geral do Livro)**:
   - Ao selecionar a opção "Todos" no capítulo, o seletor direciona o estudo para o capítulo introdutório (ex: `GEN 1:1`), exibindo um indicador visual de "Visão Geral do Livro".
   - O bloco de versículos é fixado para estudo geral do capítulo inicial ou referência padrão.

## 3. Arquitetura da UI (Frontend)
No componente `StudyView` (`frontend/src/features/studies/study-view.tsx`):
- **Bloco Livro** (`aria-label="Livro"`):
  - Utiliza `useBooks('porbr2018')`.
  - Divide opções em `<optgroup label="Antigo Testamento">` (1-39) e `<optgroup label="Novo Testamento">` (40-66).
  - Padrão: Livro da referência inicial ou `GEN`.
  - Ao mudar o livro: reajusta o capítulo para 1 e atualiza versículos.
- **Bloco Capítulo** (`aria-label="Capítulo"`):
  - Opções: "Todos" (`all`) + capítulos `1..chapterCount`.
  - Padrão: Capítulo da referência inicial ou 1.
  - Ao mudar o capítulo: recarrega versículos via `usePassage`.
- **Bloco Versículo** (`aria-label="Versículo"`):
  - Opções: "Todos" (`all`) + versículos `1..verses.length`.
  - Desabilitado ou fixado em `all` quando capítulo for `all`.
- **Badge Indicativo**:
  - Exibe a referência normalizada gerada (ex: `GEN 1:1-31`) e, quando capítulo for `all`, badge "Visão Geral do Livro".
- **Botão Gerar Estudo**:
  - Aciona mutação com a referência canónica resolvida.

## 4. Ajustes no Backend
- Em `backend/src/infrastructure/study-reading-prompt.ts`:
  - Permitir seleções de capítulo integral no contexto completo (`fullChapter = true`) até 16.000 bytes quando a passagem for o capítulo inteiro.
