# Arquitetura Reutilizável do Workspace

Este documento separa o que é arquitetura reaproveitável do que pertence exclusivamente à Bíblia App. A intenção é permitir iniciar outro produto com o mesmo workspace, a mesma organização de camadas e os mesmos mecanismos de qualidade, sem transportar regras bíblicas, fontes históricas ou nomes específicos.

## 1. Princípio geral

O workspace é uma base para aplicações web full-stack compostas por:

```text
frontend web
    ↓ HTTP/JSON
backend modular
    ↓ portas e adapters
persistência / serviços externos
```

O workspace deve fornecer organização, execução, testes e qualidade. O produto deve fornecer o domínio.

### Parte reutilizável

- monorepo simples com `frontend`, `backend`, `docs`, `scripts` e `.github`;
- frontend React com Vite e TypeScript;
- backend NestJS com TypeScript strict;
- REST/JSON com contratos de entrada e saída;
- arquitetura `domain → application → infrastructure → presentation`;
- PostgreSQL com Prisma;
- autenticação por sessão/token isolada do domínio;
- validação de transporte com Zod/Nest;
- testes unitários, integração, e2e e browser;
- lint, build, cobertura, mutação e verificações arquiteturais;
- configuração separada para desenvolvimento e testes;
- documentação de decisões, contratos, operação e qualidade;
- launcher local para iniciar serviços e verificar readiness.

### Parte específica da Bíblia App

- `biblical-canon`;
- livros, capítulos, versículos e traduções;
- `source-library` com fontes históricas;
- estudos bíblicos e autoria de livros;
- referências cruzadas bíblicas;
- prompts sobre Bíblia, Josefo e estudos;
- corpus bíblico e snapshots históricos;
- regras de geração das seis perguntas;
- nomes de rotas e componentes ligados à Bíblia.

Ao reutilizar o workspace, a segunda lista deve ser removida, substituída ou transformada em módulos do novo produto.

## 2. Estrutura recomendada do workspace

```text
project/
├── backend/
│   ├── src/
│   ├── test/
│   ├── prisma/
│   ├── scripts/
│   ├── package.json
│   └── tsconfig*.json
├── frontend/
│   ├── src/
│   ├── e2e/
│   ├── package.json
│   └── vite.config.ts
├── docs/
│   ├── architecture/
│   ├── quality/
│   ├── operations/
│   └── decisions/
├── scripts/
│   ├── dev.cjs
│   └── testes do launcher
├── .github/workflows/
├── package.json
├── README.md
└── AGENTS.md
```

O nome das pastas pode mudar, mas as responsabilidades devem permanecer separadas.

## 3. Backend genérico

### `backend/src/app.ts`

Composição do NestJS: importa módulos, regista filtros, pipes, Swagger e providers transversais.

### `backend/src/main.ts`

Arranque do servidor. Não deve conter regras de negócio.

### `backend/src/config/`

Configuração validada, por exemplo:

- ambiente (`development`, `test`, `production`);
- porta HTTP;
- URL do banco;
- segredos e configuração de autenticação;
- URLs e limites de serviços externos.

Nenhum módulo deve ler `process.env` diretamente. A configuração deve ser validada uma vez e injetada.

### `backend/src/application/`

Utilitários e contratos transversais de aplicação:

- paginação;
- limites de escrita;
- resultados e erros comuns;
- políticas de autorização que sejam realmente partilhadas.

Não transformar esta pasta num depósito de regras de todos os módulos.

### `backend/src/infrastructure/`

Implementações técnicas partilhadas:

- cliente Prisma;
- módulos de banco;
- autenticação e hash;
- cliente HTTP externo;
- relógio e gerador de IDs;
- filas ou armazenamento, caso sejam aprovados no novo produto;
- adapters concretos das ports.

### `backend/src/modules/`

Cada módulo representa uma área do novo domínio. A forma recomendada é:

```text
modules/<feature>/
├── domain/
├── application/
├── infrastructure/
├── presentation/
└── module.ts
```

#### `domain/`

Entidades, value objects, invariantes e erros do negócio. Deve ser independente de NestJS, Prisma, Zod, HTTP e SDKs.

#### `application/`

Casos de uso e ports. Coordena regras e dependências sem conhecer implementações concretas.

#### `infrastructure/`

Repositórios, adapters, mapeadores e integrações que implementam as ports.

#### `presentation/`

Controllers, schemas de transporte e filtros de erro. Converte HTTP em comandos da aplicação e respostas da aplicação em JSON.

#### `module.ts`

Composição de dependências do módulo no NestJS.

### `backend/src/presentation/`

Preocupações HTTP transversais:

- health checks;
- autenticação da sessão atual;
- filtros globais de erro;
- paginação HTTP;
- guards gerais.

Controllers de uma feature devem ficar na `presentation` dessa feature.

### `backend/src/operations/`

Scripts de admissão, importação, verificação e manutenção. Não misturar operações administrativas com endpoints públicos.

### `backend/src/generated/`

Artefactos gerados, como o cliente Prisma. Nunca editar manualmente e nunca usar como camada de domínio.

## 4. Frontend genérico

```text
frontend/src/
├── App.tsx
├── features/
├── shared/api/
├── shared/auth/
├── shared/hooks/
├── shared/ui/
├── server/
└── test/
```

- `App.tsx`: composição e navegação.
- `features/`: áreas do produto; devem poder ser removidas ou substituídas.
- `shared/api/`: cliente HTTP, DTOs, hooks e cache.
- `shared/auth/`: autenticação e sessão.
- `shared/hooks/`: comportamentos partilhados.
- `shared/ui/`: componentes visuais e acessíveis.
- `server/`: proxy local do Vite.
- `test/`: testes de componentes, contratos e fluxos.

O frontend não deve falar diretamente com PostgreSQL nem importar classes do backend. A fronteira é HTTP/JSON.

## 5. Dependências do workspace

As dependências abaixo são as que formam a base técnica atual. As versões exatas estão nos `package.json`; ao criar outro projeto, atualizar versões de forma controlada e validar compatibilidade.

### 5.1 Dependências de produção do backend

| Dependência | Papel reutilizável |
|---|---|
| `@nestjs/common` | Decorators, pipes, guards e utilitários NestJS. |
| `@nestjs/core` | Runtime e composição da aplicação NestJS. |
| `@nestjs/platform-express` | Servidor HTTP Express para NestJS. |
| `@nestjs/swagger` | OpenAPI/Swagger para documentar a API. |
| `@prisma/adapter-pg` | Adapter PostgreSQL para Prisma. |
| `@prisma/client` | Cliente tipado para persistência. |
| `jose` | JWT e operações de identidade compatíveis com padrões modernos. |
| `pg` | Cliente PostgreSQL e verificações de infraestrutura. |
| `reflect-metadata` | Metadados usados pelo NestJS. |
| `rxjs` | Dependência usada pelo ecossistema NestJS. |
| `zod` | Validação de contratos e configuração. |

### 5.2 Dependências de desenvolvimento do backend

| Dependência | Papel reutilizável |
|---|---|
| `typescript` | Tipagem strict e compilação. |
| `eslint`, `@eslint/js`, `typescript-eslint` | Fiscalização estática. |
| `jest`, `jest-environment-node`, `ts-jest` | Testes unitários e de integração. |
| `@nestjs/testing` | Harness de testes NestJS. |
| `supertest` | Testes HTTP contra a aplicação. |
| `@types/node`, `@types/express`, `@types/pg`, `@types/supertest` | Tipos TypeScript. |
| `prisma` | Schema, migrações e geração do cliente. |
| `@stryker-mutator/core` | Motor de mutação. |
| `@stryker-mutator/jest-runner` | Execução de mutação com Jest. |
| `@stryker-mutator/typescript-checker` | Verificação TypeScript durante mutação. |

### 5.3 Dependências de produção do frontend

| Dependência | Papel reutilizável |
|---|---|
| `react`, `react-dom` | Interface e renderização web. |
| `@tanstack/react-query` | Cache, estados de carregamento e sincronização HTTP. |
| `@radix-ui/react-dialog` | Diálogos acessíveis. |
| `@radix-ui/react-popover` | Popovers acessíveis. |
| `@radix-ui/react-scroll-area` | Áreas de rolagem consistentes. |
| `@radix-ui/react-separator` | Separadores acessíveis. |
| `@radix-ui/react-tabs` | Abas acessíveis. |
| `@radix-ui/react-toast` | Notificações. |
| `@radix-ui/react-tooltip` | Tooltips acessíveis. |
| `clsx` | Composição condicional de classes. |
| `tailwind-merge` | Resolução de conflitos de classes Tailwind. |
| `lucide-react` | Ícones consistentes. |

### 5.4 Dependências de desenvolvimento do frontend

| Dependência | Papel reutilizável |
|---|---|
| `vite` | Desenvolvimento e build do frontend. |
| `@vitejs/plugin-react` | Integração React no Vite. |
| `@tailwindcss/vite` | Integração Tailwind com Vite. |
| `tailwindcss` | Estilos utilitários. |
| `vitest` | Testes rápidos do frontend. |
| `@vitest/coverage-v8` | Cobertura de código. |
| `@testing-library/react` | Testes de comportamento dos componentes. |
| `@testing-library/jest-dom` | Asserções DOM. |
| `jsdom` | Ambiente DOM para testes. |
| `@playwright/test` | Testes end-to-end no navegador. |
| `oxlint` | Lint rápido do frontend. |
| `@types/node`, `@types/react`, `@types/react-dom` | Tipos TypeScript. |
| `@stryker-mutator/core` | Motor de mutação frontend. |
| `@stryker-mutator/vitest-runner` | Execução de mutação com Vitest. |
| `@stryker-mutator/typescript-checker` | Verificação TypeScript durante mutação. |

### 5.5 Runtime externo, não dependência npm

Estes itens fazem parte do workspace operacional, mas não são bibliotecas JavaScript:

- Node.js e npm em versão compatível com o projeto;
- PostgreSQL;
- Docker, quando o novo produto precisar de serviços isolados;
- navegador Chromium para Playwright;
- Git e CI.

O projeto deve documentar quais são obrigatórios, quais são opcionais e como verificar cada um.

## 6. O que copiar para outro projeto

### Copiar quase diretamente

- estrutura de camadas dos módulos;
- `config` validada;
- cliente de banco e módulo Prisma;
- autenticação, guards e current owner, se o produto tiver contas;
- cliente HTTP e cache do frontend;
- componentes UI acessíveis;
- configuração de TypeScript, lint, testes e cobertura;
- launcher de desenvolvimento, depois de retirar verificações específicas;
- templates de documentação, contratos e relatórios.

### Reescrever

- `backend/prisma/schema.prisma`;
- módulos dentro de `backend/src/modules`;
- controllers e rotas;
- DTOs e contratos do frontend;
- fixtures, seeds e migrações;
- prompts e adapters de IA;
- regras de autorização específicas;
- páginas e features do frontend.

### Não copiar sem revisão

- corpus bíblico e snapshots históricos;
- manifests de licenças da Bíblia App;
- `.env` ou ficheiros com chaves;
- dados de PostgreSQL;
- relatórios que afirmem resultados de outro produto;
- `backend/src/generated`;
- `node_modules`, `dist`, coverage e relatórios temporários.

## 7. Como criar um novo produto a partir do workspace

1. Definir o domínio e os seus bounded contexts.
2. Remover os módulos específicos da Bíblia App.
3. Criar um módulo mínimo do novo domínio com `domain`, `application`, `infrastructure` e `presentation`.
4. Definir entidades e ports antes dos repositórios.
5. Recriar o schema Prisma e as migrações para o novo produto.
6. Atualizar contratos HTTP e hooks do frontend.
7. Atualizar o launcher para os serviços reais do novo projeto.
8. Substituir fixtures e testes de negócio.
9. Manter os testes de infraestrutura e qualidade reutilizáveis.
10. Registar as decisões específicas em `docs/decisions`.

## 8. Regras para evitar acoplamento ao projeto original

- Não importar `biblical-canon` a partir de módulos genéricos.
- Não colocar nomes do produto em `shared`.
- Não colocar regras de negócio em `infrastructure` só porque são usadas por um controller.
- Não fazer o frontend depender de tipos internos do Prisma.
- Não fazer um módulo consultar diretamente a tabela de outro módulo.
- Não criar uma pasta `utils` genérica para esconder dependências mal definidas.
- Não transportar prompts, fixtures ou dados de exemplo como se fossem infraestrutura.
- Não confundir a estrutura de pastas com o domínio: as pastas são reutilizáveis, as entidades não.

## 9. Resultado esperado

O workspace reutilizável deve permitir trocar:

```text
Bíblia App
```

por:

```text
qualquer produto com frontend web, API modular, PostgreSQL,
autenticação opcional e integrações externas controladas
```

sem alterar os princípios centrais de separação de camadas, testes, contratos, segurança e operação.
