-- =============================================================================
-- Premissa por conta (etapa 5, motor do plano).
--
-- Substitui a tabela "ParametrosVisao0" do Power BI: para uma conta, dentro de
-- um cenário, o usuário pode trocar a regra automática por
--   * valor_anual        : valor do ano, dividido igualmente nos 12 meses
--                          (ex.: aluguel do novo imóvel, R$ 384.000);
--   * percentual_receita : fração da receita do mês (0,095 = 9,5%).
-- A justificativa aparece na coluna "Premissa" da tela do plano.
-- =============================================================================

create table planejamento.premissa_conta (
  cenario_id     integer not null references planejamento.cenario (id) on delete cascade,
  conta_id       integer not null references planejamento.conta (id),
  tipo           text    not null check (tipo in ('valor_anual', 'percentual_receita')),
  valor          numeric(16, 6) not null,
  justificativa  text,
  atualizado_por uuid default auth.uid(),
  atualizado_em  timestamptz not null default now(),
  primary key (cenario_id, conta_id),
  check (tipo <> 'percentual_receita' or valor between 0 and 1)
);
comment on table planejamento.premissa_conta is
  'Premissa própria de uma conta num cenário; substitui a regra automática do motor.';

grant select, insert, update, delete on planejamento.premissa_conta to authenticated;
grant all on planejamento.premissa_conta to service_role;
alter table planejamento.premissa_conta enable row level security;
create policy leitura on planejamento.premissa_conta for select to authenticated using (planejamento.pode_ler());
create policy edicao  on planejamento.premissa_conta for all    to authenticated
  using (planejamento.pode_editar()) with check (planejamento.pode_editar());
