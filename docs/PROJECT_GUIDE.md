# Guia Explicativo do Projeto Bíblia App

Este documento explica o projeto de forma gradual: primeiro a ideia geral, depois o fluxo da aplicação, a arquitetura, o backend, o frontend, os dados e os testes.

Para reutilizar a arquitetura noutro produto, consulta também [Arquitetura Reutilizável do Workspace](REUSABLE_WORKSPACE_ARCHITECTURE.md). Esse documento separa a base técnica genérica das funcionalidades exclusivas da Bíblia App.

## 1. O que é a aplicação

A Bíblia App é uma aplicação web local para estudo bíblico. O utilizador pode:

- ler a Bíblia e navegar por livros, capítulos e versículos;
- procurar e abrir referências bíblicas;
- criar estudos estruturados de uma passagem ou de um livro inteiro;
- consultar fontes históricas admitidas;
- guardar estudos, notas e favoritos;
- consultar referências cruzadas;
- conversar sobre a Bíblia através do Assistente;
- anexar opcionalmente um estudo à conversa;
- criar conta com email/palavra-passe ou usar Google, quando configurado.

O projeto é um monólito modular: existe um backend e um frontend, mas os módulos de negócio permanecem organizados e com limites claros.

## 2. Como as partes comunicam

O fluxo normal é:

```text
Navegador
   ↓
Frontend React/Vite
   ↓ HTTP/JSON
Backend NestJS
   ↓
Application e Domain
   ↓
Repositórios e adapters de Infrastructure
   ↓
PostgreSQL / fornecedor gratuito de IA / runtime local de IA
```

### Frontend

O frontend apresenta a interface, mantém o estado da sessão e chama a API. Ele não deve conter regras de negócio importantes nem acesso direto à base de dados.

### Backend

O backend valida os pedidos, identifica o utilizador, aplica as regras do domínio, coordena os casos de uso e acede à infraestrutura.

### PostgreSQL e Prisma

O PostgreSQL guarda contas, cânone bíblico, fontes, estudos, versões, notas, favoritos, conversas e análises. Prisma fornece o cliente tipado e os repositórios usam esse cliente sem expor modelos de persistência ao domínio.

### IA

Existem dois percursos diferentes:

1. O Assistente conversa sobre a Bíblia e pode receber um estudo anexado.
2. A pesquisa histórica extrativa trabalha com fontes admitidas, como Josefo, e deve distinguir evidência insuficiente de erro técnico.

O fornecedor externo usado para geração de estudos e conversa é limitado ao perfil gratuito configurado. O projeto não deve transformar indisponibilidade em resposta inventada nem fazer fallback pago sem autorização.

## 3. Percurso principal do utilizador

### 3.1 Leitura bíblica

1. O frontend pede os livros ao backend.
2. O utilizador escolhe livro, capítulo e versículos.
3. O backend resolve a referência através do módulo `biblical-canon`.
4. O repositório lê o cânone admitido no PostgreSQL.
5. O frontend mostra o texto e permite abrir um estudo ou consultar referências relacionadas.

### 3.2 Estudo estruturado

1. O utilizador escolhe uma passagem ou todos os capítulos de um livro.
2. O frontend envia o pedido autenticado para `POST /studies`.
3. O backend valida e resolve o conteúdo bíblico.
4. O caso de uso prepara as seis perguntas, contexto, autoria, citações e plano de leitura quando é um livro inteiro.
5. O fornecedor gratuito devolve a análise estruturada.
6. O backend valida a resposta e guarda uma nova versão do estudo.
7. O frontend apresenta o estudo e permite consultar o texto bíblico usado.

Uma nova versão não apaga a versão anterior.

### 3.3 Assistente bíblico

1. O utilizador abre a página Assistente.
2. Pode escrever uma pergunta sem estudo.
3. Pode anexar explicitamente um estudo guardado.
4. O backend confirma que o estudo pertence ao utilizador e lê a versão exata.
5. A pergunta e, se aplicável, o conteúdo do estudo são enviados ao provider.
6. As referências devolvidas são verificadas contra o cânone local.
7. O frontend mostra a resposta, referências e avisos.

O estudo selecionado na aplicação não é anexado automaticamente. O anexo é uma escolha explícita.

### 3.4 Workspace

O workspace lista estudos guardados, notas e favoritos. Notas e favoritos pertencem ao utilizador autenticado e respeitam a versão do estudo. A escrita usa controlos de concorrência para evitar substituir silenciosamente uma alteração mais recente.

## 4. Estrutura da raiz

| Pasta/ficheiro | Função |
|---|---|
| `backend/` | API NestJS, regras, persistência e testes do servidor. |
| `frontend/` | Interface React/Vite, componentes, chamadas HTTP e testes de UI. |
| `docs/` | Requisitos, decisões, planos, relatórios, operação e este guia. |
| `scripts/` | Comandos da raiz, incluindo arranque coordenado e configuração privada. |
| `.github/` | Workflows e configuração de integração contínua. |
| `package.json` | Scripts da raiz. |
| `README.md` | Entrada rápida e estado resumido do produto. |
| `PRODUCT.md` | Visão do produto e comportamento esperado. |
| `AGENTS.md` | Regras operacionais para trabalhar no repositório. |

## 5. Estrutura do backend

O código de produção está em `backend/src`. A regra principal é separar responsabilidades:

```text
presentation → application → domain
       ↓             ↓
 infrastructure implementa portas e integrações
```

O domínio não deve importar NestJS, Prisma, Zod, SDKs de IA ou variáveis de ambiente. A aplicação depende de interfaces/ports. A infraestrutura implementa essas interfaces. A apresentação trata HTTP e delega.

## 6. Explicação de cada pasta de `backend/src`

### `backend/src/app.ts`

É a composição principal da API. Regista os módulos, o banco, autenticação, validação global, filtros de erro e Swagger/OpenAPI.

Não contém a regra de cada funcionalidade; apenas monta a aplicação.

### `backend/src/main.ts`

É o ponto de arranque do servidor NestJS. Cria a aplicação e abre a porta local configurada.

### `backend/src/application/`

Contém utilitários de aplicação usados por mais de um módulo.

- `pagination.ts`: cursores e limites de paginação.
- `write-scope.ts`: regras comuns para limitar operações de escrita.

Esta pasta não é o lugar para uma regra específica de estudos ou contas; essas regras ficam no módulo respetivo.

### `backend/src/config/`

Lê e valida configuração de ambiente antes de iniciar o sistema.

- `runtime-config.ts`: configurações gerais, porta, ambiente, banco, JWT e Google.
- `database-target.ts`: valida e distingue destinos de PostgreSQL.
- `development-target.ts`: garante que operações de desenvolvimento apontam para o alvo correto.
- `ai-target.ts`: valida configurações do runtime e do índice de IA.

Esta camada impede que testes, desenvolvimento e produção sejam misturados acidentalmente.

### `backend/src/infrastructure/`

Contém integrações técnicas e composição de serviços externos ou concretos.

- `database.ts`: cria o cliente Prisma ligado ao PostgreSQL.
- `database.module.ts`: disponibiliza o banco ao NestJS.
- `access-token.ts`, `access.module.ts`: criação e validação de tokens de acesso.
- `password-auth.ts`, `password-auth.module.ts`, `password-hash.ts`: cadastro, login e hash de palavras-passe.
- `google-auth.module.ts`, `google-identity.ts`, `google-login.ts`: integração com Google Sign-In.
- `free-study-reading.ts`: leitura através do provider gratuito para estudos.
- `study-reading.module.ts`: injeta a implementação concreta da leitura de estudos.
- `study-reading-prompt.ts`: prompt do estudo de passagem.
- `study-question-prompt.ts`: prompt de perguntas sobre um estudo.
- `book-study-prompt.ts`: prompt de estudos de livro inteiro.
- `bible-chat-prompt.ts`: prompt da conversa bíblica geral.
- `local-study-reading.ts`: implementação local/admitida para leitura de estudos.
- `write-scope.ts`: implementação técnica das proteções de escrita.
- `verify-database-identity.ts`: verifica a identidade do PostgreSQL antes de operações sensíveis.

Esta pasta também contém módulos NestJS de composição. Eles ligam adapters, repositórios e providers às portas da aplicação.

### `backend/src/modules/`

É a área principal do negócio. Cada subpasta é um módulo independente, com as camadas `domain`, `application`, `infrastructure` e `presentation` quando aplicável.

#### `modules/biblical-canon/`

Representa o cânone bíblico.

- `domain/`: livros, capítulos, versículos, traduções, referências e invariantes.
- `application/`: resolução de referências e acesso ao cânone através de ports.
- `infrastructure/`: corpus admitido e repositório Prisma.
- `presentation/`: endpoints para traduções, livros, capítulos, versículos e resolução de referências.
- `module.ts`: composição NestJS do módulo.

É a fonte local de verdade para validar referências e devolver o texto bíblico.

#### `modules/source-library/`

Representa a biblioteca de fontes históricas e as ligações entre fontes e passagens bíblicas.

- `domain/`: fonte, excerto, permissões, invariantes e links de passagem.
- `application/`: consulta de fontes e gestão das ligações com passagens.
- `infrastructure/`: snapshots admitidos, validação contra o cânone e repositórios Prisma.
- `presentation/`: endpoints de fontes e excertos.
- `module.ts`: composição e dependência do cânone.

O módulo controla origem, direitos, hashes, atribuição e limitações das fontes.

#### `modules/study/`

Representa estudos bíblicos guardados e versionados.

- `domain/`: estudo, leitura de livro, perguntas, autoria e invariantes.
- `application/`: geração, leitura, autoria, revisão e gestão do ciclo de vida.
- `infrastructure/`: adapters para cânone/fontes e repositório Prisma.
- `presentation/`: endpoints de criação, leitura, revisão e perguntas sobre o estudo.
- `module.ts`: liga o estudo ao cânone, fontes e provider de leitura.

Este módulo não deve aceder diretamente às tabelas internas dos outros módulos; usa adapters e ports.

#### `modules/cross-references/`

Representa relações entre passagens bíblicas.

- `domain/`: entidade e regras de uma relação.
- `application/`: criação, consulta e eliminação através de ports.
- `infrastructure/`: adapters para cânone/fontes e armazenamento Prisma.
- `presentation/`: endpoints de referências cruzadas.
- `module.ts`: composição do módulo.

#### `modules/ai-assistant/`

Reúne as capacidades de IA, conversa e análises associadas a estudos.

- `domain/`: entidades e valores de conversa, análise, seleção de frases, contexto e resultados.
- `application/`: casos de uso, ports, histórico, conversas, análises, indexação e chat bíblico.
- `infrastructure/`: provider local, cliente HTTP, prompts, runtime, índice vetorial, hash, stores Prisma e adapters de fontes/estudos.
- `presentation/`: controllers, schemas de entrada/saída e filtros de erro.
- `module.ts`: composição dos providers e validação dos alvos de IA.

O subfluxo `bible-chat` é a conversa geral. O subfluxo de análise local é a pesquisa extrativa de fontes admitidas. São capacidades relacionadas, mas com contratos e limites diferentes.

#### `modules/study-workspace/`

Representa a área pessoal do utilizador.

- `domain/`: workspace, notas, favoritos e regras de concorrência.
- `application/`: listar estudos, criar/editar/remover notas, gerir favoritos e apagar estudos.
- `infrastructure/`: relógio, adapters e stores Prisma.
- `presentation/`: endpoints do workspace e filtros de erro.
- `module.ts`: composição do módulo.

O workspace é privado: o owner vem da sessão autenticada, nunca de um campo enviado pelo frontend.

### `backend/src/operations/`

Contém operações administrativas e de admissão de dados.

- `admit-ai-sources.ts`: admite fontes para uso da IA.
- `admit-ai-coverage.ts`: admite dados de cobertura/avaliação da IA.

São operações de preparação e verificação de dados, não endpoints normais da aplicação.

### `backend/src/presentation/`

Contém a apresentação HTTP transversal ao sistema.

- `health.controller.ts`: endpoints `/health/live` e `/health/ready`.
- `google-auth.controller.ts`: endpoints de autenticação Google e sessão atual.
- `password-auth.controller.ts`: endpoints de cadastro e login por email.
- `current-owner.ts`: obtém o utilizador autenticado.
- `local-access.guard.ts`: protege o acesso local quando aplicável.
- `pagination.ts`: transporte de paginação.
- `error.filter.ts` e `google-auth.filter.ts`: transformam erros internos em respostas HTTP seguras.

Os controllers específicos de negócio ficam dentro de cada módulo; aqui ficam apenas preocupações transversais.

### `backend/src/generated/`

É código gerado pelo Prisma. Não deve ser editado manualmente nem tratado como domínio. É recriado pelos comandos do Prisma.

## 7. Estrutura importante do frontend

Em `frontend/src`:

- `App.tsx`: composição da aplicação, navegação e contexto de sessão.
- `features/`: funcionalidades visíveis, como leitor, estudos, fontes, workspace e assistente.
- `shared/api/`: contratos DTO, cliente HTTP, hooks e cache React Query.
- `shared/auth/`: integração de login.
- `shared/hooks/`: sessão, tema e comportamentos reutilizáveis.
- `shared/ui/`: botões, diálogos, inputs, shell, badges, toast e componentes comuns.
- `test/`: testes unitários e de integração do frontend.
- `server/`: proxy local do Vite.
- `index.css` e `App.css`: tokens, layout e estilos globais.

O frontend mantém a sessão em memória. Ao recarregar a página, a sessão é perdida e o utilizador precisa autenticar-se novamente.

## 8. Persistência principal

As tabelas Prisma representam principalmente:

- `PasswordAccount`: contas por email.
- `CanonTranslation`, `CanonBook`, `CanonChapter`, `CanonVerse`: cânone bíblico.
- `SourceLibrarySource`, `SourceLibraryExcerpt`, `SourceLibraryPassageLink`: fontes e ligações.
- `StudyRecord`, `StudyVersion`: estudos e versões.
- `AiConversation`, `AiAnalysis`: conversa e análises de IA.
- `CrossReferenceRecord`: referências cruzadas.
- `WorkspaceNote`, `WorkspaceFavorite`: dados pessoais do workspace.

As tabelas privadas incluem `ownerId`. O backend deve sempre aplicar esse owner às consultas.

## 9. Testes e qualidade

O projeto usa:

- Jest e Supertest no backend;
- Vitest e Testing Library no frontend;
- Playwright para percursos reais no navegador;
- PostgreSQL de teste independente para integração;
- Stryker para mutação;
- TypeScript strict, lint e build;
- verificações de arquitetura e contratos.

Os testes unitários verificam regras pequenas. Os testes de integração verificam Prisma e PostgreSQL. Os testes e2e verificam NestJS, HTTP e persistência. Os testes do frontend verificam interação e acessibilidade. Os testes de browser verificam o percurso completo.

Uma cobertura alta não substitui a validação semântica da IA nem a prova de que o provider externo respondeu realmente. Os relatórios distinguem `PASS`, `FAIL`, `BLOCKED` e `NOT_RUN`.

## 10. Como iniciar localmente

Na raiz do projeto:

```powershell
npm.cmd run dev
```

O launcher coordena o backend, o frontend, o PostgreSQL local e o índice de IA existente. A aplicação fica normalmente em `http://127.0.0.1:5173` e a API em `http://127.0.0.1:3000`.

Antes de concluir que está tudo operacional, é preciso distinguir:

- processo vivo: responde;
- aplicação pronta: banco e dependências obrigatórias estão disponíveis;
- funcionalidade de IA disponível: provider/runtime e dados admitidos estão prontos.

## 11. Regras de segurança e manutenção

- Não versionar `.env`, chaves, tokens ou credenciais.
- Não enviar `ownerId` pelo frontend para escolher dados privados.
- Não misturar banco de desenvolvimento com banco de testes.
- Não editar código gerado.
- Não inventar citações bíblicas ou fontes históricas.
- Não tratar uma falha do provider como resposta válida.
- Não alterar contratos documentados sem atualizar a documentação e os testes.
- Antes de alterar comportamento, seguir RED → GREEN → REFACTOR.
- Preservar alterações locais existentes e verificar o estado Git antes de editar.

## 12. Resumo mental

Para entender o projeto rapidamente, pensa nele assim:

```text
CanonLibrary       → conhece o texto bíblico
SourceLibrary      → conhece fontes históricas admitidas
StudyLibrary       → cria e guarda estudos versionados
AiAssistant        → conversa, analisa e consulta fontes
WorkspaceLibrary   → guarda a área pessoal do utilizador
Frontend           → apresenta tudo e chama a API
Database/Prisma    → persiste os dados
Presentation       → transforma HTTP em chamadas de aplicação
```

Quando uma funcionalidade nova for necessária, a pergunta inicial deve ser: qual módulo é o dono da regra? Depois a mudança deve seguir pelas camadas `domain`, `application`, `infrastructure` e `presentation`, sem saltar diretamente de um controller para uma tabela de outro módulo.
