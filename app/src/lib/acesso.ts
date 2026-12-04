// Papéis de acesso. Espelham a tabela planejamento.perfil no banco.
export const PAPEIS = ['admin', 'editor', 'leitor'] as const
export type Papel = (typeof PAPEIS)[number]

export const ehPapel = (v: unknown): v is Papel => typeof v === 'string' && (PAPEIS as readonly string[]).includes(v)

export const NOME_PAPEL: Record<Papel, string> = {
  admin: 'Administrador',
  editor: 'Editor do plano',
  leitor: 'Consulta',
}

export const podeEditar = (p: Papel | null) => p === 'admin' || p === 'editor'
