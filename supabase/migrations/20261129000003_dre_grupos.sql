-- Linhas da DRE, na mesma ordem e com os mesmos códigos (letras) do Power BI.
insert into planejamento.dre_grupo (codigo, nome, ordem, tipo, sinal) values
  ('a',  'Receitas',                    10,  'valor',    1),
  ('a1', 'Reconhecimento fiscal',       11,  'fora_dre', 0),
  ('a2', 'Movimentação bancária',       12,  'fora_dre', 0),
  ('b',  'Deduções das vendas',         20,  'valor',   -1),
  ('c',  'Receita líquida',             30,  'subtotal', 0),
  ('d',  'CMV',                         40,  'valor',   -1),
  ('e',  'Lucro bruto',                 50,  'subtotal', 0),
  ('f',  'Despesas variáveis',          60,  'valor',   -1),
  ('g',  'Margem de contribuição',      70,  'subtotal', 0),
  ('h',  'Despesas fixas',              80,  'valor',   -1),
  ('i',  'Lucro operacional (EBIT)',    90,  'subtotal', 0),
  ('j',  'Despesas financeiras',        100, 'valor',   -1),
  ('k',  'Lucro antes do IR e CS',      110, 'subtotal', 0),
  ('l',  'Impostos (IR e CS)',          120, 'valor',   -1),
  ('m',  'Lucro líquido',               130, 'subtotal', 0),
  ('n',  'Dividendos',                  140, 'valor',   -1),
  ('o',  'Receita não operacional',     150, 'valor',    1),
  ('p',  'Despesas não operacionais',   160, 'valor',   -1),
  ('q',  'Lucro retido',                170, 'subtotal', 0),
  ('x',  'Investimentos (inativo)',     180, 'fora_dre', 0);

insert into planejamento.empresa (sigla, nome) values
  ('MEDICINAL', 'Medicinal'),
  ('ECOM', null),
  ('WEBCOM', null),
  ('MKTCOM', null);
