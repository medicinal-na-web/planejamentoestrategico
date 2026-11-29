-- Simula o mínimo do Supabase (papéis e schema auth) para testar as migrations
-- num Postgres comum. NÃO é aplicado no servidor: lá o Supabase já tem isso.
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
grant usage on schema auth to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;
grant references, select on auth.users to authenticated, service_role;
