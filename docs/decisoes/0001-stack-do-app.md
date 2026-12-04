# 0001 - Tecnologias do app

- **Situação:** aceita na etapa 6 (2026-12-04)
- **Data:** 2026-11-29

## Contexto

A Medicinal já tem Supabase self-hosted no próprio servidor, hospedagem no CloudPanel e n8n lendo o ERP. A equipe pediu TanStack no frontend. O Supabase provavelmente só é acessível pela VPN.

## Decisão

- **TanStack Start** (React + TypeScript), com TanStack Router, Query e Table. O "Start" roda uma parte do código no servidor: é ali que o app conversa com o banco. Assim as chaves do Supabase nunca vão para o navegador, e o banco não precisa ficar aberto na internet; só o servidor do app precisa alcançá-lo.
- **Supabase** para banco (Postgres), login e regras de acesso por linha (RLS).
- **Migrations versionadas** em `supabase/migrations/` (Supabase CLI).
- **CloudPanel** rodando o app como site Node.js.

## Alternativa considerada

App só no navegador (SPA) falando direto com o Supabase. É mais simples de publicar, mas exige que o Supabase fique acessível pela internet para cada usuário. Só faz sentido se a validação da rede mostrar que isso já é o caso e é aceitável.

## Consequências

- O servidor do CloudPanel precisa enxergar o Supabase (mesma rede, VPN site a site ou túnel). Isso será validado antes da etapa 9.
- TypeScript em todo o código, para pegar erros antes de chegarem ao usuário.

## Confirmação na etapa 6

A base do app foi criada com essas tecnologias, com versões fixas e publicadas há pelo menos duas semanas (arquivo `app/.npmrc`). O login e a leitura do banco rodam só no servidor do app; o pacote enviado ao navegador não contém código nem chaves do Supabase. Em produção o app roda com `npm start` (servidor `srvx`). Ainda falta confirmar que o servidor do CloudPanel alcança o Supabase.
