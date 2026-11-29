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

## Modelo de dados

A ideia central: **planejado e realizado no mesmo formato**, para comparar linha a linha. Tudo fica no schema `planejamento` (detalhes em `supabase/migrations/` e regras em [regras-dre.md](regras-dre.md)).

```mermaid
erDiagram
    dre_grupo ||--o{ conta : "linha da DRE"
    dre_categoria ||--o{ conta : agrupa
    conta ||--o{ realizado_mensal : ""
    empresa ||--o{ realizado_mensal : ""
    conta ||--o{ planejado_mensal : ""
    cenario ||--o{ planejado_mensal : ""
    cenario ||--o{ premissa : ""
```

- `dre_grupo`: as linhas da DRE (a até q), com sinal e subtotais.
- `dre_categoria` e `conta`: plano de contas copiado do Power BI (129 contas), com o método de projeção de cada uma.
- `realizado_mensal`: valor por conta, empresa e mês, vindo do ERP pelo n8n.
- `cenario`, `planejado_mensal`, `premissa`: versões do plano, importadas do Excel. Um cenário oficial por ano.
- `endividamento`: digitado no app.
- `indicador_mensal`: saldo bancário, estoque e outros indicadores das telas MID.
- `perfil`: quem acessa e com que papel (admin, editor, leitor).
- Visões `dre_mensal` e `dre_conta_mensal`: a DRE pronta para as telas, com subtotais.

## Pontos em aberto que afetam a arquitetura

1. **Onde o app enxerga o banco.** Se o Supabase só é acessível pela VPN, o servidor do CloudPanel precisa estar na mesma rede (ou ter um túnel). Ver [decisão 0001](decisoes/0001-stack-do-app.md).
2. **Origem do saldo bancário e do estoque.** Precisamos abrir o dataflow no Power BI Service para ver de onde ele lê.
