# Hardening Inicial

## O que foi reforcado

- validacao de entrada com normalizacao de strings em DTOs sensiveis
- `ParseUUIDPipe` para ids de usuario
- filtro global de erros com `requestId`, `path`, `method` e logging
- middleware de `requestId` e logging inicial de requests
- `Cache-Control: no-store` nos endpoints de autenticacao
- rate limit global e rate limit mais restritivo em login e refresh
- revisao do armazenamento de tokens no frontend para manter apenas access e refresh token em `sessionStorage`
- catalogo centralizado de permissoes e perfis para evitar drift entre seed, tipos e aplicacao
- auditoria preparada com campo `metadata` para contexto adicional
- env validation mais estrita para segredos JWT e parametros operacionais

## Observacoes

- O refresh token ainda trafega no corpo da requisicao e fica em `sessionStorage`. Para producao, a recomendacao continua sendo cookie `httpOnly`, `Secure` e `SameSite`.
- O throttling atual usa armazenamento em memoria, suficiente para ambiente local e MVP inicial. Em producao, o ideal e usar storage centralizado, como Redis.
- O logging atual e inicial e estruturado o bastante para troubleshooting. Em producao, vale evoluir para logger JSON dedicado e stack de observabilidade.

## Rate limit atual

- throttle global: configurado por `THROTTLE_GLOBAL_LIMIT` e `THROTTLE_GLOBAL_TTL_MS`
- login: `5` tentativas por `60` segundos
- refresh: `10` tentativas por `60` segundos

## Variaveis relevantes

- `JWT_SECRET`
- `JWT_REFRESH_SECRET`
- `LOG_LEVEL`
- `THROTTLE_GLOBAL_LIMIT`
- `THROTTLE_GLOBAL_TTL_MS`

## Auditoria

O campo `metadata` em `audit_logs` agora permite anexar contexto como:

- `requestId`
- `method`
- `path`

Isso prepara a base para correlacao futura com logs, jobs, eventos e trilhas completas de investigacao.
