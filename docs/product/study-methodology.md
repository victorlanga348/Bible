# Metodologia de estudo

Estado: princípios definidos; organização abaixo proposta para a [spec de estudo](../specs/structured-study.md).

## Percurso proposto
1. Identificar a passagem, o cânone e a edição disponíveis, sem assumir equivalências entre versões.
2. Separar a apresentação do texto bíblico autorizado do comentário gerado.
3. Situar contexto imediato, género literário e progressão do argumento do livro.
4. Investigar contexto histórico e cultural; indicar evidências e lacunas.
5. Analisar autoria, destinatários e propósito, distinguindo atribuições tradicionais, hipóteses e pontos documentados.
6. Comparar passagens quando pertinente; justificar relações e limitações.
7. Apresentar interpretações relevantes sem fabricar simetria entre posições nem alegar consenso sem base.
8. Distinguir alegações históricas de leituras messiânicas e escatológicas.
9. Listar fontes e limites da análise; permitir perguntas de continuação.

## Disciplina epistemológica
A classificação deve ser compreensível ao utilizador: facto documentado, inferência, tradição interpretativa ou hipótese. Não exige percentagens de confiança inventadas.
Quando não houver suporte suficiente, dizer o que falta e limitar a conclusão. Citação presente não basta: a fonte precisa sustentar a afirmação associada.

## Seis perguntas do estudo pessoal

O utilizador especificou em2026-11-26 a sequência que faltava no percurso implementado e acrescentou «Quem escreveu?». O incremento [S10-T008](../sprints/S10/T008_STUDY_SPEC.md) passa a organizá-lo por:

| Pergunta | Objetivo |
|---|---|
| Quem escreveu? | Autoria do livro segundo catálogo documentado: atribuição tradicional, identificação textual, coleção de autores ou autoria desconhecida |
| Qual é o contexto? | Contextualização |
| O que o texto quer transmitir? | Interpretação |
| O que aprendo sobre Deus? | Conhecimento de Deus |
| O que aprendo sobre o ser humano? | Reflexão |
| Como posso aplicar na minha vida? | Transformação |

As cinco perguntas de reflexão devem relacionar-se com a passagem selecionada e indicar os versículos usados. A correção [S10-T010](../sprints/S10/T010_AUTHORSHIP_SPEC.md), solicitada em2026-11-28, trata a autoria separadamente: o catálogo local dos66livros apresenta a atribuição conhecida e as fontes bibliográficas, sem depender de uma assinatura no trecho escolhido. Números identifica Moisés como autoria tradicional; Hebreus conserva autor desconhecido; Salmos e Provérbios reconhecem a coleção de autores. A classificação distingue tradição e identificação textual, sem inventar consenso. Não confundir autor, personagem, escriba e tradutor, nem usar versículos próximos como prova de uma atribuição bibliográfica.

A informação de autoria revista é mostrada também em estudos antigos, sem nova inferência ou alteração do documento histórico. Nas vistas de leituras antigas de cinco perguntas, pode anteceder as cinco respostas preservadas. As restantes respostas, notas e versões mantêm-se. Contextualização textual não equivale a comprovação de autoria, data ou contexto histórico; uma reflexão teológica ou aplicação não recebe automaticamente a classificação de facto documentado. A implementação e as verificações estão no [relatório T010](../sprints/S10/T010_TEST_REPORT.md).

## Revisão de qualidade

O [assistente de estudo T011](../sprints/S10/T011_STUDY_QUESTIONS_SPEC.md) permite perguntar sobre a versão aberta, incluindo todos os capítulos quando é livro inteiro. Respostas usam o mesmo texto conservado e mostram as citações canónicas; perguntas de autoria recebem o catálogo revisto. A investigação extrativa em Josefo continua separada. Respostas geradas não se tornam evidência histórica só por constarem no painel; [provas e limites](../sprints/S10/T011_TEST_REPORT.md).
Na implementação atual, a autoria foi revista com bibliografia. Nas outras cinco perguntas, a aplicação valida a estrutura e a existência das referências no texto selecionado, mas não dispõe de uma revisão independente do significado de cada frase a cada geração. As avaliações de amostras não certificam automaticamente todas as respostas futuras. Uma referência válida pode estar associada a uma interpretação incorreta; conferir o texto citado continua necessário.

Verificar coerência entre evidência e conclusão, respeito pelo contexto, representação das divergências e transparência de cobertura.
O formato final, a obrigatoriedade de cada secção e o comportamento em falhas parciais exigem aprovação na spec e no contrato.
