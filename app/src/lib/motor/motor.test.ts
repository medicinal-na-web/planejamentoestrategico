import { describe, expect, it } from 'vitest'
import { IMPOSTOS, calcularPlano, itemMensal, indiceFaturamento, projetarReceita, somarPorGrupo, type EntradaMotor, type Premissas } from './motor'

const doze = (v: number) => Array<number>(12).fill(v)
const total = (s: readonly number[]) => s.reduce((t, v) => t + v, 0)

const premissas: Premissas = {
  crescimentoReceita: 1.3,
  fatorCenario: 0.87,
  inflacao: 0.04,
  dissidio: 0.06,
  mesInicioDissidio: 5,
  cmvPercentual: 0.27,
  divisaoLucrosMensal: 20000,
  reconhecimentoFiscal: 0.8,
  impostos: { parcelaPorEmpresaSimples: 0.108, empresasSimples: 3, aliquotaSimples: 0.09, pis: 0.00057, cofins: 0.00263, issqn: 0.03 },
}

// Base simples: receita de 1.000.000 por mês nos dois anos.
function entrada(extra: Partial<EntradaMotor> = {}): EntradaMotor {
  return {
    ano: 2027,
    feriados: [],
    premissas,
    base: {
      receita: { p1: doze(1_000_000), p2: doze(1_000_000) },
      contas: {
        R1: { p1: doze(750_000), p2: doze(750_000) },
        R2: { p1: doze(250_000), p2: doze(250_000) },
        MP: { p1: doze(200_000), p2: doze(200_000) },
        EMB: { p1: doze(50_000), p2: doze(50_000) },
        COM: { p1: doze(30_000), p2: doze(10_000) },
        SAUDE: { p1: [...doze(10_000).slice(0, 11), 22_000], p2: doze(0) },
        SAL: { p1: doze(200_000), p2: doze(200_000) },
      },
    },
    contas: [
      { codigo: 'R1', nome: 'Fórmulas', grupo: 'a', metodo: 'receitas' },
      { codigo: 'R2', nome: 'Varejo', grupo: 'a', metodo: 'receitas' },
      { codigo: 'MP', nome: 'Matéria-prima', grupo: 'd', metodo: 'media_2_anos' },
      { codigo: 'EMB', nome: 'Embalagens', grupo: 'd', metodo: 'media_2_anos' },
      { codigo: 'COM', nome: 'Comissões', grupo: 'f', metodo: 'media_2_anos' },
      { codigo: 'SAUDE', nome: 'Plano de saúde', grupo: 'h', metodo: 'ano_anterior_inflacao' },
      { codigo: 'SAL', nome: 'Salários', grupo: 'h', metodo: 'folha' },
      { codigo: 'ALUGUEL', nome: 'Aluguel', grupo: 'h', metodo: 'plano_fixo' },
      { codigo: 'SOCIO', nome: 'Sócio', grupo: 'n', metodo: 'divisao_lucros' },
      { codigo: 'ZERO', nome: 'Pró-labore antigo', grupo: 'n', metodo: 'zerar' },
      { codigo: IMPOSTOS.issqn, nome: 'ISSQN', grupo: 'b', metodo: 'plano_fixo' },
      { codigo: IMPOSTOS.simples, nome: 'Simples', grupo: 'b', metodo: 'plano_fixo' },
    ],
    ...extra,
  }
}

const conta = (r: ReturnType<typeof calcularPlano>, c: string) => r.contas.find((x) => x.codigo === c)!

describe('receita', () => {
  it('é a base dos últimos 12 meses × crescimento × fator do cenário', () => {
    const r = projetarReceita(entrada())
    expect(r.anual).toBeCloseTo(12_000_000 * 1.3 * 0.87, 2)
    expect(total(r.mensal)).toBeCloseTo(r.anual, 2)
  })
  it('distribui nos meses pela sazonalidade do faturamento e pelos dias úteis', () => {
    const p1 = [...doze(1_000_000)]
    p1[11] = 2_000_000 // dezembro fatura o dobro
    const e = entrada()
    const r = projetarReceita({ ...e, base: { ...e.base, receita: { p1, p2: p1 } } })
    expect(indiceFaturamento({ p1, p2: p1 })[11]).toBeCloseTo(24 / 13, 6)
    expect(r.mensal[11]! / r.mensal[0]!).toBeGreaterThan(1.8)
    expect(total(r.mensal)).toBeCloseTo(r.anual, 2)
  })
  it('divide a receita entre as contas pela participação histórica', () => {
    const r = calcularPlano(entrada())
    expect(conta(r, 'R1').total / r.receitaAnual).toBeCloseTo(0.75, 4)
    expect(conta(r, 'R1').total + conta(r, 'R2').total).toBeCloseTo(r.receitaAnual, 0)
  })
})

describe('regras por conta', () => {
  const r = calcularPlano(entrada())
  it('CMV soma o percentual da receita e é dividido entre as contas', () => {
    const cmv = somarPorGrupo(r.contas).get('d')!
    expect(total(cmv)).toBeCloseTo(r.receitaAnual * 0.27, 0)
    expect(conta(r, 'MP').total / conta(r, 'EMB').total).toBeCloseTo(4, 4)
  })
  it('média de 2 anos: mesmo percentual da receita dos dois anos da base', () => {
    expect(conta(r, 'COM').total / r.receitaAnual).toBeCloseTo(480_000 / 24_000_000, 6)
    expect(conta(r, 'COM').regra).toContain('2,00% da receita')
  })
  it('ano anterior × inflação: mesmo mês do último ano corrigido', () => {
    expect(conta(r, 'SAUDE').meses[0]).toBe(10_400)
    expect(conta(r, 'SAUDE').meses[11]).toBe(22_880)
  })
  it('folha: percentual da receita do mesmo mês, com o dissídio a partir de maio', () => {
    const sal = conta(r, 'SAL')
    expect(sal.meses[3]! / r.receitaMensal[3]!).toBeCloseTo(0.2, 6) // abril, sem reajuste
    expect(sal.meses[4]! / r.receitaMensal[4]!).toBeCloseTo(0.2 * 1.06, 6) // maio em diante
    expect(sal.regra).toContain('a partir de maio')
  })
  it('impostos por fórmula sobre a receita', () => {
    expect(conta(r, IMPOSTOS.issqn).total).toBeCloseTo(r.receitaAnual * (0.8 - 0.324) * 0.03, 0)
    expect(conta(r, IMPOSTOS.simples).total).toBeCloseTo(r.receitaAnual * 0.324 * 0.09, 0)
  })
  it('divisão de lucros, zerada e valor fixo sem premissa', () => {
    expect(conta(r, 'SOCIO').total).toBe(240_000)
    expect(conta(r, 'ZERO').total).toBe(0)
    expect(conta(r, 'ALUGUEL')).toMatchObject({ total: 0, pendente: true })
  })
})

describe('premissas por conta', () => {
  it('valor anual e percentual da receita substituem a regra da conta', () => {
    const r = calcularPlano(
      entrada({
        premissasConta: [
          { codigo: 'ALUGUEL', tipo: 'valor_anual', valor: 384_000, justificativa: 'Novo imóvel' },
          { codigo: 'COM', tipo: 'percentual_receita', valor: 0.095 },
        ],
      }),
    )
    expect(conta(r, 'ALUGUEL')).toMatchObject({ total: 384_000, pendente: false })
    expect(conta(r, 'ALUGUEL').meses[0]).toBe(32_000)
    expect(conta(r, 'ALUGUEL').regra).toContain('Novo imóvel')
    expect(conta(r, 'COM').total / r.receitaAnual).toBeCloseTo(0.095, 6)
  })
  it('uma conta de CMV com valor próprio sai da divisão e o total continua igual', () => {
    const r = calcularPlano(entrada({ premissasConta: [{ codigo: 'EMB', tipo: 'valor_anual', valor: 600_000 }] }))
    expect(conta(r, 'EMB').total).toBe(600_000)
    expect(conta(r, 'MP').total + 600_000).toBeCloseTo(r.receitaAnual * 0.27, 0)
  })
  it('conta detalhada em itens: soma os itens mês a mês e some quando o item acaba', () => {
    const r = calcularPlano(
      entrada({
        premissasConta: [
          {
            codigo: 'ALUGUEL',
            tipo: 'itens',
            justificativa: 'Softwares de 2027',
            itens: [itemMensal('ERP', 1_000), itemMensal('Antivírus', 200, 1, 3), itemMensal('BI novo', 500, 6)],
          },
        ],
      }),
    )
    const c = conta(r, 'ALUGUEL')
    expect(c.meses.slice(0, 6)).toEqual([1_200, 1_200, 1_200, 1_000, 1_000, 1_500])
    expect(c.total).toBe(12_000 + 600 + 3_500)
    expect(c.itens?.map((i) => i.total)).toEqual([12_000, 600, 3_500])
    expect(c.regra).toBe('Detalhada em 3 itens: ERP, Antivírus, BI novo. Softwares de 2027')
    expect(c.pendente).toBe(false)
  })
})
