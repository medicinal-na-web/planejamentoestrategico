// Dias úteis e índice de sazonalidade por dias úteis. Funções puras.

const iso = (ano: number, mes: number, dia: number) =>
  `${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`

// Dias de segunda a sexta do mês, menos os feriados (datas 'AAAA-MM-DD').
export function diasUteis(ano: number, mes: number, feriados: ReadonlySet<string>): number {
  const ultimo = new Date(Date.UTC(ano, mes, 0)).getUTCDate()
  let n = 0
  for (let dia = 1; dia <= ultimo; dia++) {
    const semana = new Date(Date.UTC(ano, mes - 1, dia)).getUTCDay()
    if (semana !== 0 && semana !== 6 && !feriados.has(iso(ano, mes, dia))) n++
  }
  return n
}

// Índice por mês: dias úteis do mês ÷ média mensal de dias úteis do ano.
// Um mês com mais dias úteis que a média recebe índice acima de 1.
export function indiceDiasUteis(ano: number, feriados: readonly string[]): number[] {
  const set = new Set(feriados)
  const dias = Array.from({ length: 12 }, (_, i) => diasUteis(ano, i + 1, set))
  const media = dias.reduce((s, d) => s + d, 0) / 12
  return dias.map((d) => (media ? d / media : 1))
}
