-- =============================================================================
-- Carga do realizado vinda do ERP (n8n), etapa 3.
--
-- Como funciona uma carga:
--   1. O n8n marca o início com um horário único (p_carga).
--   2. Envia as linhas em lotes para carga_realizado_lote: cada linha é
--      {ano, mes, cdcta, valor}, já somada por mês e conta.
--   3. No fim chama carga_realizado_fechar com o total de linhas lidas.
--      Se tudo deu certo, apaga do período recarregado o que não veio nesta
--      carga (lançamento excluído no ERP). Se houve erro (p_total < 0), não
--      apaga nada: o banco fica com o que já tinha mais o que chegou.
--
-- Só a integração (service_role) executa estas funções.
-- Por enquanto todo o realizado vai para a empresa MEDICINAL (separação por
-- empresa pendente, ver docs/pendencias.md).
-- =============================================================================

create table planejamento.carga (
  id                    bigint generated always as identity primary key,
  carga_em              timestamptz not null unique,
  ano_inicio            smallint not null,
  linhas_lidas          integer,
  linhas_gravadas       integer not null default 0,
  linhas_apagadas       integer,
  contas_desconhecidas  text[] not null default '{}',
  situacao              text not null default 'em andamento'
                        check (situacao in ('em andamento', 'concluida', 'com erro')),
  terminada_em          timestamptz
);
comment on table planejamento.carga is 'Histórico das cargas do realizado feitas pelo n8n.';

alter table planejamento.carga enable row level security;
create policy leitura on planejamento.carga for select to authenticated using (planejamento.pode_ler());
grant select on planejamento.carga to authenticated;

-- Recebe um lote. Contas que não existem no plano de contas são ignoradas e
-- anotadas na carga, para o admin decidir se cadastra.
create function planejamento.carga_realizado_lote(p_carga timestamptz, p_ano_inicio smallint, p_linhas jsonb)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_empresa smallint;
  v_gravadas integer;
  v_desconhecidas text[];
begin
  select id into strict v_empresa from planejamento.empresa where sigla = 'MEDICINAL';

  insert into planejamento.carga (carga_em, ano_inicio)
  values (p_carga, p_ano_inicio)
  on conflict (carga_em) do nothing;

  with linhas as (
    select l.ano::smallint as ano, l.mes::smallint as mes, trim(l.cdcta) as cdcta, l.valor::numeric(16, 2) as valor
    from jsonb_to_recordset(p_linhas) as l(ano int, mes int, cdcta text, valor numeric)
    where l.ano >= p_ano_inicio
  ),
  gravadas as (
    insert into planejamento.realizado_mensal as r (conta_id, empresa_id, ano, mes, valor, carregado_em)
    select c.id, v_empresa, l.ano, l.mes, sum(l.valor), p_carga
    from linhas l
    join planejamento.conta c on c.codigo_erp = l.cdcta
    group by c.id, l.ano, l.mes
    on conflict (conta_id, empresa_id, ano, mes)
    do update set valor = excluded.valor, carregado_em = excluded.carregado_em
    returning 1
  )
  select (select count(*) from gravadas),
         (select coalesce(array_agg(distinct l.cdcta order by l.cdcta), '{}')
            from linhas l
           where not exists (select 1 from planejamento.conta c where c.codigo_erp = l.cdcta))
    into v_gravadas, v_desconhecidas;

  update planejamento.carga
     set linhas_gravadas = linhas_gravadas + v_gravadas,
         contas_desconhecidas = (select coalesce(array_agg(distinct x order by x), '{}')
                                   from unnest(contas_desconhecidas || v_desconhecidas) as x)
   where carga_em = p_carga;

  return jsonb_build_object('gravadas', v_gravadas, 'contas_desconhecidas', to_jsonb(v_desconhecidas));
end;
$$;

-- Fecha a carga. p_total = linhas lidas do ERP; negativo = houve erro.
create function planejamento.carga_realizado_fechar(p_carga timestamptz, p_total integer)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_carga planejamento.carga;
  v_apagadas integer := 0;
begin
  select * into v_carga from planejamento.carga where carga_em = p_carga;
  if not found then
    raise exception 'carga % não encontrada (nenhum lote chegou?)', p_carga;
  end if;

  if p_total >= 0 then
    delete from planejamento.realizado_mensal r
     using planejamento.empresa e
     where e.id = r.empresa_id and e.sigla = 'MEDICINAL'
       and r.ano >= v_carga.ano_inicio
       and r.carregado_em <> p_carga;
    get diagnostics v_apagadas = row_count;
  end if;

  update planejamento.carga
     set linhas_lidas = p_total,
         linhas_apagadas = case when p_total >= 0 then v_apagadas end,
         situacao = case when p_total >= 0 then 'concluida' else 'com erro' end,
         terminada_em = now()
   where carga_em = p_carga
  returning * into v_carga;

  return to_jsonb(v_carga);
end;
$$;

revoke all on function planejamento.carga_realizado_lote(timestamptz, smallint, jsonb) from public;
revoke all on function planejamento.carga_realizado_fechar(timestamptz, integer) from public;
grant execute on function planejamento.carga_realizado_lote(timestamptz, smallint, jsonb) to service_role;
grant execute on function planejamento.carga_realizado_fechar(timestamptz, integer) to service_role;
grant select, insert, update on planejamento.carga to service_role;
grant usage on sequence planejamento.carga_id_seq to service_role;
