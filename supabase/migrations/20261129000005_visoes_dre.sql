-- =============================================================================
-- Visões (views) prontas para as telas: DRE mensal por linha, com subtotais,
-- para o realizado e para cada cenário planejado.
-- security_invoker = true: a view respeita as regras de acesso de quem consulta.
-- =============================================================================

-- Detalhe por conta, realizado e planejado lado a lado no mesmo formato.
create view planejamento.dre_conta_mensal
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
join planejamento.conta c on c.id = p.conta_id;

comment on view planejamento.dre_conta_mensal is
  'Valores por conta e mês. fonte = realizado (cenario_id nulo) ou planejado (com cenario_id).';

-- DRE por linha. Linhas de valor = soma das contas. Subtotais = soma acumulada,
-- com sinal, de todas as linhas de valor anteriores (igual ao Power BI:
-- Receita líquida = Receitas - Deduções; Lucro bruto = Receita líquida - CMV ...).
create view planejamento.dre_mensal
with (security_invoker = true) as
with por_grupo as (
  select fonte, cenario_id, ano, mes, grupo_codigo, sum(valor) as valor
  from planejamento.dre_conta_mensal
  group by fonte, cenario_id, ano, mes, grupo_codigo
),
periodos as (
  select distinct fonte, cenario_id, ano, mes from por_grupo
),
grade as (
  select
    p.fonte, p.cenario_id, p.ano, p.mes,
    g.codigo, g.nome, g.ordem, g.tipo, g.sinal,
    coalesce(pg.valor, 0) as valor_linha
  from periodos p
  cross join planejamento.dre_grupo g
  left join por_grupo pg
    on pg.fonte = p.fonte
   and pg.cenario_id is not distinct from p.cenario_id
   and pg.ano = p.ano and pg.mes = p.mes
   and pg.grupo_codigo = g.codigo
  where g.tipo <> 'fora_dre'
)
select
  fonte,
  cenario_id,
  ano,
  mes,
  codigo as grupo_codigo,
  nome   as grupo_nome,
  ordem,
  tipo,
  case
    when tipo = 'subtotal' then
      sum(sinal * valor_linha) over (
        partition by fonte, cenario_id, ano, mes
        order by ordem
        rows between unbounded preceding and current row
      )
    else valor_linha
  end as valor
from grade;

comment on view planejamento.dre_mensal is
  'DRE mensal por linha (com subtotais calculados). Despesas aparecem positivas; o sinal está em dre_grupo.';
