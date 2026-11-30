# ADR-0014 — Autoria editorial separada da reflexão gerada

2026-11-28. Decisão delegada ao Codex pelo pedido de corrigir «Quem escreveu?» em todos os livros. A decisão foi fixada no [contrato T010](../../sprints/S10/T010_AUTHORSHIP_SPEC.md) antes do código; esta ADR conserva a justificação. Estado de implementação/gates no [relatório](../../sprints/S10/T010_TEST_REPORT.md).

## Contexto

O gerador só podia usar a seleção bíblica, o que confundia ausência de assinatura nesse trecho com desconhecimento da autoria tradicional do livro. A resposta sobre Números omitia Moisés. Permitir ao modelo inventar autoria de memória não resolveria a falta de fundamento.

## Decisão

O módulo Study mantém um catálogo editorial documentado dos66livros, acedido pela Application através de um port. Resumos originais e referências bibliográficas são locais; autoria tradicional, identificação textual, composição coletiva e autor desconhecido são categorias distintas. A resposta não exige chamada de IA, pesquisa em produção ou nova infraestrutura.

As cinco reflexões permanecem geradas a partir do texto fornecido. A pergunta de autoria é montada separadamente; novos documentos conservam o resumo curado. A vista de documentos antigos apresenta a informação editorial atual, com fontes/catalogVersion, sem atualizar a versão ou o JSONB histórico. Essa distinção é explícita na interface e no contrato de `StudyView`.

Não se altera a propriedade de tabelas, a política das fontes históricas, o cânone ou os contratos de conta/workspace. O catálogo não é um corpus de comentários enviado ao modelo. Apenas factos bibliográficos resumidos e links são distribuídos; textos integrais consultados ficam fora dos artefactos versionados.

## Consequências e alternativas

A autoria torna-se consistente e pode ser corrigida em estudos já guardados sem gastar quota. Exige manutenção/revisão das referências e não cria consenso histórico onde existe controvérsia. A vista editorial pode evoluir, mas os documentos originais permanecem auditáveis.

Rejeitados: inferir autor a partir de personagens, tratar tradição como certeza universal, regenerar todo o histórico ou reescrever silenciosamente snapshots. A revisão deste catálogo deve conservar fontes, classificação e compatibilidade da API.
