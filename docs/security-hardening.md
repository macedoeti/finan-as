# Hardening Inicial

## O que foi reforçado

- validação de entrada com normalização de strings em DTOs sensíveis
- `ParseUUIDPipe` para ids de usuário
- filtro global de erros com `requestId`, `path`, `method` e logging
- middleware de `requestId` e logging inicial de requests
- `Cache-Control: no-store` nos endpoints de autenticação
- rate limit global e limites mais restritivos em login e refresh
- revisão do armazenamento de tokens no frontend para manter apenas access e refresh token em `sessionStorage`
- catálogo centralizado de permissões e perfis para evitar divergência entre seed, tipos e aplicação
- auditoria preparada com campo `metadata` para contexto adicional
- env validation mais estrita para segredos JWT e parâmetros operacionais

## Observações

- O refresh token ainda trafega no corpo da requisição e fica em `sessionStorage`. Para produção, a recomendação continua sendo cookie `httpOnly`, `Secure` e `SameSite`.
- O throttling atual usa armazenamento em memória, suficiente para ambiente local e MVP inicial. Em produção, o ideal é usar armazenamento centralizado, como Redis.
- O logging atual é inicial e estruturado o bastante para troubleshooting. Em produção, vale evoluir para logger JSON dedicado e stack de observabilidade.

## Rate limit atual

- throttle global: configurado por `THROTTLE_GLOBAL_LIMIT` e `THROTTLE_GLOBAL_TTL_MS`
- login: `5` tentativas por `60` segundos
- refresh: `10` tentativas por `60` segundos

## Variáveis relevantes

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

Isso prepara a base para correlação futura com logs, jobs, eventos e trilhas completas de investigação.
