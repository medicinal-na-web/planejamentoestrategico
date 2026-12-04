import { createServerFn } from '@tanstack/react-start'
import { exigirLeitura } from './auth'
import { supabaseDoUsuario } from './supabase'
import { montarDre } from '~/lib/dre'

// DRE realizada de um ano, lida da view dre_mensal com o login do usuário.
export const dreRealizada = createServerFn({ method: 'GET' })
  .validator((d: { ano: number }) => {
    const ano = Number(d?.ano)
    if (!Number.isInteger(ano) || ano < 2000 || ano > 2100) throw new Error('Ano inválido.')
    return { ano }
  })
  .handler(async ({ data }) => {
    await exigirLeitura()
    const sb = supabaseDoUsuario()
    const { data: rows, error } = await sb
      .from('dre_mensal')
      .select('grupo_codigo, grupo_nome, ordem, tipo, mes, valor')
      .eq('fonte', 'realizado')
      .eq('ano', data.ano)
      .order('ordem')
      .order('mes')
    if (error) throw new Error('Não foi possível ler a DRE: ' + error.message)
    return montarDre(rows ?? [])
  })

// Anos que têm realizado no banco (para o seletor de ano).
export const anosComRealizado = createServerFn({ method: 'GET' }).handler(async () => {
  await exigirLeitura()
  const { data, error } = await supabaseDoUsuario().from('carga').select('ano_inicio').order('ano_inicio').limit(1)
  if (error) throw new Error('Não foi possível ler as cargas: ' + error.message)
  const inicio = data?.[0]?.ano_inicio ?? new Date().getFullYear()
  const fim = new Date().getFullYear()
  return Array.from({ length: fim - inicio + 1 }, (_, i) => inicio + i)
})
