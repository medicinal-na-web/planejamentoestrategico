# app

Aplicativo web de planejamento da Medicinal (TanStack Start, React, TypeScript). Ver [docs/plano-v1.md](../docs/plano-v1.md) e a decisão [0001](../docs/decisoes/0001-stack-do-app.md).

## Rodar no computador

Precisa do Node.js 22 e de acesso ao Supabase (provavelmente pela VPN).

```bash
cd app
cp .env.example .env   # preencha SUPABASE_ANON_KEY (nunca a service_role)
npm ci
npm run dev            # abre em http://localhost:3000
```

O arquivo `.env` fica só na sua máquina: ele está no `.gitignore` e nunca vai para o GitHub.

## Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento, recarrega ao salvar |
| `npm run typecheck` | Confere os tipos do TypeScript |
| `npm test` | Roda os testes automáticos (vitest) |
| `npm run build` | Gera a versão de produção em `dist/` |
| `npm start` | Roda a versão de produção (depois do build) |

Os mesmos passos rodam no GitHub a cada PR (`.github/workflows/app.yml`).

## Como está organizado

- `src/routes/`: as telas. `login.tsx` é a entrada; `_app.tsx` é o layout de quem está logado; `_app/index.tsx` é o Mapa dos indicadores.
- `src/server/`: código que roda só no servidor (login, leitura do banco). É o único lugar que fala com o Supabase.
- `src/lib/`: regras puras (montar a DRE, formatar números, papéis de acesso), com testes ao lado (`*.test.ts`).

## Segurança

- Cada usuário entra com o próprio e-mail e senha do Supabase. A sessão fica num cookie `httpOnly`, que o JavaScript da página não consegue ler.
- O banco aplica as regras de acesso (RLS): quem não tem papel em `planejamento.perfil` não vê nenhum dado, mesmo chamando o servidor direto.
- As versões das bibliotecas são fixas e têm pelo menos duas semanas de publicadas (`.npmrc`), para reduzir o risco de pacotes comprometidos.

## Acesso aberto (temporário)

Decisão de 04/12/2026: enquanto o app está em construção, ele não pede login. Com `ACESSO_ABERTO_EMAIL` e `ACESSO_ABERTO_SENHA` preenchidos no `.env` do servidor, quem abre o app entra sozinho com um usuário técnico do Supabase (criado com `/mnt/project-files/banco/7-usuario-acesso-aberto.sql`).

- O banco continua fechado: só o servidor do app conhece essa senha.
- Atenção: qualquer pessoa com o link do app vê os dados. Não divulgue o endereço.
- Para voltar a exigir login, apague as duas variáveis e reinicie o app. Nada muda no código.
