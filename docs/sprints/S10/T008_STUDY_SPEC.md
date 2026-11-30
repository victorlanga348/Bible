# S10-T008 — Estudo pelas seis perguntas

2026-11-26. IN_PROGRESS. Pedido explícito do utilizador: corrigir o estudo de um versículo; Codex implementa e agy escreve/executa os testes. O utilizador forneceu cinco perguntas e acrescentou depois «Quem escreveu?», conforme o aditamento abaixo. A execução interrompe o trabalho de T007 sem o encerrar ou alterar as suas provas.

Âmbito vigente após avaliação: o candidato local falhou a revisão semântica. O utilizador autorizou fornecedor externo **apenas sem custos**; [T008_FREE_PROVIDER_SPEC](T008_FREE_PROVIDER_SPEC.md) define o adapter OpenRouter com modelo `:free`, preços máximos zero e chave privada. O contrato HTTP/documental abaixo mantém-se; os parágrafos sobre geração local registam a abordagem inicial rejeitada, não a escolha de produção. Sem chave e avaliação real do fornecedor novo, a capacidade não fica aprovada.

## Problema e resultado

O construtor S04 devolve o capítulo e quatro ou cinco mensagens idênticas de insuficiência. O perfil extrativo S10-T004 seleciona uma frase inglesa de Josefo; não implementa reflexão bíblica em português. Esses contratos históricos continuam identificáveis, sem lhes atribuir capacidades que não tinham.

O percurso novo responde, por esta ordem:

1. Quem escreveu? — Autoria, com indicação de lacuna quando o texto fornecido não identificar o autor.
2. Qual é o contexto? — Contextualização.
3. O que o texto quer transmitir? — Interpretação.
4. O que aprendo sobre Deus? — Conhecimento de Deus.
5. O que aprendo sobre o ser humano? — Reflexão.
6. Como posso aplicar na minha vida? — Transformação.

## Contrato do incremento

- `POST /studies` e `POST /studies/:id/versions` aceitam `guided: true` opcional. O frontend pede esse modo ao gerar/rever. Chamadas antigas sem o campo conservam o comportamento determinístico.
- O documento acrescenta `reading` opcional, persistido no JSONB existente. Estudos antigos continuam legíveis. `reading` contém `context` (versículos/créditos da edição), seis `answers` novas ordenadas (`authorship`, `context`, `meaning`, `god`, `humanity`, `application`), com `text` e `verseNumbers`, e `modelId`/`promptVersion`. O formato anterior de cinco respostas mantém-se válido para leitura. Não há migração.
- A geração usa apenas a passagem e uma janela de contexto do mesmo capítulo da edição admitida. Não envia fontes históricas, notas pessoais ou dados da conta ao modelo. Não exige índice vetorial, download, nova dependência ou API externa.
- O modelo local Qwen3 já instalado é reutilizado com um contrato próprio `local-study-reading-v1/five-questions-v1`. O manifesto extrativo e as permissões de Josefo permanecem intactos. Artefactos são verificados e o lock existente impede inferências concorrentes. Contexto/output têm limites próprios documentados no código; seleções demasiado longas são recusadas explicitamente, nunca cortadas silenciosamente.
- Perfil inicial do incremento:4096tokens de contexto,900tokens de saída,120s por pedido ao runtime,300s por operação e310s de espera no cliente. Seleção até10versículos/6000bytesUTF-8. A janela inicial inclui até quatro versículos anteriores/posteriores do mesmo capítulo, reduzindo apenas os vizinhos se ultrapassar8000bytes. A aplicação conserva e mostra o contexto efetivamente usado, sem anunciar o capítulo inteiro como lido pelo modelo. Estes limites serão revistos se a prova local demonstrar latência ou truncamento inadequados.
- Respostas são reflexões interpretativas, não factos históricos certificados. Cada resposta refere versículos efetivamente fornecidos, exceto a autoria sem identificação explícita; citações mostradas pela UI vêm do texto canónico, nunca de uma citação inventada pelo modelo. Lacunas de autoria/data/história não são preenchidas com conhecimento externo. Aplicação é uma sugestão ligada ao texto, sem prometer resultados pessoais.
- Saída truncada, inválida, repetida ou com referências ausentes é rejeitada. Falha técnica devolve erro sanitizado e recuperável; não se grava um estudo parcial nem se apresenta lacuna documental como sucesso da geração.
- As seis respostas têm prioridade visual. O texto de contexto e a investigação histórica complementar ficam consultáveis. O modo antigo não é anunciado como estudo novo completo; criar nova versão permite obter as seis respostas preservando versões anteriores.

## Plano, alternativas e riscos

Revisão real do primeiro candidato: protocolo válido não basta. A versão `five-questions-v1` foi rejeitada semanticamente por desviar a seleção e inventar relações/títulos/ações divinas. O candidato `five-questions-v2` separa `textoPrincipal` de `contextoImediato`, exige que interpretação/aplicação citem a seleção e reduz a extensão das respostas. O seu funcionamento depende de nova avaliação real; nenhuma aprovação é inferida desta alteração de prompt. O perfil extrativo original continua inalterado.

1. agy reproduz baseline; escreve/executa RED para contrato, validação, persistência/HTTP e UI em ficheiros exclusivos de testes. Codex aguarda RED antes do comportamento correspondente.
2. Codex implementa domínio/ports, geração local, composição, transporte e UI; agy executa GREEN e regressões afetadas.
3. agy verifica build/lint/arquitetura, percurso real isolado e geração real para passagens distintas, incluindo ausência de conteúdo explícito sobre Deus e instruções maliciosas. Cobertura/mutação e documentação seguem os sete gates, sem certificar provas ausentes.

Vantagem: estudo das seis perguntas sem compra de serviço e sem confundir falta de Josefo com impossibilidade de refletir sobre o texto bíblico. Custo: latência CPU e qualidade limitada de um modelo pequeno; avaliação semântica é obrigatória. Alternativas rejeitadas: renomear apenas as seis secções, preencher respostas fixas ou remover avisos sem ampliar capacidade. API paga/modelos maiores exigem decisão separada.

## Preservação e evidência

Branch `feat/biblia-integracao`; main, S09, cadastro/arranque e alterações preexistentes preservados. Nenhum segredo ou conteúdo de `.env` nos relatórios. Todos os testes deste incremento pertencem à agy; Codex revê os resultados e implementa as correções. [Relatório](T008_TEST_REPORT.md).
## Extensão autorizada — Quem escreveu? (2026-11-26)

Pedido explícito do utilizador: acrescentar a pergunta de autoria e usar agy para os testes. Este aditamento prevalece sobre a sequência anterior de cinco perguntas para novas gerações.

- Sequência nova: `authorship` (Quem escreveu?), `context`, `meaning`, `god`, `humanity`, `application`.
- A autoria é a do texto/livro bíblico, não a identidade de quem fala na passagem nem do tradutor. Usar somente evidência explícita no texto fornecido. Sem identificação, reconhecer que o trecho/contexto não identifica o autor; não apresentar tradição ou memória do modelo como facto.
- `verseNumbers` pode ser vazio apenas em `authorship`, para permitir uma limitação honesta sem fabricar citações. Se houver citações, todas devem pertencer ao contexto fornecido.
- Novas gerações exigem exatamente seis respostas ordenadas. Leituras já persistidas com as cinco perguntas anteriores continuam válidas, sem migração nem regeneração automática.
- Codex implementa domínio, schemas, prompt e apresentação; agy tem escrita exclusiva nos testes afetados, executa RED antes da implementação e GREEN/regressões após sinalização. Sem agentes adicionais, dependências novas, segredos, serviços pagos ou alterações de dados operacionais.
- Validação: domínio/ordem/citações/compatibilidade; prompt e ambos os formatos de resposta; UI das seis perguntas e histórico; persistência/HTTP reais no PostgreSQL de teste; estática, cobertura e mutação pertinentes. Avaliação semântica externa é separada dos doubles e respeita custo zero.

Escolha: extensão compatível do JSON existente evita migração e preserva estudos antigos. Alternativa rejeitada: regenerar histórico automaticamente, que alteraria conteúdo guardado e faria chamadas desnecessárias. Riscos: autoria inventada ou citações artificiais; mitigações: instruções explícitas, ausência de citação permitida para a limitação e revisão semântica separada. Não adicionar catálogo de autores sem fontes aprovadas.
