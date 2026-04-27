import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const DEFAULT_TIMEOUT_MS = 60_000;
const waitForConnection = process.argv.includes('--wait');

function parseEnvFile(filePath) {
  if (!existsSync(filePath)) {
    return {};
  }

  const contents = readFileSync(filePath, 'utf8');
  const entries = {};

  for (const rawLine of contents.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }

    const separatorIndex = line.indexOf('=');
    if (separatorIndex === -1) {
      continue;
    }

    const key = line.slice(0, separatorIndex).trim();
    let value = line.slice(separatorIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    entries[key] = value;
  }

  return entries;
}

function loadEnv() {
  const envPath = resolve(process.cwd(), '.env');
  return {
    ...process.env,
    ...parseEnvFile(envPath),
  };
}

function getDatabaseUrl(env) {
  const databaseUrl = env.DATABASE_URL?.trim();

  if (!databaseUrl) {
    throw new Error(
      "DATABASE_URL nao esta definida. Rode 'pnpm env:setup' para gerar o .env ou configure um Postgres externo manualmente.",
    );
  }

  let parsedUrl;

  try {
    parsedUrl = new URL(databaseUrl);
  } catch {
    throw new Error(
      `DATABASE_URL invalida: '${databaseUrl}'. Use uma URL PostgreSQL no formato postgresql://usuario:senha@host:porta/banco?schema=public.`,
    );
  }

  if (!['postgresql:', 'postgres:'].includes(parsedUrl.protocol)) {
    throw new Error(
      `DATABASE_URL invalida: protocolo '${parsedUrl.protocol}' nao suportado. Use 'postgresql://' ou 'postgres://'.`,
    );
  }

  if (!parsedUrl.hostname || !parsedUrl.pathname || parsedUrl.pathname === '/') {
    throw new Error(
      "DATABASE_URL invalida: informe host, porta e nome do banco. Exemplo: postgresql://postgres:postgres@localhost:5432/gestao_hub?schema=public.",
    );
  }

  return databaseUrl;
}

function sleep(ms) {
  return new Promise((resolvePromise) => setTimeout(resolvePromise, ms));
}

function getPnpmCommand() {
  return process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm';
}

function tryConnect(databaseUrl) {
  return spawnSync(
    getPnpmCommand(),
    ['exec', 'prisma', 'db', 'execute', '--stdin', '--url', databaseUrl],
    {
      cwd: process.cwd(),
      encoding: 'utf8',
      input: 'SELECT 1;',
      env: {
        ...process.env,
        DATABASE_URL: databaseUrl,
      },
    },
  );
}

async function main() {
  const env = loadEnv();
  const databaseUrl = getDatabaseUrl(env);
  const deadline = Date.now() + DEFAULT_TIMEOUT_MS;
  let lastFailure = '';

  while (true) {
    const result = tryConnect(databaseUrl);

    if (result.status === 0) {
      console.log('Postgres validado com sucesso.');
      return;
    }

    lastFailure = [result.stderr, result.stdout].filter(Boolean).join('\n').trim();

    if (!waitForConnection || Date.now() >= deadline) {
      throw new Error(
        `Nao foi possivel conectar ao PostgreSQL usando DATABASE_URL.\n${lastFailure || 'A conexao falhou sem detalhes adicionais.'}`,
      );
    }

    console.log('Aguardando o PostgreSQL ficar disponivel...');
    await sleep(1_000);
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
