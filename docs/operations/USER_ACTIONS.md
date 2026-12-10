# Guia de Operação e Ações do Utilizador — Bíblia App

## Ver a autoria corrigida

Atualiza a página, entra na tua conta se necessário e abre o estudo em **Histórico & Workspace**. A primeira pergunta usa a informação de autoria revista, com classificação e fontes: por exemplo, Moisés como autor tradicional de Números. Não precisas de gerar outro estudo ou criar nova versão para corrigir essa pergunta; a leitura não consome pedidos de IA e conserva o documento histórico. A correção abrange os66livros disponíveis, distinguindo atribuições tradicionais, autores identificados, coleções e autor desconhecido. [Contrato e provas](../sprints/S10/T010_AUTHORSHIP_SPEC.md).

## Estudar um livro inteiro

Para estudar um livro inteiro, em **Estudo Estruturado** escolhe o livro e **Todos os capítulos**. O campo de versículos fica desativado, com apenas **Todos os versículos**, pois todos já estão incluídos. Para voltar a selecionar um versículo, escolhe um capítulo específico. A referência de livro inteiro continua a ser o código do livro; não é necessário indicar intervalos de versículos.

## Perguntar ao assistente

Se aparecer **O fornecedor gratuito está temporariamente ocupado**, aguarda antes de voltar a enviar. Quando o fornecedor indica um prazo, a mensagem mostra os segundos; a API impede outra chamada durante esse intervalo. Passado o prazo, tenta novamente pelo botão. A aplicação não repete o pedido sozinha, não muda para um modelo pago e conserva o estudo anterior após uma revisão recusada. Um limite sem prazo não permite prometer quando haverá capacidade. [Contrato de recuperação](../sprints/S10/PROVIDER_RECOVERY_SPEC.md).

Se fechares o painel no telemóvel e voltares ao computador, usa **Reabrir assistente e anotações** no topo da área central. Uma revisão recusada conserva o estudo e a versão anteriores no assistente; não precisas de gerar novamente para recuperar esse contexto. [Testes de navegador e limites atuais](../sprints/S10/BROWSER_ACCEPTANCE_REPORT.md).

Entra na conta e escolhe **Assistente** na navegação principal. No telemóvel, abre o menu e escolhe **Assistente**. Escreve em **Pergunta bíblica** e seleciona **Enviar pergunta bíblica**. Podes perguntar sobre a Bíblia em geral, sem criar nem abrir um estudo.

Se quiseres conversar sobre um estudo teu, usa **Anexar estudo** e escolhe entre os estudos guardados. **Anexar estudo aberto** usa a referência e a versão já abertas na aplicação. O anexo é explícito: abrir outro estudo não o troca automaticamente, e **Remover estudo anexado** retira-o da próxima pergunta. Não é necessário enviar ficheiros nem regenerar estudos. Mesmo com um anexo, podes perguntar sobre outros livros e temas bíblicos.

As seis trocas mais recentes aparecem na área de mensagens. Usa **Mostrar mensagens anteriores** para consultar as antigas e abre uma pergunta para ler a sua resposta. Nas perguntas de seguimento, a IA recebe as quatro trocas mais recentes. A conversa, o rascunho e o anexo são mantidos ao navegar e mudar de tamanho de ecrã durante esta sessão; **Nova conversa** limpa-os explicitamente. Sair da conta ou recarregar a página termina esta sessão; não se promete histórico permanente.

Usa o serviço gratuito já configurado. Limites temporários e indisponibilidade são apresentados sem fallback pago ou reenvio automático; a pergunta e o anexo são conservados quando o envio falha. **Cancelar pergunta** interrompe a espera e o pedido quando a ligação fecha. O painel contextual mantém a pesquisa histórica em Josefo, anotações e referências. As citações mostram texto canónico da Bíblia Livre, com fonte/licença; uma referência existente não garante a interpretação de cada frase. [Contrato da conversa](../sprints/S10/T012_BIBLICAL_CHAT_SPEC.md), [página e conversas longas](../sprints/S10/T012_ASSISTANT_PAGE.md).

## Criar conta no próprio app

1. Abre **Entrar na conta** (no telemóvel, abre o menu e escolhe **Conta e acesso**).
2. Escolhe **Criar conta**, preenche o email, uma palavra-passe entre 15 e 128 caracteres e a confirmação.
3. Seleciona **Criar conta e entrar** e aguarda **Sessão Ativa**. Já podes abrir **Estudo Estruturado** e guardar estudos.
4. Para voltar ao teu espaço, usa o mesmo email e palavra-passe em **Entrar com email**. Google é opcional e corresponde a um espaço separado.

A conta fica guardada na base de dados local; a sessão expira após uma hora e termina ao recarregar/fechar a página. Ainda não existe recuperação de palavra-passe por email neste recorte local. Nunca envies palavras-passe ou tokens ao chat.

Este documento define as instruções operacionais para o utilizador no ambiente local Windows, distinguindo rigorosamente as tarefas do operador das responsabilidades do sistema de desenvolvimento (Codex).

Atualizado em 2026-11-06. Rascunho inicial escrito pela agy sob coordenação do Codex, depois conferido contra scripts/contratos e documentação oficial Google. Arranque completo provado e CI técnica final aprovada; resultados, falhas históricas e limites em [S10-T006](../sprints/S10/T006_TEST_REPORT.md). O consentimento da tua conta é uma ação pessoal separada.

**O que tens de fazer pessoalmente:** quando quiseres testar a conta real, executar G01–G04 abaixo. Não precisas de voltar a dar permissão, contratar IA, fornecer segredos, executar testes automáticos, corrigir código ou coordenar a agy. Codex trata dessas tarefas. O consentimento Google continua adiado até decidires realizá-lo.

| ID | Ação tua | Quando | Prova de conclusão |
|---|---|---|---|
| G01 | Conferir o cliente Google existente e as origens no teu projeto da consola | Só se ainda não configuradas ou se houver erro de origem | Origens locais guardadas no mesmo cliente usado pela aplicação |
| G02 | Executar `npm.cmd run dev` na raiz num terminal e abrir a aplicação local | Ao usar o projeto | Mensagem `Bíblia App pronta`, leitor real e `/api/health/ready` responde 200 |
| G03 | Entrar usando o botão oficial e concluir pessoalmente a seleção/consentimento da tua conta | Quando retomares o teste antes adiado | Diálogo fecha e a interface mostra `Sessão Ativa` |
| G04 | Sair, voltar a entrar e confirmar os dados da mesma conta | Depois de G03 | Sessão termina; a nova entrada recupera os dados guardados |
| G05 | Comunicar resultado ou erro sanitizado | Depois do teste | Mensagem curta conforme modelo no fim do guia |

Não abras outra sessão de IA para editar este repositório ao mesmo tempo. A colaboração agy já é lançada e coordenada pelo Codex; não tens de executar `agy` separadamente.

---

## 1. Divisão de Responsabilidades

- **Responsabilidade do Codex:**
  - Manutenção e implementação de código-fonte (frontend e backend).
  - Execução de testes automatizados (unitários, integração, e2e, tooling e mutação Stryker).
  - Verificação e cumprimento de Quality Gates, integridade arquitetural e governança documental.
  - Versionamento, criação de branches e commits Git.
  - *Regra estrita:* Não se afirmam funcionalidades ou gates como `PASS` sem evidências executáveis documentadas. Nenhuma correção técnica ou suite de testes é delegada ao utilizador.

- **Responsabilidade do Utilizador:**
  - Uso diário dos terminais próprios e do navegador; preparação técnica, diagnóstico e correções ficam com Codex.
  - Acesso à interface gráfica via navegador web (`http://127.0.0.1:5173`).
  - Configuração de origens autorizadas na Google Cloud Platform (Google Auth Platform).
  - Execução dos testes humanos reais no navegador (adiados conforme decisão do utilizador).
  - Preservação estrita dos ficheiros locais `.env`, chaves e bases de dados já provisionadas.

---

## 2. Ações Obrigatórias da Conta (Google Auth Platform)

O teste humano de login com conta Google real foi adiado por decisão do utilizador. Para que a autenticação funcione quando o teste for realizado, a configuração do cliente Web existente deve seguir estes passos:

1. Abrir [Google Auth Platform — Clients](https://console.cloud.google.com/auth/clients) com a conta que gere o projeto. No seletor de projeto da barra superior, escolher o projeto onde criaste o cliente usado pelo Bíblia App.
2. Clicar no cliente do tipo **Web application / Aplicação Web** existente. Comparar o identificador com `GOOGLE_CLIENT_ID` no ficheiro local `backend/.env`, apenas no teu PC. Não criar outro cliente ou substituir o identificador por tentativa; se não encontrares o projeto/cliente correspondente, comunica essa dificuldade ao Codex, sem enviar o ficheiro.
3. **Não solicitar nem configurar Client Secret:** O fluxo de autenticação frontend com Google Identity Services (GSI) não consome nem deve expor nenhum segredo de cliente.
4. Na secção **Origens JavaScript autorizadas (Authorized JavaScript origins)** do Web Client ID, assegurar que constam exatamente os endereços locais:
   - `http://127.0.0.1:5173`
   - `http://localhost:5173`
   - `http://localhost` (também recomendado pela documentação Google para desenvolvimento local)
   - *(Opcional, para testes diretos no backend: `http://127.0.0.1:3000` e `http://localhost:3000`)*
5. Clicar **Save / Guardar**. As origens são só protocolo/host/porta, sem `/api`, `/auth/google` ou outros caminhos. Este fluxo usa callback JavaScript: não precisas de acrescentar um redirect URI para o frontend.
6. Se houver recusa por utilizador não autorizado num projeto em modo de teste, abrir **Audience / Público-alvo → Test users / Utilizadores de teste → Add users**, adicionar a conta que vais usar e guardar. Não publicar o projeto OAuth apenas para contornar esse erro.

Se as origens já estiverem corretas, não tens de as voltar a alterar. [Instruções oficiais Google](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid).

---

## 3. Uso Diário: Arranque e Operação no Windows

> [!IMPORTANT]
> **Preservação de Dados:** Não reinstalar dependências desnecessárias, não recriar volumes e **não executar resets de banco de dados**. O banco relacional principal (`bible_db`) e o índice vetorial (`bible_ai`) já estão provisionados e devem ser preservados.

### 3.0. Um comando para arrancar tudo

Num PowerShell, executar exatamente:

```powershell
Set-Location "C:\Users\victo\OneDrive\Documentos\Github\Bible"
npm.cmd run dev
```

Esperar **Bíblia App pronta** e abrir **http://127.0.0.1:5173**. Mantém esse terminal aberto. O comando confere a configuração existente, inicia PostgreSQL/Docker/índice quando necessário, verifica os modelos e o índice sem inferência e inicia backend e frontend com atualização automática. Não precisas de executar build, arrancar Docker à mão nem abrir um segundo terminal. Não há instalação, download de modelo, migração ou importação automática.

Para parar a aplicação, **Ctrl+C nesse terminal**. PostgreSQL e Docker ficam disponíveis. Para voltar a usar, repetir o mesmo comando. Se já tiveres uma instância tua nas portas3000/5173, usa-a ou encerra esse teu terminal antes; não iniciar duas instâncias nem matar processos desconhecidos.

Se aparecer **Arranque interrompido na etapa …**, comunica a etapa e a hora, sem `.env`, passwords ou tokens. A correção técnica continua a cargo do Codex. [Contrato, validação e diagnóstico do arranque](DEV_STARTUP.md).

### Alternativa manual — serviços já configurados

Os passos seguintes servem somente para preferires o arranque manual. Não os executar em conjunto com o comando único acima.

O PostgreSQL principal é um serviço Windows que já está configurado para arranque automático. O seu estado e a identidade `bible_db` foram conferidos pelo Codex; não precisas de criar um banco nem de alterar passwords/URLs.

**Só para usar inferência de IA:** se reiniciaste o PC ou fechaste o Docker Desktop, abre **Docker Desktop** pelo menu Iniciar e espera que o motor termine de arrancar. Depois, num PowerShell, inicia apenas o índice já existente deste projeto:

```powershell
docker start biblia-ai-index-development
docker ps --filter "name=^/biblia-ai-index-development$" --format "{{.Names}} {{.Status}} {{.Ports}}"
```

Resultado esperado: `biblia-ai-index-development` com estado `Up` e porta local `127.0.0.1:45436` (atualizada2026-12-01 porque o Windows reservou a antiga55436). O Codex conferiu nome, labels, imagem e volume preservado antes de o iniciar. O comando não cria bases de dados nem importa conteúdo. Se o container não existir ou não arrancar, comunica esse erro; não executar `docker compose down`, remover volumes ou criar um substituto. Leitura bíblica e gestão de estudos não exigem nova inferência. Não precisas de abrir Ollama, trocar modelos ou instalar serviços de IA. [Diagnóstico e correção do primeiro arranque](DEV_STARTUP.md#correção-do-primeiro-arranque--2026-12-01--s10-t006).

### Alternativa manual — Backend (Terminal 1)
Abrir uma janela do PowerShell e executar:

```powershell
Set-Location "C:\Users\victo\OneDrive\Documentos\Github\Bible\backend"
npm.cmd run build
npm.cmd start
```

- O serviço backend fica ativo em `http://127.0.0.1:3000`.
- Documentação interativa Swagger acessível em `http://127.0.0.1:3000/docs/`.
- Verificação de integridade operacional via endpoint `GET /health/live`.

Antes de tentar autenticação, abrir `http://127.0.0.1:3000/health/ready` no navegador: deve responder HTTP 200 e `{"status":"ok","database":"up"}`. `/health/live` sozinho só prova que o processo responde. Se houver erro, deixa o terminal aberto e comunica a mensagem sanitizada; a correção da configuração/banco é responsabilidade do Codex. Não executar migrações nem importações para tentar resolver.

### Alternativa manual — Frontend (Terminal 2)
Abrir uma segunda janela do PowerShell e executar:

```powershell
Set-Location "C:\Users\victo\OneDrive\Documentos\Github\Bible\frontend"
npm.cmd run build
npm.cmd run preview
```

- A aplicação fica acessível no navegador em: **`http://127.0.0.1:5173`**.
- O frontend consome a API através do proxy do Vite (`vite.config.ts`), encaminhando requisições sob o prefixo `/api` diretamente para o backend na porta 3000 (`VITE_API_URL=/api`).

Abrir `http://127.0.0.1:5173/api/health/ready`: deve dar o mesmo resultado do backend. Regressar à página principal e verificar que aparece **Gênesis 1** com versículos. Se as portas 3000/5173 estiverem ocupadas, não mudar portas ou matar processos desconhecidos; comunica `EADDRINUSE`/`Port 5173 is already in use` ao Codex. Para uso diário, o build/preview acima serve uma versão estável, sem recarregamento automático durante alterações de código. Para desenvolvimento, podes usar `npm.cmd run dev` em alternativa, após parar apenas o teu servidor frontend com Ctrl+C. Não executar dev e preview simultaneamente na mesma porta.

Para encerrar o uso diário, Ctrl+C nos dois terminais que tu abriste. Não parar PostgreSQL, Docker, Domus ou OneDrive. O principal usa a URL privada já configurada; não trocar `localhost` por IP ou apontar para outro banco. Para leitura/estudos sem inferência, o índice de IA indisponível não exige recriar bases de dados.

### 3.3. Criar uma conta na aplicação

Abrir **Entrar na conta → Criar conta**, preencher email, palavra-passe de15–128caracteres e confirmação, e clicar **Criar conta e entrar**. O cadastro entra automaticamente; nas próximas visitas usar **Entrar com email** com as mesmas credenciais. Google continua opcional. A opção de introduzir token local foi retirada da interface.

Cada conta tem os seus estudos e notas. Dados antigos de uma identidade técnica ou Google não são unidos automaticamente à nova conta por email.

---

## 4. Interface, Botões e Ciclo de Sessão

### 4.1. Textos e Botões Exatos da Interface
Na interface web (`http://127.0.0.1:5173`), os elementos de interação são:

- **Navegação Principal:**
  - `Bíblia` (Leitor bíblico)
  - `Estudo Estruturado` (Módulo de estudos)
  - `Fontes Históricas` (Biblioteca de fontes)
  - `Histórico & Workspace` (Histórico e área de trabalho)
  - `Pular para o conteúdo principal` (Acessibilidade)
- **Controles de Acesso e Sessão (Sidebar / Rodapé):**
  - Botão com ícone de chave: rótulo/título `Entrar na conta` (quando sem sessão) ou `Gerir conta` (quando autenticado).
  - No menu mobile: botão `Conta e acesso`.
  - Indicador de estado: ponto âmbar com texto `Sem sessão` ou `A confirmar acesso…`; ponto verde com texto `Sessão Ativa`.
- **Janela de Acesso ("Entra no teu espaço de estudo."):**
  - Campos `Email` e `Palavra-passe`, botão `Entrar com email` e ação `Criar conta`.
  - No cadastro: `Confirmar palavra-passe`, `Criar conta e entrar` e ação `Entrar` para voltar.
  - Botão oficial do **Google Sign-In**.
  - Botão de encerramento (quando autenticado): `Sair da conta`.
- **Controles Auxiliares:**
  - Alternador de tema: `Ativar Modo Claro` / `Ativar Modo Escuro`.
  - Modo Foco: `Sair do Modo Foco` (ou tecla `Esc`).
  - Painel de IA (mobile): `Abrir Painel Contextual de IA`.

### 4.2. Resultados Esperados no Ciclo de Vida da Sessão

Teste humano G03–G04, pela ordem:

1. No computador, clicar **Entrar na conta** no rodapé da barra lateral. Num ecrã estreito, clicar **Abrir Menu → Conta e acesso**.
2. No diálogo **Entra no teu espaço de estudo.**, clicar no botão oficial do Google. O texto desse botão pode variar com o idioma/sessão do próprio Google.
3. Escolher a tua conta e concluir o consentimento no navegador. Não copiar credenciais da janela Google ou do separador Network.
4. Esperar que o diálogo feche e apareça **Sessão Ativa**. Se ficar em **A confirmar acesso…** ou mostrar erro, guardar apenas o texto do erro e a hora; não assumir sucesso porque a janela Google fechou.
5. Opcionalmente criar um dado teu identificável: abrir **Estudo Estruturado**, escrever `GEN 1:1`, clicar **Gerar Estudo**, abrir o painel contextual, escolher **Anotações**, escrever `Teste pessoal de acesso` e clicar **Salvar anotação**. Isto grava um estudo/nota reais da tua conta; não é necessário para repetir os testes automáticos.
6. Abrir **Gerir conta** (ou **Abrir Menu → Conta e acesso**) e clicar **Sair da conta**. Confirmar **Sem sessão** e ausência dos dados privados na interface.
7. Voltar a entrar com a **mesma conta**. Em **Histórico & Workspace**, abrir o estudo criado e confirmar a nota. Uma conta Google diferente tem um espaço distinto; não ver os dados antigos nessa outra conta é o comportamento previsto.
8. Recarregar a página com F5. É esperado voltar a **Sem sessão**; os dados guardados no banco mantêm-se e reaparecem após nova entrada com a mesma conta. A sessão tem validade máxima de uma hora e não se renova automaticamente.

- **Sessão Estritamente em Memória:** Por decisão de segurança e arquitetura, a sessão ativa reside unicamente no estado React da aba do navegador. Não há gravação em `localStorage`, `sessionStorage` nem cookies de sessão persistentes.
- **Login Bem-Sucedido:** Ao criar conta, entrar com email/palavra-passe ou selecionar a conta Google, a aplicação confirma a sessão via `GET /auth/me`. Confirmada a identidade, o indicador muda para `Sessão Ativa` (verde) e os dados privados do respetivo owner são carregados.
- **Recarregar a Página (F5) ou Fechar Aba:** A sessão em memória é imediatamente descartada, retornando ao estado `Sem sessão`.
- **Logout:** Ao clicar no botão `Sair da conta`, o token é limpo da memória, os caches do React Query são descartados e a interface volta ao estado anónimo.
- **Reentrada:** Para retomar o acesso, o utilizador clica em `Entrar na conta` e reautentica-se.

---

## 5. Diagnósticos, Problemas Típicos e Informação Sanitizada

| Sintoma / Erro | Causa Provável | Ação Recomendada |
|---|---|---|
| **HTTP 401 Unauthorized** | Sessão expirada (validade de 1 hora) ou credenciais inválidas. | Efetuar novo login no botão da conta e conferir email/palavra-passe. |
| **HTTP 503 Unavailable** (`GOOGLE_AUTH_UNAVAILABLE`) | Configuração Google ausente ou serviço Google indisponível. | Confirmar `/api/health/ready` e comunicar o código ao Codex. O diagnóstico de configuração é responsabilidade do Codex. |
| **Erro de Origem no Google Sign-In** | A origem `http://127.0.0.1:5173` ou `http://localhost:5173` não está autorizada no Console Google. | Adicionar as duas origens em "Authorized JavaScript origins" no Google Cloud Console. |
| **"Não foi possível confirmar a sessão."** | Falha de comunicação com `GET /api/auth/me`. | Conferir se o backend está em execução no Terminal 1 e tentar entrar novamente. |
| **Botão Google ausente / janela bloqueada** | Biblioteca Google inacessível, bloqueador ou popup recusado. | Permitir o popup para a origem local, confirmar acesso à Internet e repetir uma vez; se persistir, comunicar ao Codex. |
| **Dados antigos não aparecem na nova conta** | Os dados pertencem a outra identidade Google ou técnica. | Entrar na conta original quando disponível; não há migração automática por email. |
| **`AI_UNAVAILABLE` / HTTP 503 ao perguntar à IA** | Índice/runtime/modelos indisponíveis. | Comunicar ao Codex; não comprar uma API, trocar modelos ou recriar o índice por tentativa. |

> [!CAUTION]
> **Comunicação Sanitizada:** Ao relatar problemas técnicos ou saídas de erro ao Codex ou em chats de assistência, comunique **somente** códigos HTTP e mensagens genéricas de falha. **Nunca envie tokens JWT, segredos, credenciais, senhas ou conteúdos do ficheiro `.env`**.

---

## 6. Estudo pelas seis perguntas e assistência documental

O incremento S10-T008 está em validação técnica; acompanhar o [relatório](../sprints/S10/T008_TEST_REPORT.md) para distinguir a implementação das provas concluídas.

Configuração pessoal única do fornecedor gratuito, autorizada pelo utilizador:

1. Criar uma conta gratuita no [OpenRouter](https://openrouter.ai/) e gerar uma chave em [API Keys](https://openrouter.ai/settings/keys). Não comprar créditos nem ativar um modelo pago. O código fixa `nvidia/nemotron-3.5-super-vl:free`, confirma preços zero e não faz fallback para outros modelos. Se a chave já foi guardada, esta mudança de modelo não exige criar outra chave.
2. Noutro PowerShell, na raiz deste repositório, executar `npm.cmd run configure:study`. Colar a chave no terminal e premir Enter. A entrada fica oculta; não enviar a chave no chat, colocá-la em `VITE_*` ou copiá-la para ficheiros versionados.
3. O comando grava `openrouter.key` em `%LOCALAPPDATA%\BibleAI`, fora de Git/OneDrive, com acesso privado. Se já existir um ficheiro, preserva-o. O backend lê a chave quando pedes o estudo; não é necessário reiniciar a aplicação só por configurar a chave.
4. Comunicar apenas «chave guardada», ou a mensagem genérica de erro, para o Codex coordenar a prova real com a agy. Ter uma chave não equivale a integração ou qualidade semântica PASS.

Para estudar um versículo no novo percurso:

1. Arrancar com `npm.cmd run dev` na raiz e entrar na tua conta.
2. Abrir **Estudo Estruturado**, escrever uma referência como `JHN 3:16` e clicar **Gerar Estudo**. Em alternativa, selecionar o versículo no leitor, clicar **Estudar Passagem** e depois **Gerar Estudo**.
3. Aguardar as seis respostas em português: quem escreveu, contexto, mensagem do texto, o que aprendes sobre Deus, sobre o ser humano e como aplicar na vida. Não repetir o clique enquanto o pedido estiver em curso.
4. Nas respostas com citações, abrir **Ler base bíblica** para conferir os versículos usados. Se o trecho/contexto não identificar quem escreveu, a primeira resposta reconhece essa limitação, sem inventar autor nem citação. **Ler o contexto usado no estudo** mostra a janela efetivamente lida e os créditos da Bíblia Livre. Avaliar as interpretações e escolher uma aplicação concreta; podes guardar a tua reflexão em **Anotações** no painel contextual.
5. Reabrir o estudo em **Histórico & Workspace** para consultar as respostas guardadas. Num estudo do formato anterior, clicar **Criar nova versão** para obter as seis respostas sem apagar a versão anterior.

A seleção inicial admite até10versículos/6000bytesUTF-8; para um estudo longo, dividir em trechos. Se a geração falhar, a aplicação comunica a falha e permite tentar de novo; não anuncia um estudo incompleto como sucesso.

Este percurso usa o fornecedor gratuito e o texto bíblico da edição admitida; exige Internet e a chave privada acima, sem contratação paga ou novo download de modelo. Só o texto bíblico, as perguntas e os créditos/licença são enviados; contas, anotações e histórico não são enviados. Se a quota/disponibilidade gratuita acabar, o pedido é interrompido sem usar um modelo pago. O modelo local inicial foi rejeitado por inventar informação e não é fallback. Contextualização textual não certifica por si só autoria, data ou factos históricos; a investigação complementar mantém a cobertura real das fontes visível.

### Estudar um livro inteiro

1. Em **Estudo Estruturado**, escolher o **Livro** e selecionar **Todos os capítulos**. Os versículos ficam em **Todos os versículos**; aparece **Livro completo** e a referência contém apenas o código do livro, por exemplo `PSA`.
2. Clicar **Gerar Estudo** uma vez e aguardar. A aplicação usa todos os capítulos e versículos do livro; pode demorar alguns minutos e conserva o limite de custo zero.
3. Ler as seis respostas e o **Plano do livro**. O plano divide a leitura em blocos consecutivos que cobrem o livro inteiro; não pretende fixar divisões literárias originais. Abrir **Ler base bíblica** para conferir as citações capítulo:versículo.
4. Abrir **Ler o texto integral usado no estudo** e expandir qualquer capítulo, incluindo o último. O cabeçalho identifica quantos capítulos e versículos foram incluídos.
5. Reabrir em **Histórico & Workspace** para conservar o mesmo âmbito; **Criar nova versão** num estudo de livro volta a estudar esse livro inteiro. As anotações continuam ligadas à versão. Estudos antigos criados como passagens mantêm esse âmbito: para gerar um livro a partir de um estudo antigo, voltar a selecionar **Todos os capítulos** e clicar **Gerar Estudo**.

As perguntas documentais extrativas e referências cruzadas do painel lateral continuam dedicadas a passagens; a interface identifica essa limitação ao abrir um livro. Para o livro, consultar as seis respostas e referências no próprio estudo. Uma falha de geração não grava um estudo parcial nem corta capítulos para fingir sucesso. [Contrato, provas e estado dos gates](../sprints/S10/T009_TEST_REPORT.md).

### Assistência documental existente

O painel **Assistente IA** e as conversas documentais abaixo conservam o perfil extrativo de Josefo. Essa capacidade é distinta do estudo pelas seis perguntas.

### 6.1. IA Atual: Extrativa e Delimitada
- **Mecanismo:** A IA implementada opera sob os perfis `local-extractive-v1` e `source-sentence-selection-v6`, integrando modelo Qwen3-1.7B Q4_K_M com embeddings de 1024 dimensões e PostgreSQL com pgvector no índice `bible_ai`.
- **Escopo e Idioma:** O modelo executa **extração e seleção estrita de frases em inglês** a partir do corpus histórico autenticado de Flávio Josefo (tradução Whiston).
- **Saída delimitada:** O perfil permite uma frase inglesa extraída e citada, ou insuficiência de evidência. Isso não é uma garantia universal de veracidade histórica. Falha técnica é comunicada como indisponibilidade, não como insuficiência documental. Perguntas em português podem não obter suporte neste corpus inglês.

### 6.2. Expansão Futura (Condicional)
- **Restrições de Custos e Hardware:** O projeto foi desenhado para execução em hardware pessoal local (PC com 8 GB de RAM). Nenhuma contratação de APIs comerciais pagas ou serviços em nuvem foi autorizada.
- **Critérios Condicionais:** A eventual inclusão de novos corpora textuais, ampliação do cânone, traduções adicionais ou novos modelos de linguagem depende obrigatoriamente de:
  1. Análise formal de licenciamento e direitos autorais das fontes.
  2. Compatibilidade estrita com a capacidade de memória e processamento do hardware existente.
  3. Autorização explícita e prévia para quaisquer custos financeiros ou alterações de infraestrutura.

**Nada desta expansão é obrigatório para concluir o uso local atual.** Se a quiseres mais tarde, a tua parte é indicar: (a) se precisas de respostas desenvolvidas em português ou só pesquisa/citação; (b) obras/edições que queres incluir, com ficheiros ou links de origem e direitos conhecidos; (c) se aceitas envio a fornecedor externo e qual o orçamento máximo, podendo ser zero. Codex avalia viabilidade, formaliza contratos/licenças, implementa e valida; não tens de escolher embeddings, escrever adapters ou executar gates.

### 6.3. Uso opcional de uma conversa guardada

Depois de iniciar o índice, abrir a aplicação e entrar na conta:

1. Em **Estudo Estruturado**, criar um estudo de `GEN 1:1` ou abrir o teu estudo existente em **Histórico & Workspace**.
2. Abrir o painel contextual; no telemóvel, usar **Abrir Painel Contextual de IA**. Selecionar **Assistente IA**.
3. Em **Conversas guardadas**, clicar **Nova conversa**. No campo **Pergunta na conversa**, escrever `What does Josephus say about the Sabbath?` e clicar **Enviar na conversa**.
4. Esperar pelo resultado. Esta pergunta retornou **Evidência documentada** na prova nativa, com frase inglesa, atribuição e localização; continua a ser um caso verificado, sem promessa para qualquer pergunta. Ler a fonte e as limitações apresentadas. **Evidência insuficiente**, **Fonte restrita** ou indisponibilidade têm significados distintos e aparecem explicitamente na interface.
5. Para retomar depois, reabrir o mesmo estudo e clicar **Abrir conversa …**. A conversa conserva a versão de estudo em que foi criada. O limite é de20turnos e500bytesUTF-8 por pergunta, mostrado na interface.

**Cancelar resposta da conversa** interrompe a espera no cliente; o servidor pode já ter guardado trabalho. Reabrir/recarregar a conversa para conferir o estado antes de repetir. Este uso é opcional e não é uma tarefa de validação técnica tua.

## 7. O que comunicar depois do teu teste

Enviar apenas este resumo, preenchido no chat:

```text
Origem usada: http://127.0.0.1:5173 ou http://localhost:5173
Leitor e /api/health/ready: funcionou / falhou
Login Google: entrou / falhou + texto sanitizado do erro
Sair e voltar a entrar na mesma conta: funcionou / falhou
Estudo/nota pessoal (se fizeste o passo opcional): reapareceu / não reapareceu
Hora aproximada e navegador:
```

Não enviar email pessoal, JWT, nonce/cookie, código OAuth, cabeçalho Authorization, conteúdo de `.env`, passwords ou ficheiro HAR. Os testes automáticos, a revisão dos gates e o commit/push continuam com Codex, independentemente do adiamento deste teste humano.
