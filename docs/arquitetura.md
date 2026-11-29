# Arquitetura

## Visão geral

```mermaid
flowchart LR
    subgraph Medicinal[Rede da Medicinal]
        ERP[(ERP Fórmula Certa<br/>Firebird)]
        N8N[n8n]
        DB[(Supabase self-hosted<br/>Postgres + Auth)]
    end
    PBI[Power BI Service<br/>dataflow: saldo bancário e estoque]
    XLS[Excel do plano anual]
    APP[App de planejamento<br/>TanStack Start no CloudPanel]
    USR[Usuários]

    ERP -->|leitura, agendado| N8N --> DB
    PBI -.->|origem a confirmar| N8N
    XLS -->|importador do app| DB
    DB <--> APP
    USR -->|login| APP
```

## Componentes

| Componente | Papel | Situação |
|---|---|---|
| ERP Fórmula Certa (Firebird) | Fonte do realizado: vendas, custos, despesas. Só leitura. | Acesso de leitura pendente |
| n8n | Copia periodicamente os dados do ERP para o banco. Já lê o Firebird hoje. | Existe |
| Supabase self-hosted | Banco (Postgres), login dos usuários e regras de acesso. | Existe; acesso externo a validar |
| Excel do plano | Onde o plano oficial do ano é montado; depois importado no app. | Usuário vai montar |
| Power BI Service (dataflow) | Hoje fornece saldo bancário e estoque. Origem real a confirmar. | Pendente |
| App (TanStack) | Telas de planejamento, planejado x realizado e gráficos. | Etapa 6 em diante |
| CloudPanel | Hospedagem do app. | Existe |

## Modelo de dados (rascunho, detalhado na etapa 2)

A ideia central: **planejado e realizado no mesmo formato**, para comparar linha a linha.

- `conta_dre`: plano de contas da DRE (Receita Bruta, Deduções, CMV, Despesas...), com ordem e nível, igual ao Power BI.
- `realizado_mensal`: valor por conta, mês e ano, vindo do ERP.
- `cenario`: versões do plano (ex.: "Plano 2027 oficial", "Revisão julho").
- `planejado_mensal`: valor por conta, mês, ano e cenário, vindo do Excel.
- `premissa`: premissas do ano (crescimento, ticket médio, inflação etc.) por cenário.
- `endividamento`: lançamentos manuais de dívidas.
- `indicador_mensal`: saldo bancário, estoque e outros indicadores das telas MID.

## Pontos em aberto que afetam a arquitetura

1. **Onde o app enxerga o banco.** Se o Supabase só é acessível pela VPN, o servidor do CloudPanel precisa estar na mesma rede (ou ter um túnel). Ver [decisão 0001](decisoes/0001-stack-do-app.md).
2. **Origem do saldo bancário e do estoque.** Precisamos abrir o dataflow no Power BI Service para ver de onde ele lê.
