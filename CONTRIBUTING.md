# Como trabalhamos neste repositório

Este guia é para todos que participam do projeto, inclusive quem não programa. Ele explica o caminho de uma mudança até chegar ao aplicativo.

## O caminho de uma mudança

1. **Branch**: cada tarefa ganha um branch próprio, com nome curto e descritivo, por exemplo `etapa-2-banco` ou `corrige-grafico-dre`.
2. **Commits**: pequenos registros de alteração, cada um com uma mensagem que diz o que mudou e por quê.
3. **Pull request (PR)**: quando a tarefa está pronta, abre-se um PR para o `main`. O modelo de descrição já vem preenchido com as perguntas que importam.
4. **Revisão**: pelo menos uma pessoa lê e aprova o PR. Quem pediu a mudança confere se o resultado é o esperado (por exemplo, se os números batem com o Power BI).
5. **Merge**: com a aprovação, o PR é juntado ao `main`.

Regras simples:

- Ninguém altera o `main` direto. Tudo passa por PR.
- PRs pequenos: uma etapa ou uma correção por vez. PR pequeno é revisado melhor e mais rápido.
- Nada de senhas, tokens ou planilhas reais no repositório.

## Mensagens de commit

Usamos o padrão [Conventional Commits](https://www.conventionalcommits.org/pt-br/), que deixa o histórico fácil de ler:

| Prefixo | Quando usar | Exemplo |
|---|---|---|
| `feat:` | funcionalidade nova | `feat: tela de premissas 2027` |
| `fix:` | correção de erro | `fix: margem bruta somava devoluções duas vezes` |
| `docs:` | só documentação | `docs: atualiza pendências` |
| `chore:` | manutenção, configuração | `chore: atualiza dependências` |
| `db:` | mudança no banco (migrations) | `db: cria tabela de premissas` |

## Mudanças no banco de dados

Toda alteração de tabela é feita por um arquivo de *migration* em `supabase/migrations/`, nunca "à mão" no painel do Supabase. Assim o banco pode ser recriado do zero, e cada mudança fica revisada e registrada.

## Decisões importantes

Quando escolhemos uma tecnologia ou um jeito de fazer que afeta o projeto todo, registramos em `docs/decisoes/` (um arquivo por decisão, numerado). Isso responde, meses depois, à pergunta "por que fizemos assim?".

## Glossário rápido

- **Repositório**: a pasta do projeto guardada no GitHub, com todo o histórico.
- **Branch**: linha paralela de trabalho; não afeta o `main` até ser aprovada.
- **Commit**: um registro de alteração, como um "salvar" com descrição.
- **Pull request (PR)**: pedido para juntar um branch ao `main`, com revisão.
- **Merge**: o ato de juntar o PR aprovado ao `main`.
- **Migration**: script numerado que cria ou altera tabelas do banco.
- **Deploy**: publicar uma versão do app no servidor (CloudPanel).
