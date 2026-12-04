# 0003 - Plano anual montado e editado no app

- **Situação:** aceita
- **Data:** 2026-12-04
- **Substitui:** [0002](0002-plano-importado-do-excel.md)

## Contexto

A 0002 previa montar o plano numa planilha Excel e importá-la. Em 04/12/2026 a equipe decidiu que a regra de cálculo do plano (o "motor") deve morar no código do app, e que o plano deve ser editado no próprio app. A planilha MEGGS, que o Ricardo usa hoje para configurar a DRE e as premissas, serve só como consulta.

## Decisão

- O app calcula o plano a partir das premissas (por exemplo, crescimento de uma receita ou percentual de uma despesa sobre a receita), usando o realizado dos anos anteriores como base.
- As premissas são editadas numa tela no estilo de planilha: anos anteriores, DRE planejada e, à direita, a coluna de premissa que explica cada variação.
- Cada conta tem um método de projeção (`conta.metodo_projecao`) e as premissas ficam na tabela `premissa`, já criadas no banco.
- Não haverá importador de Excel na versão 1.

## Alternativas consideradas

- **Manter a importação do Excel (0002).** É mais rápido de entregar, mas a regra fica espalhada em fórmulas de planilha, sem histórico nem testes.
- **Excel e app ao mesmo tempo.** Dois lugares para editar geram divergência. Descartado.

## Consequências

- A etapa 5 vira "Motor do plano": regras de projeção com testes automáticos, comparadas com os números da MEGGS.
- A etapa 7 passa a ser a tela de edição do plano, não a tela de importação.
- Mudanças de regra passam por PR e testes, e não por edição de fórmula.
