-- =============================================================================
-- Estrutura da DRE: linhas (grupos), categorias, contas e empresas.
-- Espelha a tabela MEGGS do Power BI "Mapa dos Indicadores":
--   VISAO2 -> dre_grupo   (linhas da DRE: Receitas, Deduções, CMV...)
--   VISAO1 -> dre_categoria (agrupamento intermediário: Comissões, Fretes...)
--   VISAO0 -> conta.nome_exibicao (nível da conta)
--   CDCTA/DESCRCTA -> conta.codigo_erp / conta.descricao
-- =============================================================================

create schema if not exists planejamento;
comment on schema planejamento is 'Planejamento anual e acompanhamento planejado x realizado da Medicinal.';

-- Linhas da DRE. As linhas "subtotal" não recebem lançamentos: o valor delas é
-- a soma acumulada (com sinal) de todas as linhas de valor anteriores.
create table planejamento.dre_grupo (
  codigo        text primary key,              -- 'a', 'b', ..., 'q'
  nome          text not null unique,
  ordem         smallint not null unique,
  tipo          text not null check (tipo in ('valor', 'subtotal', 'fora_dre')),
  sinal         smallint not null default 0 check (sinal in (-1, 0, 1)),
  constraint dre_grupo_sinal_coerente check (
    (tipo = 'valor' and sinal <> 0) or (tipo <> 'valor' and sinal = 0)
  )
);
comment on table planejamento.dre_grupo is 'Linhas da DRE (VISAO2 do Power BI). sinal: +1 soma no resultado, -1 subtrai.';
comment on column planejamento.dre_grupo.tipo is 'valor = recebe contas; subtotal = calculado; fora_dre = códigos auxiliares que não entram no resultado.';

create table planejamento.dre_categoria (
  id    smallint generated always as identity primary key,
  nome  text not null unique
);
comment on table planejamento.dre_categoria is 'Agrupamento intermediário das contas (VISAO1 do Power BI).';

-- Como cada conta é projetada para o ano seguinte (coluna "TIPO DESPESA (ANO PROJEÇÃO)").
create type planejamento.metodo_projecao as enum (
  'receitas',               -- linha de faturamento
  'media_2_anos',           -- % médio da receita nos 2 anos anteriores
  'ano_anterior_inflacao',  -- valor do ano anterior corrigido pela inflação
  'folha',                  -- % da receita ligado à folha
  'plano_fixo',             -- valor fixo planejado (aluguel, impostos...)
  'divisao_lucros',         -- valor fixo de divisão de lucros
  'programa_investimento',  -- programa de investimentos
  'zerar'                   -- não projetar
);

create table planejamento.conta (
  id               integer generated always as identity primary key,
  codigo_erp       text not null unique,     -- CDCTA no Fórmula Certa
  descricao        text not null,            -- DESCRCTA
  nome_exibicao    text not null,            -- VISAO0
  grupo_codigo     text not null references planejamento.dre_grupo (codigo),
  categoria_id     smallint references planejamento.dre_categoria (id),
  metodo_projecao  planejamento.metodo_projecao,
  fiscal_contabil  boolean,                  -- coluna "FISCAL CONTABIL"
  ativa            boolean not null default true,
  criado_em        timestamptz not null default now(),
  atualizado_em    timestamptz not null default now()
);
comment on table planejamento.conta is 'Plano de contas da DRE, com a classificação usada no Power BI.';
create index conta_grupo_idx on planejamento.conta (grupo_codigo);

-- Contas só podem ficar em linhas de valor ou auxiliares, nunca em subtotais.
create function planejamento.conta_valida_grupo() returns trigger
language plpgsql as $$
begin
  if (select tipo from planejamento.dre_grupo where codigo = new.grupo_codigo) = 'subtotal' then
    raise exception 'A conta % não pode ficar na linha de subtotal %', new.codigo_erp, new.grupo_codigo;
  end if;
  new.atualizado_em := now();
  return new;
end $$;

create trigger conta_valida_grupo
  before insert or update on planejamento.conta
  for each row execute function planejamento.conta_valida_grupo();

-- Empresas (CNPJs) do grupo, para separar o realizado quando necessário.
create table planejamento.empresa (
  id     smallint generated always as identity primary key,
  sigla  text not null unique,   -- MEDICINAL, ECOM, WEBCOM, MKTCOM
  nome   text
);
