# S10-T008 — Checkpoint da correção de geração

Data:2026-11-26. Estado: IN_PROGRESS, sem encerramento ou aprovação global dos gates.

## Resultado verificado

Codex corrigiu o pedido incompatível de formato e validou alternativas gratuitas após o fornecedor inicial devolver429. Configuração avaliada: `baidu/ernie-5.5-flash-preview:free`, prompt `five-questions-openrouter-v6`, esforço baixo, raciocínio excluído, orçamento4096, preço máximo0 e sem fallback/retry.

agy executou os testes; Codex reviu as vinte respostas com o texto canónico fornecido. [Evidência completa](evidence/T008-free-study-evaluation.json), incluindo contexto, créditos da edição, respostas, referências e hashes das fontes avaliadas.

| Passagem | HTTP | Tempo | Custo informado | Conteúdo |
|---|---|---|---|---|
| EST1:1 | 200 | 5402ms | 0 | PASS: situa a época sem inventar início de reinado |
| MAT5:9 | 200 | 5028ms | 0 | PASS: reconhece Deus no texto/contexto e propõe ação de paz |
| GEN1:1 | 200 | 5822ms | 0 | PASS: criação e humanidade do contexto, aplicação concreta |
| JHN3:16 | 200 | 8620ms | 0 | PASS: amor/dádiva/fé/vida eterna e aplicação pessoal |

Os42testes unitários afetados, typecheck/lint/build do backend passaram (`backend/reports/v6-gates-*.log`). O build real é `tsc -p tsconfig.build.json`. A chave pessoal autentica HTTP200; não há nova ação pessoal de configuração.

## Limites e conflito de âmbito descoberto

Este checkpoint avalia a sequência original de cinco perguntas. Foram encontradas alterações paralelas: seletor de livro/capítulo/versículo e [aditamento de autoria](T008_STUDY_SPEC.md#extensão-autorizada--quem-escreveu-2026-11-26), que define seis respostas para novas gerações. Essas alterações não foram criadas por este fluxo de correção e não foram sobrescritas.

Codex solicitou confirmação sobre a sequência atual e sobre outra sessão ativa, conforme a regra do AGENTS de esclarecer conflitos entre requisitos/contrato/código. Implementação adicional, fecho, commit e push ficam pendentes dessa coordenação. A prova de cinco respostas não certifica automaticamente a extensão de autoria.

O percurso Playwright isolado foi delegado antes da descoberta, com escrita limitada a testes/configuração/helper e relatórios. Ainda sem resultado verificável neste checkpoint. Cobertura/mutação finais e auditoria global não foram presumidas nem convertidas em PASS.

Os candidatos locais e NVIDIA anteriores continuam reprovados nos critérios registados em [T008_TEST_REPORT](T008_TEST_REPORT.md) e [contrato do fornecedor](T008_FREE_PROVIDER_SPEC.md). Resultados estruturais não substituem revisão semântica. A pequena ressalva genérica na resposta sobre Deus em MAT5:9 é uma nota de redação; a avaliação não garante todas as futuras respostas ou disponibilidade do serviço gratuito.
