# Fluxos do n8n

Cópias exportadas (JSON) dos fluxos que levam os dados do ERP para o banco. Começam na **etapa 3**.

Antes de salvar aqui, confira que o JSON não contém senhas: no n8n as credenciais ficam separadas dos fluxos, e é assim que deve continuar.

| Arquivo | Fluxo no n8n | Situação |
|---|---|---|
| `planejamento-carga-realizado.json` | Planejamento - Carga do realizado (diário) | Criado e **desligado**. Liga depois que o schema `planejamento` estiver liberado na API e a primeira carga for conferida. |
| `planejamento-explorador-dre.json` | Planejamento - Explorador DRE (somente leitura) | Ferramenta de conferência. Fica desligado; é ligado por segundos só para uma consulta. Caminho e segredo do webhook foram trocados por `<...>` nesta cópia. |
| `realizado_mensal.sql` | Consulta usada pela carga | Fonte da verdade da regra. Ao mudar, atualize também o nó "ERP - realizado mensal". |

## Como a carga do realizado funciona

```mermaid
flowchart LR
    A[Todo dia 06:10] --> B[Marca a carga<br/>horário + ano inicial]
    B --> C[(Réplica do ERP<br/>Firebird)]
    C -->|soma por mês e conta| D[Lotes de 500]
    D -->|carga_realizado_lote| E[(Supabase<br/>planejamento)]
    E --> F[Fechamento]
    F -->|carga_realizado_fechar| E
```

1. Lê do ERP o realizado por **mês e conta**, de `anoInicio` (2024) até hoje.
2. Grava em `planejamento.realizado_mensal`, substituindo o valor do mês.
3. No fechamento, apaga do período o que não veio (lançamento excluído no ERP). Se algum lote deu erro, não apaga nada.
4. Cada carga fica registrada em `planejamento.carga`, inclusive contas do ERP que não existem no plano de contas.

Regras de cada conta em [docs/regras-dre.md](../../docs/regras-dre.md).
