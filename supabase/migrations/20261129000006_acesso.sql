-- =============================================================================
-- Perfis de acesso e regras por linha (RLS).
--   admin  : tudo, inclusive plano de contas e perfis
--   editor : cria cenários, importa plano, edita premissas e endividamento
--   leitor : só consulta
-- Quem não tem perfil não vê nada, mesmo logado.
-- A integração (n8n) usa a chave de serviço (service_role), que ignora o RLS.
-- =============================================================================

create table planejamento.perfil (
  usuario_id  uuid primary key references auth.users (id) on delete cascade,
  nome        text not null,
  papel       text not null check (papel in ('admin', 'editor', 'leitor')),
  criado_em   timestamptz not null default now()
);
comment on table planejamento.perfil is 'Quem pode usar o app e com qual papel.';

-- security definer: lê o perfil sem esbarrar no próprio RLS da tabela perfil.
create function planejamento.papel_atual() returns text
language sql stable security definer
set search_path = ''
as $$
  select papel from planejamento.perfil where usuario_id = auth.uid()
$$;

create function planejamento.pode_ler() returns boolean
language sql stable as $$ select planejamento.papel_atual() is not null $$;

create function planejamento.pode_editar() returns boolean
language sql stable as $$ select coalesce(planejamento.papel_atual() in ('admin', 'editor'), false) $$;

create function planejamento.eh_admin() returns boolean
language sql stable as $$ select coalesce(planejamento.papel_atual() = 'admin', false) $$;

-- Permissões básicas de schema. O RLS abaixo decide linha a linha.
revoke all on schema planejamento from public;
grant usage on schema planejamento to authenticated, service_role;
grant select on all tables in schema planejamento to authenticated;
grant insert, update, delete on
  planejamento.cenario, planejamento.planejado_mensal, planejamento.premissa,
  planejamento.endividamento, planejamento.conta, planejamento.dre_categoria,
  planejamento.perfil
  to authenticated;
grant all on all tables in schema planejamento to service_role;
grant execute on all functions in schema planejamento to authenticated, service_role;

alter table planejamento.dre_grupo        enable row level security;
alter table planejamento.dre_categoria    enable row level security;
alter table planejamento.conta            enable row level security;
alter table planejamento.empresa          enable row level security;
alter table planejamento.realizado_mensal enable row level security;
alter table planejamento.cenario          enable row level security;
alter table planejamento.planejado_mensal enable row level security;
alter table planejamento.premissa         enable row level security;
alter table planejamento.endividamento    enable row level security;
alter table planejamento.indicador_mensal enable row level security;
alter table planejamento.perfil           enable row level security;

-- Leitura: qualquer pessoa com perfil.
create policy leitura on planejamento.dre_grupo        for select to authenticated using (planejamento.pode_ler());
create policy leitura on planejamento.dre_categoria    for select to authenticated using (planejamento.pode_ler());
create policy leitura on planejamento.conta            for select to authenticated using (planejamento.pode_ler());
create policy leitura on planejamento.empresa          for select to authenticated using (planejamento.pode_ler());
create policy leitura on planejamento.realizado_mensal for select to authenticated using (planejamento.pode_ler());
create policy leitura on planejamento.cenario          for select to authenticated using (planejamento.pode_ler());
create policy leitura on planejamento.planejado_mensal for select to authenticated using (planejamento.pode_ler());
create policy leitura on planejamento.premissa         for select to authenticated using (planejamento.pode_ler());
create policy leitura on planejamento.endividamento    for select to authenticated using (planejamento.pode_ler());
create policy leitura on planejamento.indicador_mensal for select to authenticated using (planejamento.pode_ler());

-- Escrita do plano: admin e editor.
create policy edicao on planejamento.cenario          for all to authenticated using (planejamento.pode_editar()) with check (planejamento.pode_editar());
create policy edicao on planejamento.planejado_mensal for all to authenticated using (planejamento.pode_editar()) with check (planejamento.pode_editar());
create policy edicao on planejamento.premissa         for all to authenticated using (planejamento.pode_editar()) with check (planejamento.pode_editar());
create policy edicao on planejamento.endividamento    for all to authenticated using (planejamento.pode_editar()) with check (planejamento.pode_editar());

-- Estrutura da DRE: só admin.
create policy edicao on planejamento.conta         for all to authenticated using (planejamento.eh_admin()) with check (planejamento.eh_admin());
create policy edicao on planejamento.dre_categoria for all to authenticated using (planejamento.eh_admin()) with check (planejamento.eh_admin());

-- Perfis: cada um vê o seu; admin vê e altera todos.
create policy proprio on planejamento.perfil for select to authenticated using (usuario_id = auth.uid());
create policy admin   on planejamento.perfil for all    to authenticated using (planejamento.eh_admin()) with check (planejamento.eh_admin());

-- realizado_mensal e indicador_mensal não têm política de escrita: só a
-- integração (service_role) grava neles.
