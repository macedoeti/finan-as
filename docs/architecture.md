# Arquitetura

## Visão geral

O repositório adota monorepo com `pnpm workspaces` e `turbo` para compartilhar configurações, tipos e utilitários entre `apps/web` e `apps/api`.

## Camadas

- `apps/web`: interface Next.js com App Router, rotas protegidas e preparação para PWA.
- `apps/api`: API NestJS modular com autenticação, usuários, RBAC, auditoria e Swagger.
- `packages/config`: configurações compartilhadas de TypeScript, ESLint, Tailwind e PostCSS.
- `packages/types`: contratos reutilizáveis entre frontend e backend.
- `packages/utils`: funções puras e helpers compartilhados.
- `packages/ui`: componentes base reutilizáveis do frontend.
- `prisma`: schema, migrations futuras e seed.

## Decisões de arquitetura

- JWT de acesso com refresh token persistido em tabela de sessões.
- RBAC baseado em perfis e permissões para manter granularidade.
- Prisma como fonte de verdade de dados relacionais.
- Auditoria centralizada para operações relevantes.
- Menu e rotas do frontend orientados por permissões recebidas da API.

## Evolução futura

- multitenancy
- fila para auditoria e eventos de domínio
- cache distribuído
- armazenamento de arquivos
- notificações
