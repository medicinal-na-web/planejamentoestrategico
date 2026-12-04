// Cliente do Supabase usado SOMENTE no servidor do app.
// A sessão do usuário fica num cookie httpOnly; o navegador nunca recebe chaves.
// Toda consulta sai com o login do usuário, então as regras de acesso do banco
// (RLS: admin, editor, leitor) valem aqui também.
import { createServerClient } from '@supabase/ssr'
import { getCookies, setCookie } from '@tanstack/react-start/server'

function env(nome: string) {
  const v = process.env[nome]
  if (!v) throw new Error(`Variável de ambiente ${nome} não configurada (veja app/.env.example).`)
  return v
}

export function supabaseDoUsuario() {
  return createServerClient(env('SUPABASE_URL'), env('SUPABASE_ANON_KEY'), {
    db: { schema: 'planejamento' },
    cookies: {
      getAll: () => Object.entries(getCookies()).map(([name, value]) => ({ name, value })),
      setAll: (lista) => {
        for (const { name, value, options } of lista) {
          setCookie(name, value, { ...options, httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/' })
        }
      },
    },
  })
}
