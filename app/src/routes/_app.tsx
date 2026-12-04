import { Link, Outlet, createFileRoute, redirect } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { sair, usuarioAtual } from '~/server/auth'
import { NOME_PAPEL } from '~/lib/acesso'

// Tudo abaixo desta rota exige login. As funções de servidor conferem de novo
// (o beforeLoad só melhora a navegação; a segurança de verdade está no servidor e no banco).
export const Route = createFileRoute('/_app')({
  beforeLoad: async () => {
    const usuario = await usuarioAtual()
    if (!usuario) throw redirect({ to: '/login' })
    return { usuario }
  },
  component: Layout,
})

function Layout() {
  const { usuario } = Route.useRouteContext()
  const sairFn = useServerFn(sair)
  return (
    <>
      <header className="band">
        <nav className="wrap nav">
          <Link to="/" className="brand"><i />Medicinal <span>Planejamento</span></Link>
          <div className="tabs mono">
            <Link to="/" activeOptions={{ exact: true }}>Mapa dos indicadores</Link>
            <span className="embreve">Gráficos DRE</span>
            <span className="embreve">Plano 2027</span>
          </div>
          <div className="quem">
            <span>{usuario.nome}</span>
            <span className="mono">{usuario.papel ? NOME_PAPEL[usuario.papel] : 'Sem acesso'}</span>
            {!usuario.acessoAberto && <button type="button" className="link" onClick={() => sairFn()}>Sair</button>}
          </div>
        </nav>
      </header>
      {usuario.papel ? (
        <Outlet />
      ) : (
        <main className="wrap vazio">
          <p className="mono">Acesso pendente</p>
          <h2>Seu login funcionou, mas ainda não tem acesso ao planejamento.</h2>
          <p>Peça a um administrador para liberar o seu usuário ({usuario.email}).</p>
        </main>
      )}
    </>
  )
}
