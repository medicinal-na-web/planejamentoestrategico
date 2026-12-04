import { defineConfig } from 'vitest/config'
import tsconfigPaths from 'vite-tsconfig-paths'

// Testes de funções puras (cálculos e formatação). Não sobem o app.
export default defineConfig({
  plugins: [tsconfigPaths()],
  test: { include: ['src/**/*.test.ts'] },
})
