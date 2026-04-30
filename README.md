# Sistema de Gestão Monorepo

Base profissional para o `nucon`, uma plataforma de gestão da vida financeira pessoal e familiar com arquitetura preparada para evolução, autenticação segura, RBAC, auditoria e ambiente local com ou sem Docker.

## Tecnologias

- Frontend: Next.js + TypeScript + Tailwind CSS
- Backend: NestJS + TypeScript
- Banco de dados: PostgreSQL
- ORM: Prisma
- Autenticação: JWT com refresh token
- Autorização: RBAC com perfis e permissões
- Documentação de API: Swagger
- Qualidade: ESLint + Prettier
- Infra local: Docker + Docker Compose
- Monorepo: pnpm workspaces + Turbo
- Testes: Vitest no frontend e Jest no backend
- Aplicação mobile: layout responsivo e preparação para PWA

## Estrutura

```text
apps/
  api/
  web/
packages/
  config/
  types/
  ui/
  utils/
prisma/
docker/
docs/
.github/
```

## Módulos iniciais

- Autenticação
- Usuários
- Perfis
- Permissões
- Auditoria
- Dashboard
- Configurações básicas

## Direção de produto

O `nucon` está evoluindo para ir além do controle mensal de gastos. A proposta é centralizar a vida financeira do cliente em uma experiência simples, rápida e acolhedora, cobrindo receitas, despesas, recorrências, patrimônio, família, metas e DRE pessoal.

Documentação de visão:

- [Direção de produto](./docs/product-direction.md)

## Como subir localmente

### Opção 1: tudo via Docker

Depois de clonar o projeto:

```bash
corepack enable
pnpm docker:up
```

Essa opção não exige copiar arquivos `.env` manualmente. O `docker compose` sobe Postgres, API e frontend com valores locais padrão.
Ela também aplica migrations e seed automaticamente na API ao iniciar os containers.

### Opção 2: desenvolvimento local com PostgreSQL fora do Docker

Use este fluxo quando o comando `docker` não estiver disponível no ambiente, quando o daemon do Docker não puder ser iniciado, ou quando você já tiver um PostgreSQL local ou remoto acessível.

1. Instale Node.js 22+ e pnpm 10+.
2. Instale dependências:

```bash
corepack enable
pnpm install
```

3. Gere os arquivos `.env`:

```bash
pnpm env:setup
```

4. Ajuste `DATABASE_URL` no arquivo `.env` para apontar para o PostgreSQL já disponível.

5. Valide a conexão, rode migrations e seed:

```bash
pnpm dev:bootstrap
```

6. Rode frontend e backend em modo desenvolvimento:

```bash
pnpm dev
```

Se o PostgreSQL ainda não estiver acessível ou `DATABASE_URL` estiver inválida, o bootstrap falha com uma mensagem clara antes de tentar migrations e seed.

### Opção 3: desenvolvimento local com banco no Docker

Use este fluxo quando você quiser rodar a aplicação no host, mas deixar apenas o banco dentro do Docker.

```bash
corepack enable
pnpm install
pnpm dev:bootstrap
pnpm dev
```

Quando o comando `docker` existe, `pnpm dev:bootstrap` tenta primeiro o fluxo atual: sobe o Postgres via `docker compose`, valida a conexão e depois executa Prisma generate, migrations e seed. Se o Docker CLI existir, mas o daemon não estiver disponível ou o `docker compose` falhar, o bootstrap faz fallback para `DATABASE_URL`.

Importante: `pnpm prisma:migrate` aplica apenas migrações já versionadas, sem prompt interativo. Para criar uma nova migração em desenvolvimento, use `pnpm prisma:migrate:dev`.

## Setup manual equivalente

### Manual com Docker

```bash
pnpm env:setup
pnpm db:up
pnpm db:wait
pnpm prisma:generate
pnpm prisma:migrate
pnpm prisma:seed
pnpm dev
```

### Manual sem Docker

```bash
pnpm env:setup
# ajuste DATABASE_URL no arquivo .env
pnpm db:check
pnpm prisma:generate
pnpm prisma:migrate
pnpm prisma:seed
pnpm dev
```

## URLs padrão

- Web: `http://localhost:3000`
- API: `http://localhost:3001`
- Swagger: `http://localhost:3001/docs`

## Credenciais iniciais

- Email: `admin@example.com`
- Senha: `Admin@12345`

## Padrão de branches e commits

- Branch principal: `main`
- Branches de feature: `feature/<nome>`
- Branches de correções: `fix/<nome>`
- Branches de hotfix: `hotfix/<nome>`
- Commits sugeridos: Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`)

## Produção

Esta base já atende desenvolvimento estruturado, mas ainda precisa de:

- rotação e blacklist de refresh tokens em armazenamento dedicado
- observabilidade e alertas
- hardening de headers, rate limiting e segredos gerenciados por ambiente
- pipeline de deploy por ambiente
- testes de integração e ponta a ponta mais amplos

## Observações sobre ambiente

- `pnpm env:setup` cria `.env`, `apps/api/.env` e `apps/web/.env.local` a partir dos exemplos, sem sobrescrever arquivos existentes.
- `pnpm dev:bootstrap` detecta se o comando `docker` existe. Se existir, tenta subir o Postgres via `docker compose`. Se isso falhar, ou se o comando não existir, o bootstrap valida `DATABASE_URL` no `.env` e usa o PostgreSQL externo já disponível.
- Para rodar o backend fora do Docker, use `localhost` no `DATABASE_URL`.
- No `docker compose`, o banco é resolvido pelo hostname `postgres`, por isso o compose usa `DOCKER_DATABASE_URL`.
- O frontend já possui `manifest`, `themeColor` e `display: standalone`, ficando pronto para a evolução para PWA.
- Nesta base o frontend persiste sessão em `sessionStorage` com renovação por refresh token. Para produção, o ideal é migrar refresh token para cookie `httpOnly`.

Documentação adicional:

- [Arquitetura](./docs/architecture.md)
- [Roadmap](./docs/roadmap.md)
- [Ambiente local](./docs/local-setup.md)
- [Hardening inicial](./docs/security-hardening.md)
