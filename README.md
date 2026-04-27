# Sistema de Gestao Monorepo

Base profissional para um sistema de gestao web responsivo com arquitetura preparada para evolucao, autenticacao segura, RBAC, auditoria e ambiente local com ou sem Docker.

## Stack

- Frontend: Next.js + TypeScript + Tailwind CSS
- Backend: NestJS + TypeScript
- Banco de dados: PostgreSQL
- ORM: Prisma
- Autenticacao: JWT com refresh token
- Autorizacao: RBAC com roles e permissions
- Documentacao de API: Swagger
- Qualidade: ESLint + Prettier
- Infra local: Docker + Docker Compose
- Monorepo: pnpm workspaces + Turbo
- Testes: Vitest no frontend e Jest no backend
- Mobile readiness: layout responsivo e preparacao para PWA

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

## Modulos iniciais

- Auth
- Users
- Roles
- Permissions
- Audit Logs
- Dashboard
- Configuracoes basicas

## Como subir localmente

### Opcao 1: tudo via Docker

Depois de clonar o projeto:

```bash
corepack enable
pnpm docker:up
```

Essa opcao nao exige copiar arquivos `.env` manualmente. O `docker compose` sobe Postgres, API e frontend com valores locais padrao.
Ela tambem aplica migrations e seed automaticamente na API ao iniciar os containers.

### Opcao 2: desenvolvimento local com PostgreSQL fora do Docker

Use este fluxo quando o comando `docker` nao estiver disponivel no ambiente, quando o daemon do Docker nao puder ser iniciado, ou quando voce ja tiver um PostgreSQL local ou remoto acessivel.

1. Instale Node.js 22+ e pnpm 10+.
2. Instale dependencias:

```bash
corepack enable
pnpm install
```

3. Gere os arquivos `.env`:

```bash
pnpm env:setup
```

4. Ajuste `DATABASE_URL` no arquivo `.env` para apontar para o PostgreSQL ja disponivel.

5. Valide a conexao, rode migrations e seed:

```bash
pnpm dev:bootstrap
```

6. Rode frontend e backend em modo desenvolvimento:

```bash
pnpm dev
```

Se o PostgreSQL ainda nao estiver acessivel ou `DATABASE_URL` estiver invalida, o bootstrap falha com uma mensagem clara antes de tentar migrations e seed.

### Opcao 3: desenvolvimento local com banco no Docker

Use este fluxo quando voce quiser rodar a aplicacao no host, mas deixar apenas o banco dentro do Docker.

```bash
corepack enable
pnpm install
pnpm dev:bootstrap
pnpm dev
```

Quando o comando `docker` existe, `pnpm dev:bootstrap` tenta primeiro o fluxo atual: sobe o Postgres via `docker compose`, valida a conexao e depois executa Prisma generate, migrations e seed. Se o Docker CLI existir, mas o daemon nao estiver disponivel ou o `docker compose` falhar, o bootstrap faz fallback para `DATABASE_URL`.

Importante: `pnpm prisma:migrate` aplica apenas migrations ja versionadas, sem prompt interativo. Para criar uma nova migration em desenvolvimento, use `pnpm prisma:migrate:dev`.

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

## URLs padrao

- Web: `http://localhost:3000`
- API: `http://localhost:3001`
- Swagger: `http://localhost:3001/docs`

## Credenciais seed

- Email: `admin@example.com`
- Senha: `Admin@12345`

## Branches e commits

- Branch principal: `main`
- Feature branches: `feature/<nome>`
- Fix branches: `fix/<nome>`
- Hotfix branches: `hotfix/<nome>`
- Commits sugeridos: Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`)

## Producao

Esta base ja atende desenvolvimento estruturado, mas ainda precisa de:

- rotacao e blacklist de refresh tokens em storage dedicado
- observabilidade e alertas
- hardening de headers, rate limiting e segredos gerenciados por ambiente
- pipeline de deploy por ambiente
- testes de integracao e e2e mais amplos

## Observacoes sobre ambiente

- `pnpm env:setup` cria `.env`, `apps/api/.env` e `apps/web/.env.local` a partir dos exemplos, sem sobrescrever arquivos existentes.
- `pnpm dev:bootstrap` detecta se o comando `docker` existe. Se existir, tenta subir o Postgres via `docker compose`. Se isso falhar, ou se o comando nao existir, o bootstrap valida `DATABASE_URL` no `.env` e usa o PostgreSQL externo ja disponivel.
- Para rodar o backend fora do Docker, use `localhost` no `DATABASE_URL`.
- No `docker compose`, o banco e resolvido pelo hostname `postgres`, por isso o compose usa `DOCKER_DATABASE_URL`.
- O frontend ja possui `manifest`, `themeColor` e `display: standalone`, ficando pronto para a evolucao PWA.
- Nesta base o frontend persiste sessao em `sessionStorage` com renovacao por refresh token. Para producao, o ideal e migrar refresh token para cookie `httpOnly`.

Documentacao adicional:

- [Arquitetura](./docs/architecture.md)
- [Roadmap](./docs/roadmap.md)
- [Ambiente local](./docs/local-setup.md)
- [Hardening inicial](./docs/security-hardening.md)
