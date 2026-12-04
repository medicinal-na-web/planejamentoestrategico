# 0002 - Plano anual montado no Excel e importado

- **Situação:** substituída pela [0003](0003-plano-montado-no-app.md) em 2026-12-04
- **Data:** 2026-11-27

## Contexto

O plano de 2027 precisa ficar pronto antes de o app ter telas de edição completas, e a equipe já domina o Excel.

## Decisão

Na versão 1, o plano oficial do ano é montado numa planilha Excel com formato fixo e importado no app. O app guarda cada importação como um cenário, sem apagar os anteriores.

## Consequências

- O formato da planilha vira um "contrato": mudanças nele exigem ajuste no importador.
- O importador valida a planilha (contas conhecidas, 12 meses, números) e mostra os erros antes de gravar.
- Edição direto no app pode vir numa versão futura.
