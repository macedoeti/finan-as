# Ambiente local

## Pre-requisitos

- Node.js 22+
- pnpm 10+

## Fluxo 1: com Docker

Use este fluxo quando o comando `docker` estiver disponível no ambiente.

### Tudo via Docker

```bash
corepack enable
pnpm docker:up
```

### Aplicação no host com banco no Docker

```bash
corepack enable
pnpm install
pnpm dev:bootstrap
pnpm dev
```

Neste modo, `pnpm dev:bootstrap` sobe o container `postgres`, valida a conexão com o banco e só depois executa Prisma generate, migrations e seed.

## Fluxo 2: sem Docker

Use este fluxo quando `docker` não estiver instalado, quando o daemon do Docker não puder ser iniciado, ou quando você já tiver um PostgreSQL acessível fora de containers.

### Passos

```bash
corepack enable
pnpm install
pnpm env:setup
```

Edite o arquivo `.env` na raiz do projeto e ajuste `DATABASE_URL` para o Postgres externo. Exemplo:

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/gestao_hub?schema=public
```

Depois rode:

```bash
pnpm dev:bootstrap
pnpm dev
```

`pnpm prisma:migrate` aplica apenas migrations já existentes. Se você estiver alterando o schema e precisar gerar uma migration nova, use `pnpm prisma:migrate:dev`.

Se quiser executar manualmente cada etapa:

```bash
pnpm db:check
pnpm prisma:generate
pnpm prisma:migrate
pnpm prisma:seed
pnpm dev
```

## Observações

- `pnpm dev:bootstrap` detecta automaticamente se o comando `docker` existe.
- Quando Docker existe, o bootstrap tenta primeiro o fluxo atual e sobe o Postgres via `docker compose`.
- Quando Docker não existe, ou quando o `docker compose` falha por daemon indisponível, o bootstrap usa `DATABASE_URL` do `.env`.
- Se nem Docker nem uma `DATABASE_URL` válida/alcançável estiverem disponíveis, o bootstrap falha com uma mensagem clara antes de rodar migrations e seed.
- O frontend usa `NEXT_PUBLIC_API_URL`.
- O backend usa `DATABASE_URL`, `JWT_SECRET` e `JWT_REFRESH_SECRET`.
- `pnpm env:setup` cria os arquivos de ambiente sem sobrescrever configurações locais existentes.
- Rodando o backend no host, use `localhost` no `DATABASE_URL`.
- Rodando tudo por `docker compose`, o container da API recebe `DATABASE_URL` com host `postgres`.
