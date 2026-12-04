// Regras de apresentação da DRE. Funções puras: fáceis de testar.

export type LinhaDre = {
  codigo: string
  nome: string
  ordem: number
  tipo: 'valor' | 'subtotal'
  meses: number[] // 12 posições, jan..dez (0 quando não há valor)
}

// Linhas em que um valor maior é bom (receitas e resultados).
const POSITIVAS = new Set(['a', 'c', 'e', 'g', 'i', 'k', 'm', 'o', 'q'])
export const maiorEhMelhor = (codigo: string) => POSITIVAS.has(codigo)

export const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'] as const

// Recebe as linhas da view dre_mensal e monta uma linha por item da DRE.
export function montarDre(
  rows: { grupo_codigo: string; grupo_nome: string; ordem: number; tipo: string; mes: number; valor: number | string | null }[],
): LinhaDre[] {
  const mapa = new Map<string, LinhaDre>()
  for (const r of rows) {
    if (r.tipo !== 'valor' && r.tipo !== 'subtotal') continue
    let l = mapa.get(r.grupo_codigo)
    if (!l) {
      l = { codigo: r.grupo_codigo, nome: r.grupo_nome, ordem: r.ordem, tipo: r.tipo, meses: Array(12).fill(0) }
      mapa.set(r.grupo_codigo, l)
    }
    if (r.mes >= 1 && r.mes <= 12) l.meses[r.mes - 1] = Number(r.valor ?? 0)
  }
  return [...mapa.values()].sort((a, b) => a.ordem - b.ordem)
}

export const somaAte = (meses: number[], n: number) => meses.slice(0, n).reduce((s, v) => s + v, 0)

// Último mês com receita registrada (1..12). 0 se o ano não tem dados.
export function ultimoMes(linhas: LinhaDre[]) {
  const rec = linhas.find((l) => l.codigo === 'a')
  if (!rec) return 0
  for (let m = 11; m >= 0; m--) if ((rec.meses[m] ?? 0) !== 0) return m + 1
  return 0
}

export const reais = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
export const milhoes = (v: number) =>
  'R$ ' + (v / 1e6).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' mi'
export const mil = (v: number) => Math.round(v / 1000).toLocaleString('pt-BR')
export const pct = (v: number) =>
  Number.isFinite(v) ? (v * 100).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%' : '–'
