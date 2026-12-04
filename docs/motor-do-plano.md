# Motor do plano

O motor calcula a DRE planejada de um ano, conta a conta e mês a mês. Ele usa o realizado dos anos anteriores e as premissas do cenário. O código está em `app/src/lib/motor/`, com testes ao lado.

As regras foram tiradas do Power BI "Mapa dos Indicadores" (medida `DREPrevisto_V1` e tabelas `*Consolidado_*`) e conferidas com os números dele para 2026 no cenário bom. A planilha MEGGS diz qual regra cada conta usa (coluna "TIPO DESPESA (ANO PROJEÇÃO)", que no banco é `conta.metodo_projecao`).

## Base histórica

A base são os **12 meses fechados mais recentes** (P1) e os **12 meses anteriores a eles** (P2), arrumados por mês do calendário. Para planejar 2027 em dezembro de 2026, P1 vai de dez/2025 a nov/2026, e P2 de dez/2024 a nov/2025. Quando o ano anterior já fechou, P1 é ele inteiro. É o mesmo critério do Power BI.

## Premissas do cenário

| Premissa | Exemplo (2026, cenário bom) | Para que serve |
|---|---|---|
| Crescimento da receita | 1,30 | Receita = base × crescimento × fator do cenário |
| Fator do cenário | 0,870 | Crise 0,769 · Pessimista 0,805 · Bom 0,870 · Otimista 0,935 · Visionário 1 |
| Inflação | 3,6% | Contas "ano anterior × inflação" |
| Dissídio e mês de início | 6% a partir de maio | Contas de folha |
| CMV sobre a receita | 27% | Crise 26% · Pessimista 26,5% · Bom 27% · Otimista 27,5% · Visionário 28% |
| Divisão de lucros por sócio | R$ 20.000 por mês | Contas de divisão de lucros |
| Reconhecimento fiscal | 80% | Base dos impostos |
| Impostos | Simples 9% sobre 3 empresas de 10,8%; PIS 0,057%, COFINS 0,263% e ISSQN 3% sobre a parte da Medicinal | Contas de impostos |

## Regras

1. **Receita (linha a).** Receita do ano = receita de P1 × crescimento × fator do cenário. Ela é distribuída nos meses por dois índices:
   - *sazonalidade do faturamento*: quanto cada mês faturou em P1 e P2, comparado com a média mensal;
   - *dias úteis*: dias de segunda a sexta do mês, menos feriados, comparados com a média do ano.

   Cada conta de receita fica com a sua participação histórica (P1 + P2).
2. **CMV (linha d).** Total = receita do mês × % de CMV do cenário, dividido entre as contas de CMV pela participação histórica.
3. **Média de 2 anos.** A conta é o mesmo percentual da receita que foi em P1 + P2. Exemplo: comissões.
4. **Ano anterior × inflação.** O mesmo mês de P1, corrigido pela inflação. Exemplo: plano de saúde.
5. **Folha.** O percentual da receita do mesmo mês em P1 + P2. De maio em diante, os meses recebem o dissídio: × (1 + dissídio). É assim que o reajuste acontece na folha real (decisão de 04/12/2026, abaixo).
6. **Plano fixo.** Os impostos usam as fórmulas da tabela de premissas. CSLL e IRPJ ficam em zero, como no Power BI. As demais contas (aluguel, IPTU, licenças, telefone...) precisam de um valor digitado e aparecem como **pendentes** até isso acontecer.
7. **Divisão de lucros.** O valor por sócio, todos os meses.
8. **Programa de investimentos.** Precisa de valor digitado (pendente).
9. **Zerar.** Não é projetada.

### Premissa por conta

Para qualquer conta, o cenário pode trocar a regra automática por um **valor anual**, dividido igualmente nos 12 meses, ou por um **percentual da receita**, ou ser detalhada em itens (abaixo). Isso substitui a tabela `ParametrosVisao0` do Power BI e fica na tabela `premissa_conta` (migration 000009), com uma justificativa opcional.

### Conta detalhada em itens

Qualquer conta também pode ser **detalhada em itens**, cada um com o seu valor mês a mês. Exemplo: em "Software", cada sistema contratado vira um item. Um sistema que funciona até março e é desligado em abril tem valor de janeiro a março e zero de abril em diante. O valor da conta é a soma dos itens, mês a mês. Os itens ficam na tabela `premissa_conta_item` (também na migration 000009), ligados à premissa da conta.

A folha detalhada por pessoa ou cargo virá depois, quando chegar o detalhamento da folha de janeiro a outubro pedido à Michele. Até lá, a folha segue a regra 5.

Na tela do plano, cada conta mostra na coluna "Premissa" a regra que gerou o número. Exemplos: "3,52% da receita (média dos últimos 2 anos)" ou "Valor fixo de R$ 384.000 no ano. Novo imóvel".

## Conferência com o Power BI (2026, cenário bom, base 2025 e 2024)

| Conta | App | Power BI | Diferença | Motivo |
|---|---:|---:|---:|---|
| Receita anual | 27.102.869 | 27.102.869 | 0% | |
| Receita de cada mês | | | −0,13% | O Power BI não ajusta os meses, e a soma deles passa 0,13% da receita anual. O app ajusta para fechar no total. |
| Simples, PIS, COFINS, ISSQN | | | 0% | |
| Plano de saúde, honorários contábeis, bolsas de estágio | | | 0% | |
| Aluguel (valor fixo) | 384.000 | 384.000 | 0% | |
| Comissões, correios, taxas de cartão (média de 2 anos) | | | −0,76% | A tabela do Power BI usa uma receita da base 0,76% menor que a da DRE. O app usa a mesma receita da DRE. |
| Salários, FGTS, INSS (folha) | 4.780.525 | 4.503.241 | +6,2% de propósito | Ver a decisão sobre o dissídio, abaixo |

O teste foi feito com um recorte das contas, fora do repositório, porque usa números reais da empresa.

## Diferenças de propósito em relação ao Power BI

- **CMV.** No Power BI, o total da linha d é 27% da receita, mas cada conta de CMV é calculada pela média de 2 anos, e a soma das contas não bate com o total. No app, as contas dividem o total. Assim, a linha e a soma das contas sempre são iguais.
- **Divisão de lucros.** No Power BI, a linha soma R$ 80.000 por mês, mas a conta de cada sócio mostra R$ 20.000 no ano. No app, cada sócio recebe R$ 20.000 por mês, e a conta e a linha batem.
- **Meses da receita** ajustados para somar a receita anual (acima).

## Decisão de 04/12/2026: dissídio na folha

No Power BI, o dissídio está aplicado sobre a receita de dois anos atrás, no denominador da conta. Com isso, ele **reduz** a folha projetada: em 2026, os três maiores itens ficam em R$ 4,50 milhões no Power BI, contra R$ 4,59 milhões sem dissídio nenhum. A Medicinal decidiu que o dissídio **aumenta** a folha de maio em diante, como acontece de fato. Por isso, a conferência da folha com o Power BI fica de propósito diferente.
