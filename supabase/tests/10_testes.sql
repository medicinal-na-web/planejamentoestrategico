-- Testes do banco. Cada bloco falha com uma mensagem clara se algo estiver errado.
\set ON_ERROR_STOP on
set client_min_messages = warning;

-- 1. Plano de contas carregado como no Power BI (136 linhas - 7 subtotais).
do $$ begin
  assert (select count(*) from planejamento.conta) = 129, 'esperava 129 contas';
  assert (select count(*) from planejamento.conta where not ativa) = 9, 'esperava 9 contas inativas';
  assert (select count(*) from planejamento.dre_grupo where tipo = 'subtotal') = 7, 'esperava 7 subtotais';
end $$;

-- 2. Conta não pode ser colocada numa linha de subtotal.
do $$ begin
  begin
    insert into planejamento.conta (codigo_erp, descricao, nome_exibicao, grupo_codigo)
    values ('99999', 'TESTE', 'Teste', 'c');
    raise exception 'deveria ter recusado conta em subtotal';
  exception when raise_exception then
    if sqlerrm like 'deveria%' then raise; end if;
  end;
end $$;

-- 3. DRE com subtotais: um mês fictício.
insert into planejamento.realizado_mensal (conta_id, empresa_id, ano, mes, valor)
select c.id, e.id, 2025, 1, v.valor
from (values
  ('20101', 1000.00),  -- receita fórmulas
  ('20102',  500.00),  -- receita varejo
  ('10916',   50.00),  -- devolução (dedução)
  ('10245',  400.00),  -- matéria-prima (CMV)
  ('10941',   30.00),  -- taxa cartão (variável)
  ('11111',  200.00),  -- aluguel (fixa)
  ('10921',   10.00),  -- tarifas (financeira)
  ('10142',   20.00),  -- IRPJ
  ('11329',  100.00),  -- dividendos
  ('20198',   15.00),  -- receita não operacional
  ('10715',   25.00),  -- móveis (não operacional)
  ('20123', 9999.00)   -- movimentação bancária: NÃO entra na DRE
) as v(codigo, valor)
join planejamento.conta c on c.codigo_erp = v.codigo
cross join (select id from planejamento.empresa where sigla = 'MEDICINAL') e;

do $$
declare
  v numeric;
begin
  select valor into v from planejamento.dre_mensal where fonte='realizado' and ano=2025 and mes=1 and grupo_codigo='a';
  assert v = 1500, format('receitas: esperado 1500, veio %s', v);
  select valor into v from planejamento.dre_mensal where fonte='realizado' and ano=2025 and mes=1 and grupo_codigo='c';
  assert v = 1450, format('receita líquida: esperado 1450, veio %s', v);
  select valor into v from planejamento.dre_mensal where fonte='realizado' and ano=2025 and mes=1 and grupo_codigo='e';
  assert v = 1050, format('lucro bruto: esperado 1050, veio %s', v);
  select valor into v from planejamento.dre_mensal where fonte='realizado' and ano=2025 and mes=1 and grupo_codigo='g';
  assert v = 1020, format('margem de contribuição: esperado 1020, veio %s', v);
  select valor into v from planejamento.dre_mensal where fonte='realizado' and ano=2025 and mes=1 and grupo_codigo='i';
  assert v = 820, format('EBIT: esperado 820, veio %s', v);
  select valor into v from planejamento.dre_mensal where fonte='realizado' and ano=2025 and mes=1 and grupo_codigo='m';
  assert v = 790, format('lucro líquido: esperado 790, veio %s', v);
  select valor into v from planejamento.dre_mensal where fonte='realizado' and ano=2025 and mes=1 and grupo_codigo='q';
  assert v = 680, format('lucro retido: esperado 680 (790-100+15-25), veio %s', v);
  assert not exists (select 1 from planejamento.dre_mensal where grupo_codigo in ('a1','a2','x')), 'linhas fora da DRE apareceram';
end $$;

-- 4. Cenário planejado: só um oficial por ano; planejado aparece na DRE.
insert into planejamento.cenario (ano, nome, oficial) values (2027, 'Plano 2027 oficial', true);
do $$ begin
  begin
    insert into planejamento.cenario (ano, nome, oficial) values (2027, 'Outro oficial', true);
    raise exception 'deveria recusar segundo cenário oficial';
  exception when unique_violation then null;
  end;
end $$;
insert into planejamento.planejado_mensal (cenario_id, conta_id, mes, valor)
select ce.id, c.id, 1, 2000 from planejamento.cenario ce, planejamento.conta c
where ce.nome = 'Plano 2027 oficial' and c.codigo_erp = '20101';
do $$ begin
  assert (select valor from planejamento.dre_mensal where fonte='planejado' and ano=2027 and mes=1 and grupo_codigo='q') = 2000,
    'planejado: lucro retido deveria ser 2000';
end $$;

-- 5. Regras de acesso.
insert into auth.users (id) values
  ('00000000-0000-0000-0000-00000000000a'),
  ('00000000-0000-0000-0000-00000000000e'),
  ('00000000-0000-0000-0000-00000000000f'),
  ('00000000-0000-0000-0000-000000000000');
insert into planejamento.perfil (usuario_id, nome, papel) values
  ('00000000-0000-0000-0000-00000000000a', 'Admin', 'admin'),
  ('00000000-0000-0000-0000-00000000000e', 'Editor', 'editor'),
  ('00000000-0000-0000-0000-00000000000f', 'Leitor', 'leitor');

-- 5a. Sem perfil: logado, mas não vê nada.
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-000000000000';
do $$ begin
  assert (select count(*) from planejamento.dre_mensal) = 0, 'usuário sem perfil viu a DRE';
  assert (select count(*) from planejamento.conta) = 0, 'usuário sem perfil viu contas';
end $$;

-- 5b. Leitor: vê, mas não altera.
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000f';
do $$ begin
  assert (select count(*) from planejamento.conta) = 129, 'leitor deveria ver as contas';
  assert (select count(*) from planejamento.dre_mensal where fonte = 'realizado') > 0, 'leitor deveria ver a DRE';
  begin
    insert into planejamento.cenario (ano, nome) values (2027, 'Teste leitor');
    raise exception 'leitor não deveria criar cenário';
  exception when insufficient_privilege then null;
  end;
end $$;

-- 5c. Editor: cria cenário e premissa, mas não mexe no plano de contas nem no realizado.
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000e';
insert into planejamento.cenario (ano, nome) values (2027, 'Simulação editor');
insert into planejamento.premissa (cenario_id, chave, descricao, valor, unidade)
select id, 'cmv_percentual', 'CMV sobre a receita', 0.27, 'percentual' from planejamento.cenario where nome = 'Simulação editor';
do $$ begin
  update planejamento.conta set descricao = 'X' where codigo_erp = '20101';
  assert not found, 'editor não deveria alterar contas';
  begin
    insert into planejamento.realizado_mensal (conta_id, empresa_id, ano, mes, valor) values (1, 1, 2024, 1, 1);
    raise exception 'editor não deveria gravar realizado';
  exception when insufficient_privilege then null;
  end;
end $$;

-- 5d. Admin: altera plano de contas e vê todos os perfis.
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
do $$ begin
  update planejamento.conta set descricao = descricao where codigo_erp = '20101';
  assert found, 'admin deveria alterar contas';
  assert (select count(*) from planejamento.perfil) = 3, 'admin deveria ver todos os perfis';
end $$;

reset role;
\echo 'TODOS OS TESTES PASSARAM'
