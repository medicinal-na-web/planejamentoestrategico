import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { anosComRealizado, dreRealizada } from '~/server/dre'
import { MESES, mil, milhoes, pct, somaAte, ultimoMes } from '~/lib/dre'

export const Route = createFileRoute('/_app/')({
  validateSearch: (s: Record<string, unknown>) => {
    const ano = Number(s.ano)
    return { ano: Number.isInteger(ano) && ano > 2000 && ano < 2100 ? ano : undefined } as { ano?: number }
  },
  loaderDeps: ({ search }) => ({ ano: search.ano ?? new Date().getFullYear() }),
  loader: async ({ deps }) => {
    const [anos, linhas] = await Promise.all([anosComRealizado(), dreRealizada({ data: { ano: deps.ano } })])
    return { anos, linhas }
  },
  head: () => ({ meta: [{ title: 'Mapa dos indicadores · Planejamento Medicinal' }] }),
  component: Mapa,
})

function Mapa() {
  const { anos, linhas } = Route.useLoaderData()
  const ano = Route.useSearch().ano ?? new Date().getFullYear()
  const navigate = useNavigate({ from: '/' })
  const n = ultimoMes(linhas)
  const linha = (c: string) => linhas.find((l) => l.codigo === c)
  const total = (c: string) => somaAte(linha(c)?.meses ?? [], n)
  const rec = total('a')

  return (
    <>
      <section className="band">
        <div className="wrap hero">
          <div>
            <div className="eyebrow mono">Realizado{n ? ` · jan a ${MESES[n - 1]} de ${ano}` : ''}</div>
            {n ? (
              <h1>{ano}: <span>{milhoes(rec)}</span> de receita e <span>{milhoes(total('m'))}</span> de lucro líquido.</h1>
            ) : (
              <h1>Ainda não há realizado de {ano} no banco.</h1>
            )}
          </div>
          <div className="years">
            {anos.map((a) => (
              <button key={a} type="button" aria-pressed={a === ano} onClick={() => navigate({ search: { ano: a } })}>{a}</button>
            ))}
          </div>
        </div>
        {n > 0 && (
          <div className="wrap kpis">
            {[['Receita', 'a'], ['Margem de contribuição', 'g'], ['Lucro operacional (EBIT)', 'i'], ['Lucro líquido', 'm']].map(([nome, c]) => (
              <div className="kpi" key={c}>
                <div className="mono">{nome}</div>
                <strong className="num">{milhoes(total(c!))}</strong>
                <small>{pct(total(c!) / rec)} da receita</small>
              </div>
            ))}
          </div>
        )}
      </section>

      {n > 0 && (
        <section className="wrap secao">
          <div className="head">
            <div><div className="mono acc">DRE</div><h2>Demonstração do resultado de {ano}</h2></div>
            <p>Valores em milhares de reais, lidos do banco do planejamento. As linhas destacadas são os subtotais.</p>
          </div>
          <div className="scroll">
            <table>
              <thead>
                <tr><th>Linha</th>{MESES.map((m) => <th key={m}>{m}</th>)}<th className="tot">Total</th><th>% rec.</th></tr>
              </thead>
              <tbody>
                {linhas.map((l) => (
                  <tr key={l.codigo} className={l.tipo === 'subtotal' ? 'sub' : ''}>
                    <td><span className="mono">{l.codigo.toUpperCase()}</span>{l.nome}</td>
                    {l.meses.map((v, i) => (
                      <td key={i} className={'num' + (i >= n ? ' off' : v < 0 ? ' neg' : '')}>{i >= n ? '–' : mil(v)}</td>
                    ))}
                    <td className="num tot">{mil(somaAte(l.meses, n))}</td>
                    <td className="num pct">{pct(somaAte(l.meses, n) / rec)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  )
}
