# Plano da versão 1

Cada etapa é entregue num pull request próprio e conferida antes de começar a próxima.

**Mudança de 04/12/2026:** o plano deixa de ser montado no Excel e importado. O motor de cálculo fica no código do app e o plano é montado e editado no próprio app. A planilha MEGGS do Ricardo (Google Sheets) e as medidas do Power BI servem só de consulta para as regras.

| # | Etapa | Entrega | Depende de | Situação |
|---|---|---|---|---|
| 1 | Preparar o repositório | Estrutura de pastas, documentação, regras de trabalho | — | Feita |
| 2 | Banco no Supabase | Migrations com as tabelas do modelo de dados e regras de acesso | Acesso ao Supabase para aplicar no servidor | Feita (instalada em 30/11) |
| 3 | Copiar dados do ERP com n8n | Fluxos n8n que levam o realizado para o banco | Acesso ao n8n (feito) e liberar o schema na API | Feita (PR #3, 04/12). Falta ligar a carga diária no n8n |
| 4 | DRE realizada conferida | DRE 2024–2026 no banco batendo com o Power BI | Etapas 2 e 3 | Conferida em 04/12: 2024 e 2025 batem, menos o CMV das fórmulas (regra com o financeiro); 2026 só difere no mês em fechamento |
| 5 | Motor do plano | Cálculo da DRE planejada no próprio app, a partir das premissas e da regra de projeção de cada conta (folha, média de 2 anos, ano anterior × inflação, % da receita, valor fixo), com cenários e sazonalidade. Substitui o importador do Excel (decisão de 04/12) | Etapa 4 | Em revisão |
| 6 | Base do app com login | App no ar localmente, com login e perfis de acesso | Etapa 2 | Em revisão |
| 7 | Tela de planejamento | Tela estilo planilha onde o plano é montado e editado: anos anteriores, DRE planejada, premissas e a coluna com o porquê de cada variação | Etapas 4, 5 e 6 | A fazer |
| 8 | Telas MID | Mapa Indicadores, Gráficos DRE, Outros Gráficos | Etapa 7 | A fazer |
| 9 | Publicar no CloudPanel | App em produção com acesso dos usuários | Etapa 8 e rede validada | A fazer |

## Quem acessa

Usuário responsável, Fred, Ricardo, sócios e financeiro. Perfis exatos (quem edita e quem só vê) serão definidos na etapa 6.
