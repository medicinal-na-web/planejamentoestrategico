import { createServerFn } from '@tanstack/react-start'
import { redirect } from '@tanstack/react-router'
import { supabaseDoUsuario } from './supabase'
import { type Papel, ehPapel } from '~/lib/acesso'

export type Usuario = { id: string; email: string; nome: string; papel: Papel | null }

// Quem está logado e com qual papel. Retorna null se ninguém estiver logado.
export const usuarioAtual = createServerFn({ method: 'GET' }).handler(async (): Promise<Usuario | null> => {
  const sb = supabaseDoUsuario()
  const { data } = await sb.auth.getUser()
  if (!data.user) return null
  const { data: perfil } = await sb.from('perfil').select('nome, papel').eq('usuario_id', data.user.id).maybeSingle()
  return {
    id: data.user.id,
    email: data.user.email ?? '',
    nome: perfil?.nome ?? data.user.email ?? '',
    papel: ehPapel(perfil?.papel) ? perfil.papel : null,
  }
})

export const entrar = createServerFn({ method: 'POST' })
  .validator((d: { email: string; senha: string }) => {
    const email = String(d?.email ?? '').trim().toLowerCase()
    const senha = String(d?.senha ?? '')
    if (!email || !senha) throw new Error('Informe e-mail e senha.')
    return { email, senha }
  })
  .handler(async ({ data }) => {
    const { error } = await supabaseDoUsuario().auth.signInWithPassword({ email: data.email, password: data.senha })
    // Mensagem única de propósito: não revela se o e-mail existe.
    if (error) return { erro: 'E-mail ou senha incorretos.' }
    return { erro: null }
  })

export const sair = createServerFn({ method: 'POST' }).handler(async () => {
  await supabaseDoUsuario().auth.signOut()
  throw redirect({ to: '/login' })
})

// Use no começo de toda função de servidor que lê ou grava dados.
export async function exigirLeitura() {
  const u = await usuarioAtual()
  if (!u) throw redirect({ to: '/login' })
  if (!u.papel) throw new Error('Seu usuário ainda não tem acesso ao planejamento. Peça a um administrador.')
  return u
}
