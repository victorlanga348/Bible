# ADR-0013 — ensaio de microbatch menor na geração local

Estado: ACEITE para implementação e avaliação controlada pelo agente delegado em 2026-10-31, antes de alterar código. Não é resultado aprovado nem autorização de fornecedor/modelo novo. Origem: PLAN S10/T004 e autorização integral vigente. [Contrato e resultados](../../sprints/S10/T004_AI_COVERAGE_SPEC.md).

## Problema observado

T003 provou respostas reais mas preserva duas falhas504; chat medido a94,655s/106,88s contra limite120s. T004 primeira bateria falhou no transporte/queries sem resposta persistida para o owner. Na segunda bateria, E01/E02/E03 devolveram AI_TIMEOUT504 após243625/246344/238422ms; E01 trace: embeddings200/581ms, chat sem resposta interrompido em120499ms. Restantes casos ainda em curso quando esta decisão foi escrita. A máquina tinha286453760bytes livres de8361132032 no início; um observador PowerShell falhou ao iniciar CLR. PostgreSQL próprio saudável/sem OOM/reinício. Pressão de memória é hipótese de contribuição, não causa exclusiva demonstrada.

## Decisão e limites

Experimentar microbatch físico de geração128, conservando lote lógico máximo512. Embeddings mantêm microbatch512 para preservar a configuração do índice e consultas. [Documentação primária da revisão exata b11845](https://github.com/ggml-org/llama.cpp/blob/b11845/tools/server/README.md) distingue batch-size (máximo lógico) de ubatch-size (máximo físico). O campo limits.batch512 do perfil pinado é o limite lógico; não existe campo de microbatch nesse JSON. Não reescrever pins/modelos/perfil histórico para representar outro corpus ou modelo.

Mudança explícita de implementação do runtime: apenas o argumento ubatch-size da geração passa512→128. Perfil de limites/destino, pesos/digests, executável/engine, prompt/temperatura/seed, threads2, parallel1, contexto2048, output128 e inferência120s permanecem. O limite de tokens processados fisicamente por microbatch é quatro vezes menor; não inferir redução proporcional de RAM/RSS nem garantir melhor desempenho. Não alterar schema, proveniência de API, corpus/direitos, índice ou fluxo de cancelamento.

Vantagem: ensaio mínimo e reversível sem modelo novo, serviço remoto, dependência ou aumento de timeout. Riscos: throughput inferior, diferenças numéricas e persistência da insuficiência de recursos. Alternativas: perfilar outro modelo/perfil exigiria admissão/avaliação próprias; contexto menor altera material disponível e exigiria novas avaliações de recuperação; libertar recursos de aplicações alheias depende do utilizador, não autoriza encerrar processos. Não tratar uma dessas alternativas como já testada ou universalmente inviável.

## Critérios antes de adotar

Concluir/preservar a bateria diagnóstica atual sem alterar o código carregado. RED do protocolo de geração espera128 e observa512 no subprocesso técnico; GREEN muda só a seleção do argumento, com regressão de embeddings512 e lifecycle/cancelamento. Esse subprocesso é técnico, não prova de performance ou de modelo.

Depois, repetir os cinco casos E01–E05 exatos e acrescentar regressão do caso anterior GEN2:7/Adam (p2-s2, offsets221–404), definidos antes de chamadas. Um modelo por vez, sem suites locais concorrentes, traces seguros e resultados reais. Exigir HTTP201, uso/proveniência, citação/offsets/semântica corretos em todos os casos aplicáveis; insuficiência explícita na negativa. Comparar tempos reais e conservar todos os FAIL anteriores. Se falhar, a hipótese não é comprovada, o gate continua FAIL/BLOCKED e não adotar por presunção. Não aumentar limites ou omitir casos difíceis para fechar a tarefa.

Preparação de viabilidade antes da bateria integral: comando explícito test:ai:coverage:probe executa somente a regressão R01/Adam já comprovada no passado, com modo probe e manifesto de casos no relatório. Não aceita paths/modelos/perguntas arbitrárias. Serve para evitar repetir seis operações de vários minutos se nem esse percurso anterior estiver disponível; PASS da prova não fecha a avaliação. Somente o modo full com R01 e E01–E05 completos pode comprovar o novo gate. Uma falha de probe deixa o full NOT_RUN/BLOCKED por disponibilidade, nunca PASS por omissão. Configuração e resultado de cada modo distintos; casos originais permanecem inalterados.

Mudança de fonte TypeScript exige regressões, estática/arquitetura/cobertura/mutação global e IA atuais, inventário integral e análise de sobreviventes. A CI3902f27 só valida os bytes anteriores; repetir a análise pertinente após a mudança, usando incremental oficial auditado sem reduzir escopo. A verificação nativa é separada da CI determinística e da conta Google pessoal adiada.
