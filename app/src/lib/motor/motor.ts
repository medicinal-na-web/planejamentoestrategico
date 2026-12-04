// Motor do plano: calcula a DRE planejada de um ano, conta a conta e mês a mês,
// a partir do histórico (realizado) e das premissas. Função pura, sem banco:
// recebe tudo pronto e devolve os valores com a regra usada em cada conta.
// As regras estão descritas em docs/motor-do-plano.md.

import { indiceDiasUteis } from './calendario'

export type Metodo =
  | 'receitas'
  | 'media_2_anos'
  | 'ano_anterior_inflacao'
  | 'folha'
  | 'plano_fixo'
  | 'divisao_lucros'
  | 'programa_investimento'
  | 'zerar'

export type Serie = readonly number[] // 12 posições, jan..dez

export type ContaMotor = { codigo: string; nome: string; grupo: string; metodo: Metodo | null }

// Base histórica em dois blocos de 12 meses, arrumados por mês do calendário
// (posição 0 = janeiro). p1 = os 12 meses fechados mais recentes; p2 = os 12 anteriores.
export type Periodos = { p1: Serie; p2: Serie }
export type Base = { receita: Periodos; contas: Readonly<Record<string, Periodos>> }

export type Premissas = {
  crescimentoReceita: number // 1,30 = receita 30% maior que a base
  fatorCenario: number // redutor do cenário (ex.: 0,87 no cenário bom)
  inflacao: number // 0,036 = 3,6%
  dissidio: number // reajuste da folha, 0,06 = 6%
  mesInicioDissidio: number // mês em que o reajuste começa a valer (5 = maio)
  cmvPercentual: number // CMV total sobre a receita, 0,27 = 27%
  divisaoLucrosMensal: number // valor por sócio, por mês
  reconhecimentoFiscal: number // parte da receita reconhecida no fiscal, 0,8 = 80%
  impostos: {
    parcelaPorEmpresaSimples: number // parte da receita em cada empresa do Simples
    empresasSimples: number
    aliquotaSimples: number
    pis: number
    cofins: number
    issqn: number
  }
}

// Item de uma conta detalhada (ex.: cada software, com o valor de cada mês).
export type ItemConta = { descricao: string; meses: Serie }

// Premissa própria de uma conta, que substitui a regra automática:
//  - valor_anual: valor do ano dividido igualmente nos 12 meses;
//  - percentual_receita: fração da receita do mês (0,095 = 9,5%);
//  - itens: a conta é a soma de itens com valor mês a mês.
export type PremissaConta = { codigo: string; justificativa?: string } & (
  | { tipo: 'valor_anual' | 'percentual_receita'; valor: number }
  | { tipo: 'itens'; itens: readonly ItemConta[] }
)

// Monta um item com o mesmo valor em cada mês do período (inclusive) e zero fora dele.
// Ex.: software de R$ 500 por mês que será desligado em abril: itemMensal('X', 500, 1, 3).
export function itemMensal(descricao: string, valorMensal: number, mesInicio = 1, mesFim = 12): ItemConta {
  return { descricao, meses: Array.from({ length: 12 }, (_, m) => (m + 1 >= mesInicio && m + 1 <= mesFim ? valorMensal : 0)) }
}

export type EntradaMotor = {
  ano: number
  contas: readonly ContaMotor[]
  base: Base
  premissas: Premissas
  premissasConta?: readonly PremissaConta[]
  feriados: readonly string[] // 'AAAA-MM-DD' do ano planejado
}

export type ContaPlanejada = {
  codigo: string
  grupo: string
  meses: number[] // em reais, arredondado em centavos
  total: number
  regra: string // a "premissa" que explica o valor, para a coluna da direita
  pendente: boolean // true quando a conta precisa de um valor digitado
  itens?: { descricao: string; meses: number[]; total: number }[] // quando a conta é detalhada
}

export type ResultadoMotor = {
  receitaAnual: number
  receitaMensal: number[]
  indices: { diasUteis: number[]; faturamento: number[] }
  contas: ContaPlanejada[]
}

// Contas de impostos calculadas por fórmula (códigos do ERP).
export const IMPOSTOS = {
  simples: '10136',
  pis: '10138',
  cofins: '10139',
  issqn: '10140',
  csll: '10141',
  irpj: '10142',
} as const

const MESES_NOME = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
const GRUPO_RECEITA = 'a'
const GRUPO_CMV = 'd'

const soma = (s: Serie) => s.reduce((t, v) => t + v, 0)
const zeros = () => Array<number>(12).fill(0)
const centavos = (v: number) => Math.round(v * 100) / 100
const percentual = (v: number, casas = 2) =>
  (v * 100).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }) + '%'
const reais = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
const VAZIO: Periodos = { p1: zeros(), p2: zeros() }

// Índice de sazonalidade do faturamento: quanto cada mês costuma faturar em
// relação à média mensal, olhando os dois períodos da base.
export function indiceFaturamento(receita: Periodos): number[] {
  const media = (soma(receita.p1) + soma(receita.p2)) / 12
  return Array.from({ length: 12 }, (_, m) => (media ? ((receita.p1[m] ?? 0) + (receita.p2[m] ?? 0)) / media : 1))
}

// Receita do ano, distribuída nos meses pelos dois índices. Os meses são
// ajustados para somar exatamente a receita anual.
export function projetarReceita(e: Pick<EntradaMotor, 'ano' | 'base' | 'premissas' | 'feriados'>) {
  const anual = soma(e.base.receita.p1) * e.premissas.crescimentoReceita * e.premissas.fatorCenario
  const diasUteis = indiceDiasUteis(e.ano, e.feriados)
  const faturamento = indiceFaturamento(e.base.receita)
  const pesos = diasUteis.map((d, m) => d * (faturamento[m] ?? 1))
  const totalPesos = soma(pesos)
  const mensal = pesos.map((p) => (totalPesos ? (anual * p) / totalPesos : anual / 12))
  return { anual, mensal, indices: { diasUteis, faturamento } }
}

// Divide um total mensal entre contas, na proporção do histórico (p1 + p2) de cada uma.
function distribuir(totalMensal: readonly number[], codigos: readonly string[], base: Base) {
  const pesos = codigos.map((c) => {
    const h = base.contas[c] ?? VAZIO
    return soma(h.p1) + soma(h.p2)
  })
  const totalPesos = soma(pesos)
  const partes = new Map<string, number>()
  codigos.forEach((c, i) => partes.set(c, totalPesos ? (pesos[i] ?? 0) / totalPesos : 1 / codigos.length))
  return partes
}

export function calcularPlano(e: EntradaMotor): ResultadoMotor {
  const { premissas: p, base } = e
  const receita = projetarReceita(e)
  const R = receita.mensal
  const somaRecBase = soma(base.receita.p1) + soma(base.receita.p2)
  const sobrescritas = new Map((e.premissasConta ?? []).map((pc) => [pc.codigo, pc]))
  const historico = (c: string) => base.contas[c] ?? VAZIO

  // Receita e CMV são totais divididos entre as contas do grupo.
  // Contas com premissa própria saem da divisão e o restante fica com as demais.
  const valoresPremissa = (c: string) => {
    const pc = sobrescritas.get(c)
    if (!pc) return null
    if (pc.tipo === 'itens') return zeros().map((_, m) => pc.itens.reduce((t, i) => t + (i.meses[m] ?? 0), 0))
    return pc.tipo === 'valor_anual' ? zeros().map(() => pc.valor / 12) : R.map((r) => r * pc.valor)
  }
  const partilha = (grupo: string, total: number[]) => {
    const doGrupo = e.contas.filter((c) => c.grupo === grupo)
    const livres = doGrupo.filter((c) => !sobrescritas.has(c.codigo)).map((c) => c.codigo)
    const fixos = doGrupo.map((c) => valoresPremissa(c.codigo)).filter((v): v is number[] => v !== null)
    const restante = total.map((t, m) => t - fixos.reduce((s, f) => s + (f[m] ?? 0), 0))
    return { restante, partes: distribuir(restante, livres, base) }
  }
  const receitas = partilha(GRUPO_RECEITA, R)
  const cmv = partilha(GRUPO_CMV, R.map((r) => r * p.cmvPercentual))

  const recFiscalMedicinal = p.reconhecimentoFiscal - p.impostos.parcelaPorEmpresaSimples * p.impostos.empresasSimples
  // O dissídio vale do mês de início em diante, como acontece na folha real.
  const fatorDissidio = (m: number) => (m + 1 >= p.mesInicioDissidio ? 1 + p.dissidio : 1)

  const calcular = (c: ContaMotor): { meses: number[]; regra: string; pendente?: boolean; itens?: readonly ItemConta[] } => {
    const pc = sobrescritas.get(c.codigo)
    if (pc) {
      const meses = valoresPremissa(c.codigo) ?? zeros()
      const regra =
        pc.tipo === 'itens'
          ? regraItens(pc.itens)
          : pc.tipo === 'valor_anual'
            ? `Valor fixo de ${reais(pc.valor)} no ano`
            : `${percentual(pc.valor)} da receita`
      return {
        meses,
        regra: pc.justificativa ? `${regra}. ${pc.justificativa}` : regra,
        ...(pc.tipo === 'itens' ? { itens: pc.itens } : {}),
      }
    }
    if (c.grupo === GRUPO_RECEITA) {
      const parte = receitas.partes.get(c.codigo) ?? 0
      return {
        meses: receitas.restante.map((r) => r * parte),
        regra: `${percentual(parte, 1)} da receita (participação nos últimos 2 anos). Receita total: base × ${p.crescimentoReceita.toLocaleString('pt-BR')} de crescimento × ${p.fatorCenario.toLocaleString('pt-BR', { maximumFractionDigits: 3 })} do cenário`,
      }
    }
    if (c.grupo === GRUPO_CMV) {
      const parte = cmv.partes.get(c.codigo) ?? 0
      return {
        meses: cmv.restante.map((v) => v * parte),
        regra: `CMV de ${percentual(p.cmvPercentual, 1)} da receita; esta conta fica com ${percentual(parte, 1)} (participação nos últimos 2 anos)`,
      }
    }
    const h = historico(c.codigo)
    switch (c.metodo) {
      case 'media_2_anos': {
        const taxa = somaRecBase ? (soma(h.p1) + soma(h.p2)) / somaRecBase : 0
        return { meses: R.map((r) => r * taxa), regra: `${percentual(taxa)} da receita (média dos últimos 2 anos)` }
      }
      case 'ano_anterior_inflacao':
        return {
          meses: zeros().map((_, m) => (h.p1[m] ?? 0) * (1 + p.inflacao)),
          regra: `Mesmo mês do último ano + inflação de ${percentual(p.inflacao, 1)}`,
        }
      case 'folha': {
        const meses = R.map((r, m) => {
          const rec = (base.receita.p1[m] ?? 0) + (base.receita.p2[m] ?? 0)
          return rec ? (r * ((h.p1[m] ?? 0) + (h.p2[m] ?? 0)) * fatorDissidio(m)) / rec : 0
        })
        const semReajuste = meses.map((v, m) => v / fatorDissidio(m))
        const taxa = soma(R) ? soma(semReajuste) / soma(R) : 0
        return {
          meses,
          regra: `Folha: ${percentual(taxa)} da receita (mesmo mês dos últimos 2 anos) + dissídio de ${percentual(p.dissidio, 1)} a partir de ${MESES_NOME[p.mesInicioDissidio - 1] ?? 'maio'}`,
        }
      }
      case 'plano_fixo':
        return impostoOuFixo(c.codigo)
      case 'divisao_lucros':
        return {
          meses: zeros().map(() => p.divisaoLucrosMensal),
          regra: `Divisão de lucros: ${reais(p.divisaoLucrosMensal)} por mês`,
        }
      case 'programa_investimento':
        return { meses: zeros(), regra: 'Programa de investimentos: informe o valor do ano', pendente: true }
      case 'zerar':
        return { meses: zeros(), regra: 'Não projetada' }
      default:
        return { meses: zeros(), regra: 'Sem regra de projeção' }
    }
  }

  const impostoOuFixo = (codigo: string): { meses: number[]; regra: string; pendente?: boolean } => {
    const t = p.impostos
    const sobreReceita = (taxa: number, regra: string) => ({ meses: R.map((r) => r * taxa), regra })
    switch (codigo) {
      case IMPOSTOS.pis:
        return sobreReceita(recFiscalMedicinal * t.pis, `${percentual(t.pis, 3)} sobre ${percentual(recFiscalMedicinal, 1)} da receita (parte fiscal da Medicinal)`)
      case IMPOSTOS.cofins:
        return sobreReceita(recFiscalMedicinal * t.cofins, `${percentual(t.cofins, 3)} sobre ${percentual(recFiscalMedicinal, 1)} da receita (parte fiscal da Medicinal)`)
      case IMPOSTOS.issqn:
        return sobreReceita(recFiscalMedicinal * t.issqn, `${percentual(t.issqn, 1)} sobre ${percentual(recFiscalMedicinal, 1)} da receita (parte fiscal da Medicinal)`)
      case IMPOSTOS.simples: {
        const base = t.parcelaPorEmpresaSimples * t.empresasSimples
        return sobreReceita(base * t.aliquotaSimples, `${percentual(t.aliquotaSimples, 1)} sobre ${percentual(base, 1)} da receita (${t.empresasSimples} empresas do Simples)`)
      }
      case IMPOSTOS.csll:
      case IMPOSTOS.irpj:
        return { meses: zeros(), regra: 'Não projetado (igual ao Power BI)' }
      default:
        return { meses: zeros(), regra: 'Valor fixo: informe o valor do ano', pendente: true }
    }
  }

  const contas = e.contas.map((c) => {
    const r = calcular(c)
    const meses = r.meses.map(centavos)
    const conta: ContaPlanejada = { codigo: c.codigo, grupo: c.grupo, meses, total: centavos(soma(meses)), regra: r.regra, pendente: r.pendente ?? false }
    if (r.itens) {
      conta.itens = r.itens.map((i) => {
        const m = Array.from({ length: 12 }, (_, k) => centavos(i.meses[k] ?? 0))
        return { descricao: i.descricao, meses: m, total: centavos(soma(m)) }
      })
    }
    return conta
  })

  return { receitaAnual: receita.anual, receitaMensal: R, indices: receita.indices, contas }
}

function regraItens(itens: readonly ItemConta[]) {
  if (!itens.length) return 'Detalhada em itens: nenhum item cadastrado'
  const nomes = itens.slice(0, 3).map((i) => i.descricao)
  const resto = itens.length - nomes.length
  return `Detalhada em ${itens.length} ${itens.length === 1 ? 'item' : 'itens'}: ${nomes.join(', ')}${resto > 0 ? ` e mais ${resto}` : ''}`
}

// Soma as contas por linha da DRE (grupo), mês a mês.
export function somarPorGrupo(contas: readonly ContaPlanejada[]): Map<string, number[]> {
  const grupos = new Map<string, number[]>()
  for (const c of contas) {
    const g = grupos.get(c.grupo) ?? zeros()
    c.meses.forEach((v, m) => (g[m] = centavos((g[m] ?? 0) + v)))
    grupos.set(c.grupo, g)
  }
  return grupos
}
