import { describe, expect, it } from 'vitest'
import { diasUteis, indiceDiasUteis } from './calendario'

describe('diasUteis', () => {
  it('conta segunda a sexta e tira os feriados', () => {
    // Janeiro de 2027: 21 dias de segunda a sexta; 01/01 é sexta-feira.
    expect(diasUteis(2027, 1, new Set())).toBe(21)
    expect(diasUteis(2027, 1, new Set(['2027-01-01']))).toBe(20)
  })
  it('ignora feriado que cai no fim de semana', () => {
    // 15/11/2026 é domingo.
    expect(diasUteis(2026, 11, new Set(['2026-11-15']))).toBe(diasUteis(2026, 11, new Set()))
  })
  it('respeita fevereiro de ano bissexto', () => {
    expect(diasUteis(2028, 2, new Set())).toBe(21)
  })
})

describe('indiceDiasUteis', () => {
  it('tem média 1 e dá peso maior a meses com mais dias úteis', () => {
    const i = indiceDiasUteis(2026, ['2026-01-01', '2026-02-16', '2026-04-03', '2026-04-21', '2026-05-01'])
    expect(i).toHaveLength(12)
    expect(i.reduce((s, v) => s + v, 0)).toBeCloseTo(12, 10)
    expect(i[1]!).toBeLessThan(i[6]!) // fevereiro < julho
  })
})
