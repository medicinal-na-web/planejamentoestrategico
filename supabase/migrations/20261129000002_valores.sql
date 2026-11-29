-- =============================================================================
-- Valores: realizado (vindo do ERP), cenários de plano, planejado e premissas,
-- endividamento (digitado) e indicadores avulsos (saldo bancário, estoque).
-- Regra geral: valores de despesa são gravados POSITIVOS. Quem decide se soma ou
-- subtrai no resultado é o sinal da linha da DRE (dre_grupo.sinal).
-- =============================================================================

-- Realizado mensal por conta. Preenchido pelo n8n (etapa 3).
create table planejamento.realizado_mensal (
  conta_id      integer  not null references planejamento.conta (id),
  empresa_id    smallint not null references planejamento.empresa (id),
  ano           smallint not null check (ano between 2015 and 2100),
  mes           smallint not null check (mes between 1 and 12),
  valor         numeric(16, 2) not null,
  carregado_em  timestamptz not null default now(),
  primary key (conta_id, empresa_id, ano, mes)
);
comment on table planejamento.realizado_mensal is 'Realizado por conta, empresa e mês. Escrito só pela integração (n8n).';
create index realizado_mensal_periodo_idx on planejamento.realizado_mensal (ano, mes);

-- Um cenário é uma versão do plano de um ano (ex.: "Plano 2027 oficial").
create table planejamento.cenario (
  id           integer generated always as identity primary key,
  ano          smallint not null check (ano between 2015 and 2100),
  nome         text not null,
  descricao    text,
  oficial      boolean not null default false,
  arquivo_origem text,                       -- nome do Excel importado
  criado_por   uuid,                         -- auth.users.id
  criado_em    timestamptz not null default now(),
  unique (ano, nome)
);
comment on table planejamento.cenario is 'Versões do plano anual. Só um cenário oficial por ano.';
create unique index cenario_um_oficial_por_ano on planejamento.cenario (ano) where oficial;

create table planejamento.planejado_mensal (
  cenario_id  integer  not null references planejamento.cenario (id) on delete cascade,
  conta_id    integer  not null references planejamento.conta (id),
  mes         smallint not null check (mes between 1 and 12),
  valor       numeric(16, 2) not null,
  primary key (cenario_id, conta_id, mes)
);
comment on table planejamento.planejado_mensal is 'Valor planejado por conta e mês dentro de um cenário (importado do Excel).';

-- Premissas do plano: crescimento, inflação, % de CMV, ticket médio etc.
-- mes nulo = premissa anual.
create table planejamento.premissa (
  id          integer generated always as identity primary key,
  cenario_id  integer not null references planejamento.cenario (id) on delete cascade,
  chave       text not null check (chave ~ '^[a-z0-9_]+$'),
  descricao   text not null,
  mes         smallint check (mes between 1 and 12),
  valor       numeric(16, 6) not null,
  unidade     text not null check (unidade in ('percentual', 'reais', 'quantidade', 'indice')),
  unique nulls not distinct (cenario_id, chave, mes)
);
comment on table planejamento.premissa is 'Premissas de um cenário. Percentuais gravados como fração (0,27 = 27%).';

-- Endividamento: digitado no app (hoje é uma tabela manual no Power BI).
create type planejamento.tipo_divida as enum ('materia_prima', 'embalagens', 'emprestimos');

create table planejamento.endividamento (
  data_referencia  date not null,
  tipo             planejamento.tipo_divida not null,
  valor            numeric(16, 2) not null check (valor >= 0),
  observacao       text,
  atualizado_por   uuid,
  atualizado_em    timestamptz not null default now(),
  primary key (data_referencia, tipo)
);
comment on table planejamento.endividamento is 'Saldo de dívidas por data e tipo, digitado manualmente.';

-- Indicadores mensais que não são contas da DRE (saldo bancário, estoque...).
create table planejamento.indicador_mensal (
  indicador     text not null check (indicador ~ '^[a-z0-9_]+$'),
  ano           smallint not null check (ano between 2015 and 2100),
  mes           smallint not null check (mes between 1 and 12),
  valor         numeric(16, 2) not null,
  origem        text not null,
  carregado_em  timestamptz not null default now(),
  primary key (indicador, ano, mes)
);
comment on table planejamento.indicador_mensal is 'Indicadores mensais fora da DRE: saldo_bancario, estoque etc.';
