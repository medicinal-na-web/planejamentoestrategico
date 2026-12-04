-- =============================================================================
-- Contas que têm valor no ERP mas não entram na DRE (igual ao Power BI).
--
-- Conferência de 04/12/2026 com o Power BI:
--   * Linha a) Receitas = só fórmulas, varejo, receitas diversas e Gaia
--     (medida FaturamentoCaixaTotal). As contas antigas de recebimento
--     (cartão, convênios, depósitos...), marcadas como inativas, não entram.
--   * Linha d) CMV = custo das mercadorias vendidas + fretes (medida
--     TotalizadorCMV+Frete). As compras de embalagens (10248) não entram:
--     o custo da embalagem já está no custo de cada fórmula vendida.
-- O valor continua gravado em realizado_mensal; só não soma na DRE.
-- =============================================================================

alter table planejamento.conta
  add column entra_na_dre boolean not null default true;

comment on column planejamento.conta.entra_na_dre is
  'false = o valor é guardado, mas não soma na DRE (ex.: contas inativas, compras de embalagens).';

update planejamento.conta
   set entra_na_dre = false
 where not ativa
    or codigo_erp = '10248';

create or replace view planejamento.dre_conta_mensal
with (security_invoker = true) as
select
  'realizado'::text  as fonte,
  null::integer      as cenario_id,
  r.ano,
  r.mes,
  c.grupo_codigo,
  c.categoria_id,
  c.id               as conta_id,
  sum(r.valor)       as valor
from planejamento.realizado_mensal r
join planejamento.conta c on c.id = r.conta_id
where c.entra_na_dre
group by r.ano, r.mes, c.grupo_codigo, c.categoria_id, c.id
union all
select
  'planejado',
  p.cenario_id,
  ce.ano,
  p.mes,
  c.grupo_codigo,
  c.categoria_id,
  c.id,
  p.valor
from planejamento.planejado_mensal p
join planejamento.cenario ce on ce.id = p.cenario_id
join planejamento.conta c on c.id = p.conta_id
where c.entra_na_dre;
