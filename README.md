# Planejamento Estratégico Medicinal

Aplicativo interno da Medicinal para **montar o planejamento anual** (premissas e DRE planejada) e **acompanhar planejado x realizado mês a mês**, começando por 2027 e seguindo ano a ano.

Ele substitui o relatório do Power BI "Mapa dos Indicadores" (telas *MID - Mapa Indicadores*, *MID - Gráficos DRE* e *MID - Outros Gráficos*) e acrescenta uma tela no estilo planilha com os anos anteriores, a DRE planejada e as premissas.

> Repositório **privado**. Não coloque aqui senhas, planilhas reais nem dados de clientes. Veja [Segurança](#segurança).

## Como as peças se encaixam

```mermaid
flowchart LR
    ERP[(ERP Fórmula Certa<br/>Firebird)] -->|n8n copia os dados| DB[(Supabase<br/>servidor da Medicinal)]
    XLS[Planilha do plano 2027<br/>Excel] -->|importador| DB
    MAN[Endividamento<br/>digitado no app] --> DB
    DB --> APP[App de planejamento<br/>TanStack, no CloudPanel]
    APP --> U[Diretoria, sócios,<br/>financeiro]
```

Detalhes em [docs/arquitetura.md](docs/arquitetura.md).

## Organização das pastas

| Pasta | O que fica aqui |
|---|---|
| `app/` | O aplicativo web (telas, login, gráficos). Começa na etapa 6. |
| `supabase/migrations/` | Scripts que criam e alteram as tabelas do banco, em ordem. Começa na etapa 2. |
| `n8n/workflows/` | Cópia exportada dos fluxos do n8n que levam os dados do ERP ao banco (sem senhas). Etapa 3. |
| `docs/` | Documentação: arquitetura, plano de etapas, decisões e pendências. |
| `docs/decisoes/` | Registro das decisões de arquitetura (por que escolhemos cada coisa). |
| `docs/regras-dre.md` | Como a DRE é calculada (copiado do Power BI) e inconsistências encontradas. |

## Andamento

O plano da versão 1 tem 9 etapas, entregues uma de cada vez. Situação atual em [docs/plano-v1.md](docs/plano-v1.md). O que depende de acessos ou respostas está em [docs/pendencias.md](docs/pendencias.md).

## Como trabalhamos

Resumo do fluxo (detalhes em [CONTRIBUTING.md](CONTRIBUTING.md)):

1. Toda mudança nasce num **branch** (uma cópia paralela do código).
2. Ao terminar, abre-se um **pull request (PR)**: o pedido para juntar a mudança ao código principal (`main`).
3. Alguém revisa e aprova o PR. Só então ele entra no `main`.
4. O `main` é sempre a versão que funciona e que vai para produção.

## Segurança

- Senhas, chaves e tokens ficam no arquivo `.env` (que o Git ignora) e no painel do CloudPanel. O modelo dos nomes está em [`.env.example`](.env.example).
- Planilhas, extrações do ERP e arquivos do Power BI **não** entram no repositório (o `.gitignore` já bloqueia `.xlsx`, `.csv`, `.pbix`, `.fdb`).
- O acesso ao ERP é somente leitura.
