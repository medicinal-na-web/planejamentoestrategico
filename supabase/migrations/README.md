# Migrations

Scripts SQL numerados que criam e alteram o banco, aplicados em ordem (Supabase CLI: `supabase db push`, ou `psql -f` arquivo por arquivo).

Regra: nunca alterar tabelas direto no painel do Supabase. Toda mudança vira um arquivo novo aqui, revisado num PR. Arquivo já aplicado em produção não se edita: cria-se outro corrigindo.

| Arquivo | O que faz |
|---|---|
| `..._000001_estrutura_dre.sql` | Schema `planejamento`; linhas da DRE, categorias, contas e empresas |
| `..._000002_valores.sql` | Realizado, cenários, planejado, premissas, endividamento, indicadores |
| `..._000003_dre_grupos.sql` | As 20 linhas da DRE (a até q) e as empresas |
| `..._000004_plano_de_contas.sql` | 129 contas copiadas do Power BI (gerado por `supabase/scripts/`) |
| `..._000005_visoes_dre.sql` | Visões `dre_conta_mensal` e `dre_mensal` (com subtotais) |
| `..._000006_acesso.sql` | Perfis (admin, editor, leitor) e regras de acesso por linha |
| `20261202000007_carga_realizado.sql` | Funções da carga diária do realizado (n8n) e histórico das cargas |
| `20261204000008_contas_fora_da_dre.sql` | Marca as contas que são gravadas mas não somam na DRE (inativas e embalagens), igual ao Power BI |

## Testar

```bash
supabase/tests/rodar_testes.sh
```

Sobe um Postgres temporário, aplica tudo e confere a DRE e as regras de acesso. O GitHub roda o mesmo teste a cada PR que mexe em `supabase/`.

## Ao aplicar no servidor da Medicinal

- Se o app ou o n8n forem usar a API REST do Supabase, incluir `planejamento` em `PGRST_DB_SCHEMAS` no `.env` do Supabase self-hosted.
- Cadastrar os perfis em `planejamento.perfil` depois que cada pessoa criar o login.
