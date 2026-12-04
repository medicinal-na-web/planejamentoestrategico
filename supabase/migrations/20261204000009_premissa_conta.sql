-- =============================================================================
-- Premissa por conta (etapa 5, motor do plano).
--
-- Substitui a tabela "ParametrosVisao0" do Power BI. Dentro de um cenário, a
-- regra automática de uma conta pode ser trocada por:
--   * valor_anual        : valor do ano, dividido igualmente nos 12 meses
--                          (ex.: aluguel do novo imóvel, R$ 384.000);
--   * percentual_receita : fração da receita do mês (0,095 = 9,5%);
--   * itens              : a conta é a soma de itens com valor mês a mês
--                          (ex.: cada software, que pode acabar em março).
-- A justificativa aparece na coluna "Premissa" da tela do plano.
-- =============================================================================

create table planejamento.premissa_conta (
  cenario_id     integer not null references planejamento.cenario (id) on delete cascade,
  conta_id       integer not null references planejamento.conta (id),
  tipo           text    not null check (tipo in ('valor_anual', 'percentual_receita', 'itens')),
  valor          numeric(16, 6),
  justificativa  text,
  atualizado_por uuid default auth.uid(),
  atualizado_em  timestamptz not null default now(),
  primary key (cenario_id, conta_id),
  check ((tipo = 'itens') = (valor is null)),
  check (tipo <> 'percentual_receita' or valor between 0 and 1)
);
comment on table planejamento.premissa_conta is
  'Premissa própria de uma conta num cenário; substitui a regra automática do motor.';

-- Itens de uma conta detalhada: um valor para cada mês (jan..dez).
create table planejamento.premissa_conta_item (
  id             integer generated always as identity primary key,
  cenario_id     integer not null,
  conta_id       integer not null,
  descricao      text    not null check (length(trim(descricao)) > 0),
  valores        numeric(16, 2)[] not null check (array_length(valores, 1) = 12 and array_position(valores, null) is null),
  ordem          smallint not null default 0,
  atualizado_por uuid default auth.uid(),
  atualizado_em  timestamptz not null default now(),
  foreign key (cenario_id, conta_id) references planejamento.premissa_conta (cenario_id, conta_id) on delete cascade
);
comment on table planejamento.premissa_conta_item is
  'Itens de uma conta detalhada (ex.: cada software), com o valor de cada mês.';
create index premissa_conta_item_conta_idx on planejamento.premissa_conta_item (cenario_id, conta_id);

grant select, insert, update, delete on planejamento.premissa_conta, planejamento.premissa_conta_item to authenticated;
grant all on planejamento.premissa_conta, planejamento.premissa_conta_item to service_role;
alter table planejamento.premissa_conta      enable row level security;
alter table planejamento.premissa_conta_item enable row level security;
create policy leitura on planejamento.premissa_conta      for select to authenticated using (planejamento.pode_ler());
create policy leitura on planejamento.premissa_conta_item for select to authenticated using (planejamento.pode_ler());
create policy edicao  on planejamento.premissa_conta      for all to authenticated
  using (planejamento.pode_editar()) with check (planejamento.pode_editar());
create policy edicao  on planejamento.premissa_conta_item for all to authenticated
  using (planejamento.pode_editar()) with check (planejamento.pode_editar());
