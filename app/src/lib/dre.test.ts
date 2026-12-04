import { describe, expect, it } from 'vitest'
import { montarDre, somaAte, ultimoMes, maiorEhMelhor, pct } from './dre'

const linha = (codigo: string, ordem: number, tipo: string, mes: number, valor: number) => ({
  grupo_codigo: codigo, grupo_nome: codigo.toUpperCase(), ordem, tipo, mes, valor,
})

describe('montarDre', () => {
  it('agrupa por linha, ordena e preenche os 12 meses', () => {
    const d = montarDre([linha('c', 30, 'subtotal', 1, 90), linha('a', 10, 'valor', 1, 100), linha('a', 10, 'valor', 2, 120)])
    expect(d.map((l) => l.codigo)).toEqual(['a', 'c'])
    expect(d[0]?.meses.slice(0, 3)).toEqual([100, 120, 0])
    expect(d[0]?.meses).toHaveLength(12)
  })
  it('ignora linhas fora da DRE e converte texto em número', () => {
    const d = montarDre([linha('a2', 12, 'fora_dre', 1, 5), { ...linha('a', 10, 'valor', 1, 0), valor: '1500.50' }])
    expect(d).toHaveLength(1)
    expect(d[0]?.meses[0]).toBe(1500.5)
  })
})

describe('ultimoMes e somaAte', () => {
  it('acha o último mês com receita e soma o acumulado', () => {
    const d = montarDre([linha('a', 10, 'valor', 1, 10), linha('a', 10, 'valor', 11, 30)])
    expect(ultimoMes(d)).toBe(11)
    expect(somaAte(d[0]!.meses, 11)).toBe(40)
    expect(ultimoMes([])).toBe(0)
  })
})

describe('regras de leitura', () => {
  it('receitas e lucros: maior é melhor; despesas: menor é melhor', () => {
    expect(maiorEhMelhor('a')).toBe(true)
    expect(maiorEhMelhor('q')).toBe(true)
    expect(maiorEhMelhor('h')).toBe(false)
  })
  it('formata percentual em português e trata divisão por zero', () => {
    expect(pct(0.4161)).toBe('41,6%')
    expect(pct(1 / 0)).toBe('–')
  })
})
