import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

function getCommandName(command) {
  if (command === 'pnpm' && process.platform === 'win32') {
    return 'pnpm.cmd';
  }

  if (command === 'docker' && process.platform === 'win32') {
    return 'docker.exe';
  }

  return command;
}

function run(command, args, options = {}) {
  const result = spawnSync(getCommandName(command), args, {
    cwd: process.cwd(),
    stdio: 'inherit',
    env: process.env,
    ...options,
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    throw new Error(`Falha ao executar: ${[command, ...args].join(' ')}`);
  }
}

function runWithOutput(command, args, options = {}) {
  const result = spawnSync(getCommandName(command), args, {
    cwd: process.cwd(),
    encoding: 'utf8',
    env: process.env,
    ...options,
  });

  if (result.error) {
    throw result.error;
  }

  return result;
}

function hasDocker() {
  const result = spawnSync(getCommandName('docker'), ['--version'], {
    cwd: process.cwd(),
    stdio: 'ignore',
    env: process.env,
  });

  return result.status === 0;
}

function main() {
  const checkScriptPath = resolve(process.cwd(), 'scripts/check-postgres.mjs');
  let usingExternalDatabase = false;

  if (hasDocker()) {
    console.log('Docker detectado. Subindo o Postgres via docker compose...');
    try {
      const dockerResult = runWithOutput('docker', ['compose', 'up', '-d', 'postgres']);

      if (dockerResult.status !== 0) {
        const dockerFailure = [dockerResult.stderr, dockerResult.stdout]
          .filter(Boolean)
          .join('\n')
          .trim();

        console.warn(
          'Docker foi detectado, mas o Postgres nao conseguiu subir via docker compose. O bootstrap vai tentar usar DATABASE_URL do arquivo .env.',
        );

        if (dockerFailure) {
          console.warn(dockerFailure);
        }

        usingExternalDatabase = true;
      }
    } catch (error) {
      console.warn(
        `Docker foi detectado, mas nao ficou disponivel para subir o Postgres. O bootstrap vai tentar usar DATABASE_URL do arquivo .env.\n${error.message}`,
      );
      usingExternalDatabase = true;
    }
  } else {
    console.log(
      'Docker nao encontrado. O bootstrap vai usar DATABASE_URL do arquivo .env para um PostgreSQL externo.',
    );
    usingExternalDatabase = true;
  }

  if (usingExternalDatabase) {
    console.log('Validando a conexao com o PostgreSQL externo...');
  } else {
    console.log('Validando a conexao com o PostgreSQL iniciado pelo Docker...');
  }

  run(process.execPath, [checkScriptPath, '--wait']);

  console.log('Gerando o Prisma Client...');
  run('pnpm', ['prisma:generate']);

  console.log('Aplicando migrations...');
  run('pnpm', ['prisma:migrate']);

  console.log('Executando seed inicial...');
  run('pnpm', ['prisma:seed']);

  console.log('Bootstrap concluido com sucesso.');
}

try {
  main();
} catch (error) {
  if (error.code === 'ENOENT') {
    console.error(
      "Nem Docker nem um DATABASE_URL valida foram suficientes para preparar o ambiente. Verifique se o comando necessario esta disponivel e se o arquivo .env foi gerado com 'pnpm env:setup'.",
    );
    process.exit(1);
  }

  console.error(error.message);
  process.exit(1);
}
