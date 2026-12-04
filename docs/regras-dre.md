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

A maioria das contas vem dos lançamentos financeiros do ERP (tabela `FC41000`, campo `VRLAN`, ligada à conta por `CDCTA`). **A data usada é `DTOPE`** (data da operação), tanto em `FC41000` quanto em `FC31110`. Entram lançamentos baixados e em aberto (o Power BI não filtra `FLAGBXA`). A carga ignora lançamentos com data futura. Exceções, que a integração precisa calcular:

| Conta | Regra no Power BI |
|---|---|
| 20101 FORMULAS** | Vendas de fórmulas: `FC31110` com `TPITM = "R"` e `TPPAG` 1 a 4: `VRLIQ + VRTXAG − VRDSCG − VRTXA` |
| 20102 VAREJO** | Vendas de varejo: `FC31110` com `TPITM = "V"` e `TPPAG` 1 ou 2: `VRLIQ − VRDSCG + VRTXAG` |
| 10245 MATÉRIA-PRIMA (CMV) | Custo das fórmulas (`FC12100.PRCUSTO` das requisições vendidas no mês: `NRRQU` = `FC31110.CDPRO`) + custo do varejo (`FC31110.PRCUSTO × QUANT`, `TPITM = "V"`) |
| Linha d (CMV) | CMV acima + fretes 10226, 10228 e 10247 |
| Linha a (Receitas) | Medida `FaturamentoCaixaTotal` = fórmulas + varejo + receitas diversas (20199) + Gaia (20126 e 20127) |

## Conferência ERP x Power BI (02/12/2026)

Comparado mês a mês, jan/2024 a nov/2026, entre a réplica do ERP (consulta em `n8n/workflows/realizado_mensal.sql`) e o Power BI:

| Item | Resultado |
|---|---|
| Lançamentos `FC41000` por ano, tipo e baixa | Bate (2024 idêntico; 2023, 2025 e 2026 com diferenças mínimas de lançamentos alterados depois da última atualização do Power BI) |
| Fórmulas (20101), varejo (20102), diversos (20199), Gaia, fretes, CMV do varejo | Batem ao centavo em todos os meses |
| CMV das fórmulas | **Power BI cerca de 5% menor** (R$ 259 mil em 2024, R$ 302 mil em 2025, R$ 256 mil em 2026 até nov) |

### Diferença no CMV das fórmulas

No modelo do Power BI, `FC12100` (requisições) é filtrada por dois caminhos ao mesmo tempo: pelas vendas do mês (`FC31110`, como esperado) e, sem intenção aparente, pela tabela `FC17000` (relação bidirecional, data `DTEFE`). Resultado: só entra o custo das fórmulas cuja efetivação caiu no mesmo mês da venda. Testado no próprio Power BI: desligando essa relação (`CROSSFILTER ... None`), o valor fica igual ao do ERP.

A carga usa a regra sem esse efeito colateral (custo de todas as fórmulas vendidas no mês). Decisão final com a Medicinal (ver pendências).

## Contas que ficam fora da DRE (04/12/2026)

Na primeira carga do realizado, a DRE do banco ficou maior que a do Power BI em
duas linhas. O motivo: o Power BI soma só algumas contas nessas linhas.

- **a) Receitas**: entram só fórmulas, varejo, receitas diversas e Gaia
  (medida `FaturamentoCaixaTotal`). As contas antigas de recebimento (cartão,
  convênios, depósitos), que já estão marcadas como inativas, não entram.
- **d) CMV**: entram o custo das mercadorias vendidas e os fretes (medida
  `TotalizadorCMV+Frete`). A compra de embalagens (10248) não entra, porque o
  custo da embalagem já está dentro do custo de cada fórmula vendida.

No banco isso virou a coluna `conta.entra_na_dre` (migration 000008). O valor
dessas contas continua gravado; só não soma na DRE. A conferência mês a mês
fica em `/mnt/project-files/banco/5-conferencia-dre.sql` (somente leitura).

## Origem dos dados no Power BI

- Tabelas do ERP (`FC41000`, `FC31110`, `FC12100`...) vêm do **dataflow `d4798ed0…`** no workspace `415849bf…`.
- O plano de contas (`MEGGS`) e o `FLUXOCAIXA` vêm de **outro dataflow, `122d06cd…`**, no mesmo workspace. É provável que seja uma planilha: é este que precisa ser aberto no Power BI Service.
- O endividamento é uma tabela digitada dentro do próprio Power BI (Data, Matéria Prima, Embalagens, Empréstimos).

## Inconsistências encontradas no Power BI (para a etapa 4)

1. A medida `DREPrevisto_V1` procura a linha `"o) RECEITAS NÃO OPERACIONAIS"`, mas o nome real é `"o).....Receita Não Operacional"`. Resultado: a receita não operacional **planejada sempre aparece vazia**.
2. Na `DRERealizado`, a condição de `"i) LUCRO OPERACIONAL (EBIT)"` aparece duas vezes; a segunda (que parece ser para dividendos) nunca é usada.
3. Medidas antigas (`TotalizadorDeduçõesVendas`, `Resultado Liquido` etc.) usam nomes de linha que não existem mais (`"b) DEDUÇÕES DAS VENDAS"`, `"d) DESPESAS OPERACIONAIS"`). Se ainda aparecem em alguma tela, mostram zero.
4. O nome da categoria "Despesas Finaceiras" foi corrigido para "Despesas Financeiras" no banco.
5. Na matriz por conta, "Faturamento Gaia Dinheiro" e "Faturamento Gaia Cartão" mostram cada uma o **total das duas** (medida `TotalizadorFaturamentoGaia`). No app cada conta mostra só o seu valor.
6. O CMV das fórmulas sai cerca de 5% menor por causa da relação com `FC17000` (ver "Conferência").
