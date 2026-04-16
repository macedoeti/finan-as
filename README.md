# Transformação de carreira

Aplicação web profissional para cadastro e acompanhamento de alunos em jornada de transição de carreira.

## Stack

- Frontend: React + Vite
- Backend: Flask
- Banco de dados: SQLite
- Deploy: Docker + Render

## Estrutura

- `frontend/`: interface React
- `backend/`: API Flask e banco SQLite
- `.venv/`: ambiente virtual Python local
- `.tools/node/`: Node.js local do projeto
- `Dockerfile`: imagem pronta para deploy
- `render.yaml`: configuração inicial para publicar na Render

## Como rodar em desenvolvimento

### Backend

```bash
cd "/Users/danilomacedo/Documents/New project"
./.venv/bin/python backend/app.py
```

API disponível em `http://127.0.0.1:5001`.

### Frontend

```bash
cd "/Users/danilomacedo/Documents/New project/frontend"
PATH="/Users/danilomacedo/Documents/New project/.tools/node/bin:$PATH" npm run dev
```

Interface disponível em `http://127.0.0.1:5173`.

## Como gerar a versão de produção

```bash
cd "/Users/danilomacedo/Documents/New project/frontend"
PATH="/Users/danilomacedo/Documents/New project/.tools/node/bin:$PATH" npm run build
```

Depois rode o backend e acesse `http://127.0.0.1:5001`. O Flask serve automaticamente o build do frontend em `frontend/dist`.

## Publicação

### GitHub

Crie um repositório vazio no GitHub e conecte o remoto:

```bash
cd "/Users/danilomacedo/Documents/New project"
git remote add origin https://github.com/SEU_USUARIO/SEU_REPOSITORIO.git
git add .
git commit -m "Initial launch"
git push -u origin main
```

Documentação oficial do GitHub usada como referência:
- [Adding existing source code to GitHub](https://docs.github.com/get-started/importing-your-projects-to-github/importing-source-code-to-github/adding-an-existing-project-to-github-using-the-command-line)
- [Managing remote repositories](https://docs.github.com/en/get-started/git-basics/managing-remote-repositories)

### Colocar na internet com Render

O projeto já está preparado com `Dockerfile` e `render.yaml`.

Passos:

1. Publique o código no GitHub.
2. Crie uma conta na Render e conecte seu GitHub.
3. Crie um novo Web Service a partir do repositório.
4. A Render detectará o `render.yaml` e poderá criar o serviço automaticamente.

Observação importante:
- Segundo a documentação oficial da Render, serviços `free` funcionam, mas o sistema de arquivos é efêmero.
- Isso significa que o SQLite pode perder dados em novos deploys ou reinícios.
- Para persistir SQLite na Render, é necessário um Persistent Disk, e a documentação atual informa que discos persistentes exigem serviço pago.

Referências oficiais:
- [Deploy for Free](https://render.com/docs/free)
- [Deploying on Render](https://render.com/docs/deploys/)
- [Persistent Disks](https://render.com/docs/disks)
- [Blueprint YAML Reference](https://render.com/docs/blueprint-spec)
