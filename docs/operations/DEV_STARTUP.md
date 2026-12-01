# Arranque completo de desenvolvimento

## Correção do primeiro arranque — 2026-12-01 / S10-T006

Pedido atual: corrigir a necessidade de repetir `run dev`. Codex trabalha sozinho, na branch `fix/dev-first-start`. Diagnóstico real: `ensureAiContainer` falhou; Docker recusou publicar `127.0.0.1:55436` com erro de acesso. `netsh interface ipv4/ipv6 show excludedportrange protocol=tcp` mostrou a faixa reservada55340–55439; um socket Node confirmou `EACCES`. O contrato anterior também registava uma interrupção da API durante a recompilação inicial do watch.

Plano corretivo: admitir explicitamente45436 além da55436 histórica para o índice de desenvolvimento, mantendo host local, banco/role/schema e labels. Mover a publicação local para45436, abaixo da faixa dinâmica do Windows, preservando imagem/configuração/volume; manter o contentor original parado com nome de arquivo e alterar apenas a porta da URL privada, sem imprimir credenciais. O launcher continua sem criar/remover contentores nem alterar serviços do sistema. Validar identidade e readiness reais após a mudança. Alternativa de alterar reservas/reiniciar serviços de rede do Windows foi rejeitada pelo impacto em serviços alheios.

Compilar uma única vez usando TypeScript watch, aguardar a primeira compilação bem-sucedida antes de iniciar a API e reiniciar só após compilações posteriores completas e sem erros. Limitar a espera de arranque Docker separadamente das consultas rápidas e apresentar causas operacionais sanitizadas. Testes de regressão antes da implementação; verificar testes afetados, build/tipagem/lint/arquitetura, arranque real, estabilidade inicial, recompilação e encerramento. Sem inferência, novas dependências ou alteração de dados. Resultados e gates desta correção serão registados separadamente das provas históricas abaixo.

Correção validada em dois arranques reais, incluindo índice parado:14testes launcher/107backend afetados PASS, configuração100%linhas/ramos, mutação dirigida96,92307692307692%, estática/arquitetura/readiness/leitura/recompilação/encerramento PASS. Fonte `1aac54a`, integrada e enviada na `main`; [relatório, preservação e limites](../sprints/S10/DEV_FIRST_START_REPORT.md).

Plano aprovado pelo pedido de 2026-11-06: «quando eu faça a run dev tudo rode normalmente». Tarefa S10-T006, mesma branch. Implementar `npm run dev` na raiz, sem dependências novas, usando Node e as instalações existentes. O comando `frontend/npm run dev` continua disponível para trabalhar apenas na interface.

Contrato antes de implementação:

1. Compilar o backend existente e carregar `backend/.env` em memória, sem imprimir valores. Exigir configuração de desenvolvimento local, banco `bible_db` existente, JWT, Google e IA já configurados. Não editar `.env`.
2. Recusar portas ocupadas antes de iniciar processos. Verificar PostgreSQL real; se estiver parado, iniciar apenas o serviço Windows `postgresql-x64-16` existente. Nunca criar/resetar/migrar/importar bases automaticamente.
3. Verificar Docker; se necessário, abrir a instalação existente do Docker Desktop oculta. Conferir nome, labels, identidade de banco e binding local do container `biblia-ai-index-development` antes de o iniciar. Nunca criar container ou parar serviços alheios.
4. Conferir hashes dos artefactos locais e readiness do índice pelo adapter existente, sem inferência/download. Falha interrompe o arranque e indica a etapa sem expor segredos.
5. Compilar em TypeScript watch, aguardar a primeira compilação sem erros e iniciar API e Vite dev com proxy para a porta real da API. Só anunciar pronto após readiness HTTP da API e do proxy. Backend reinicia após compilações posteriores completas e sem erros; frontend mantém HMR.
6. `Ctrl+C` ou falha fecha somente os processos/observadores criados pelo launcher. PostgreSQL, Docker, volumes e dados permanecem disponíveis.

Alternativa de dois terminais permanece válida, mas não satisfaz o novo pedido de comando único. Usar scripts nativos evita instalar um supervisor. Riscos: Docker lento, permissões do serviço Windows, porta ocupada e artefacto ausente; tratar como falha explícita, sem simular integrações. Validar sequenciamento/falhas/limpeza por testes, depois executar o launcher com os serviços reais, conferir API/proxy/leitura no browser, recompilação e encerramento dos próprios processos.

## Utilização neste PC

Atualização 2026-11-20 (S10-T006, ajuste operacional): `npm run dev` também pode ser executado em `backend`; delega para o mesmo launcher da raiz e inicia a aplicação completa. O comando em `frontend` continua a iniciar apenas Vite. Sem alteração de domínio, dependências ou contratos HTTP; validação por execução do script e testes existentes do launcher.

O launcher procura Docker Desktop nas instalações existentes de sistema (`ProgramFiles/Docker/Docker`) e de utilizador (`LOCALAPPDATA/Programs/DockerDesktop`), sem reinstalar software. Correcção motivada pela instalação local no perfil do utilizador em 2026-11-20. Plano: preservar a sequência de serviços, acrescentar localização por existência e manter execução oculta com caminho escapado; alternativa de abrir Docker manualmente não cumpre o comando único. Teste de regressão cobre ambas as localizações, prioridade da instalação de sistema e ausência de instalação. RED confirmado por resultado `undefined` para instalação de utilizador; GREEN: `npm.cmd run test:dev`, 10 testes PASS. O primeiro ensaio com função ainda não exportada foi apenas preparação, não evidência RED. Nenhuma alteração de domínio/IA/modelos; suites de domínio, mutação e inferência anteriores não foram repetidas para este ajuste operacional.

Validação real 2026-11-20, Windows/Node24.16.0: `npm.cmd run dev` em `backend` compilou, abriu o Docker existente, verificou artefactos/índice e iniciou API, TypeScript watch e Vite8.3.5. Frontend `/` HTTP200; API `:3000/health/ready` e proxy `:5173/api/health/ready` HTTP200 com `status: ok`, `database: up`. A recompilação inicial em watch produziu uma breve janela de `502` no proxy antes da recuperação confirmada; não foi tratada como sucesso nessa janela. `node --check scripts/dev.cjs` e `git diff --check` PASS (avisos de normalização CRLF apenas). A instância frontend anterior deste repositório foi identificada pelo caminho executável antes de libertar5173. Sem instalação, alteração de bases ou inferência. Ag y: revisão inicial devolveu SUCCESS e recomendou o atalho directo; revisão adicional da localização Docker terminou por timeout, sem resultado aprovável, revista pelo Codex. Auditoria: existe alguma alteração no projeto que não esteja refletida em /docs ou no README? Não no âmbito deste ajuste; guias actualizados. Encerramento Ctrl+C não foi repetido nesta execução; a instância foi deixada activa para uso.

```powershell
Set-Location "C:\Users\victo\OneDrive\Documentos\Github\Bible"
npm.cmd run dev
```

Esperar `Bíblia App pronta`, manter o terminal aberto e abrir **http://127.0.0.1:5173**. O primeiro arranque compila/verifica artefactos; pode demorar cerca de um minuto neste PC. Não executar `npm install` na raiz: o launcher não tem dependências novas e usa as instalações existentes em backend/frontend. `Ctrl+C` encerra a aplicação; repetir o comando para reabrir.

Se ocorrer `Arranque interrompido na etapa …`, comunicar apenas etapa, hora e mensagem sanitizada ao Codex. `ensurePorts`: existe outro processo na porta3000/5173; fechar somente uma instância tua conhecida ou usar a já aberta. `loadConfig`: conferir configuração privada com Codex, sem enviar `.env`. `ensurePostgres`/`ensureAiContainer`: serviço parado, permissões ou Docker indisponível; não reinstalar nem criar substitutos. O launcher distingue porta reservada pelo Windows e comando expirado sem imprimir diagnósticos privados. A publicação atual do índice é `127.0.0.1:45436`; `55436` mantém compatibilidade histórica, mas está reservada pelo Windows neste arranque. O comando que inicia o contentor tem até120s; as consultas Docker rápidas mantêm10s. `verifyAi`: artefactos/índice não correspondem ao perfil admitido; não baixar outro modelo nem reconstruir o índice por tentativa. `waitForApi`/`waitForProxy`: o serviço não confirmou readiness; não declarar a aplicação pronta.

## Validação real — 2026-11-06

`npm.cmd run test:dev`: **9PASS**, após RED de contrato contra o esqueleto que anunciava pronto sem verificar dependências. A falha anterior de módulo inexistente é apenas preparação do harness, não RED de comportamento.

`npm.cmd run dev` executado duas vezes com PostgreSQL/Docker/índice/modelos reais existentes. API3000 e proxy5173 responderam200/`database: up`. Prova Chrome **PASS**: leitor mostra Génesis1/31versículos reais, ligação HMR confirmada por WebSocket e compilador TypeScript recompilou ficheiro temporário exclusivo, reiniciando a API e recuperando readiness. Probe fonte/JS removido no `finally`; backend versionado permaneceu idêntico à revisão auditada. [Manifesto da prova](../sprints/S10/evidence/T006-dev-startup.json).

Ambos os encerramentos por Ctrl+C libertaram3000/5173; PostgreSQL Windows e o container IA continuaram ativos, sem parar serviços alheios. O wrapper de terminal devolve1 ao ser interrompido; não é uma falha de teste nem um exit0 de execução terminada normalmente. Logs/JSON locais: `backend/reports/s10-t006-dev-native.*`; sem inferência, consentimento Google pessoal ou escrita de dados da aplicação nesta prova.

Arranque: PASS neste PC. CI final42268953701/d3e4438 PASS351testes/86,02247191011236%, com inventário/mutação auditados; [T006_TEST_REPORT](../sprints/S10/T006_TEST_REPORT.md). Instruções pessoais: [USER_ACTIONS](USER_ACTIONS.md).

Revisão independente agy somente de leitura, exit0, não encontrou problema concreto no escopo launcher/guia: comando raiz, limpeza dos próprios filhos e alternativas manuais coerentes. Log `backend/reports/s10-t006-agy-dev-review.log`. Isto é revisão documental/de código; as execuções reais acima foram feitas pelo Codex e a revisão agy não certifica gates globais.
