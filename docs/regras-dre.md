# Regras da DRE

Como a DRE é montada, copiado do Power BI "Mapa dos Indicadores" (leitura de 29/11/2026). É a referência para a integração (etapa 3) e para a conferência (etapa 4).

## Linhas

| Código | Linha | Tipo | Entra no resultado |
|---|---|---|---|
| a | Receitas | valor | + |
| b | Deduções das vendas | valor | − |
| c | **Receita líquida** | subtotal | a − b |
| d | CMV | valor | − |
| e | **Lucro bruto** | subtotal | c − d |
| f | Despesas variáveis | valor | − |
| g | **Margem de contribuição** | subtotal | e − f |
| h | Despesas fixas | valor | − |
| i | **Lucro operacional (EBIT)** | subtotal | g − h |
| j | Despesas financeiras | valor | − |
| k | **Lucro antes do IR e CS** | subtotal | i − j |
| l | Impostos (IR e CS) | valor | − |
| m | **Lucro líquido** | subtotal | k − l |
| n | Dividendos | valor | − |
| o | Receita não operacional | valor | + |
| p | Despesas não operacionais | valor | − |
| q | **Lucro retido** | subtotal | m − n + o − p |

As linhas a1 (reconhecimento fiscal), a2 (movimentação bancária) e x (investimentos, inativa) existem no plano de contas mas **não entram** na DRE.

No banco, despesas são gravadas positivas e cada linha tem um sinal (+1/−1). Todo subtotal é a soma, com sinal, das linhas de valor acima dele.

## De onde vem o realizado de cada conta (no Power BI)

A maioria das contas vem dos lançamentos financeiros do ERP (tabela `FC41000`, campo `VRLAN`, ligada à conta por `CDCTA`). Exceções, que a integração precisa calcular:

| Conta | Regra no Power BI |
|---|---|
| 20101 FORMULAS** | Vendas de fórmulas: `FC31110` com `TPITM = "R"` e `TPPAG` 1 a 4: `VRLIQ + VRTXAG − VRDSCG − VRTXA` |
| 20102 VAREJO** | Vendas de varejo: `FC31110` com `TPITM = "V"` e `TPPAG` 1 ou 2: `VRLIQ − VRDSCG + VRTXAG` |
| 10245 MATÉRIA-PRIMA (CMV) | Custo das fórmulas (`FC12100.PRCUSTO`) + custo do varejo (`FC31110.PRCUSTO × QUANT`, `TPITM = "V"`) |
| Linha d (CMV) | CMV acima + fretes 10226, 10228 e 10247 |
| Linha a (Receitas) | Medida `FaturamentoCaixaTotal` (a confirmar na etapa 4) |

## Origem dos dados no Power BI

- Tabelas do ERP (`FC41000`, `FC31110`, `FC12100`...) vêm do **dataflow `d4798ed0…`** no workspace `415849bf…`.
- O plano de contas (`MEGGS`) e o `FLUXOCAIXA` vêm de **outro dataflow, `122d06cd…`**, no mesmo workspace. É provável que seja uma planilha: é este que precisa ser aberto no Power BI Service.
- O endividamento é uma tabela digitada dentro do próprio Power BI (Data, Matéria Prima, Embalagens, Empréstimos).

## Inconsistências encontradas no Power BI (para a etapa 4)

1. A medida `DREPrevisto_V1` procura a linha `"o) RECEITAS NÃO OPERACIONAIS"`, mas o nome real é `"o).....Receita Não Operacional"`. Resultado: a receita não operacional **planejada sempre aparece vazia**.
2. Na `DRERealizado`, a condição de `"i) LUCRO OPERACIONAL (EBIT)"` aparece duas vezes; a segunda (que parece ser para dividendos) nunca é usada.
3. Medidas antigas (`TotalizadorDeduçõesVendas`, `Resultado Liquido` etc.) usam nomes de linha que não existem mais (`"b) DEDUÇÕES DAS VENDAS"`, `"d) DESPESAS OPERACIONAIS"`). Se ainda aparecem em alguma tela, mostram zero.
4. O nome da categoria "Despesas Finaceiras" foi corrigido para "Despesas Financeiras" no banco.
