import { useState } from 'react'
import { createFileRoute, redirect, useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { entrar, usuarioAtual } from '~/server/auth'

export const Route = createFileRoute('/login')({
  beforeLoad: async () => {
    if (await usuarioAtual()) throw redirect({ to: '/' })
  },
  head: () => ({ meta: [{ title: 'Entrar · Planejamento Medicinal' }] }),
  component: Login,
})

function Login() {
  const router = useRouter()
  const entrarFn = useServerFn(entrar)
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  return (
    <main className="login">
      <div className="login-caixa">
        <div className="brand"><i />Medicinal <span>Planejamento</span></div>
        <h1>Entrar</h1>
        <form
          onSubmit={async (e) => {
            e.preventDefault()
            const f = new FormData(e.currentTarget)
            setEnviando(true)
            setErro(null)
            try {
              const r = await entrarFn({ data: { email: String(f.get('email')), senha: String(f.get('senha')) } })
              if (r.erro) setErro(r.erro)
              else await router.navigate({ to: '/' })
            } catch (err) {
              setErro(err instanceof Error ? err.message : 'Não foi possível entrar. Tente de novo.')
            } finally {
              setEnviando(false)
            }
          }}
        >
          <label htmlFor="email">E-mail</label>
          <input id="email" name="email" type="email" autoComplete="username" required />
          <label htmlFor="senha">Senha</label>
          <input id="senha" name="senha" type="password" autoComplete="current-password" required />
          {erro && <p className="erro" role="alert">{erro}</p>}
          <button type="submit" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
        </form>
        <p className="nota">O acesso é liberado por um administrador do planejamento.</p>
      </div>
    </main>
  )
}
