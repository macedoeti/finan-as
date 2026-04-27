# Arquitetura

## Visao geral

O repositório adota monorepo com `pnpm workspaces` e `turbo` para compartilhar configuracoes, tipos e utilitarios entre `apps/web` e `apps/api`.

## Camadas

- `apps/web`: interface Next.js com App Router, rotas protegidas e preparacao para PWA.
- `apps/api`: API NestJS modular com auth, usuarios, RBAC, auditoria e Swagger.
- `packages/config`: configuracoes compartilhadas de TypeScript, ESLint, Tailwind e PostCSS.
- `packages/types`: contratos reutilizaveis entre frontend e backend.
- `packages/utils`: funcoes puras e helpers compartilhados.
- `packages/ui`: componentes base reutilizaveis do frontend.
- `prisma`: schema, migrations futuras e seed.

## Decisoes de arquitetura

- JWT de acesso com refresh token persistido em tabela de sessoes.
- RBAC baseado em roles e permissions para manter granularidade.
- Prisma como fonte de verdade de dados relacionais.
- Auditoria centralizada para operacoes relevantes.
- Menu e rotas do frontend orientados por permissoes recebidas da API.

## Evolucao futura

- multitenancy
- fila para auditoria e eventos de dominio
- cache distribuido
- armazenamento de arquivos
- notificacoes
