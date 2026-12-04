# Plano da versão 1

Cada etapa é entregue num pull request próprio e conferida antes de começar a próxima.

| # | Etapa | Entrega | Depende de | Situação |
|---|---|---|---|---|
| 1 | Preparar o repositório | Estrutura de pastas, documentação, regras de trabalho | — | Feita |
| 2 | Banco no Supabase | Migrations com as tabelas do modelo de dados e regras de acesso | Acesso ao Supabase para aplicar no servidor | Feita (instalada em 30/11) |
| 3 | Copiar dados do ERP com n8n | Fluxos n8n que levam o realizado para o banco | Acesso ao n8n (feito) e liberar o schema na API | Em revisão (PR #3): primeira carga feita em 04/12; falta ligar a carga diária |
| 4 | DRE realizada conferida | DRE 2024–2026 no banco batendo com o Power BI | Etapas 2 e 3 | Conferida em 04/12: 2024 e 2025 batem, menos o CMV das fórmulas (regra com o financeiro); 2026 só difere no mês em fechamento |
| 5 | Importador do Excel | Leitura do modelo de planilha do plano para o banco | Modelo da planilha | A fazer |
| 6 | Base do app com login | App no ar localmente, com login e perfis de acesso | Etapa 2 | A fazer |
| 7 | Tela de planejamento | Tela estilo planilha: anos anteriores, DRE planejada, premissas | Etapas 4, 5 e 6 | A fazer |
| 8 | Telas MID | Mapa Indicadores, Gráficos DRE, Outros Gráficos | Etapa 7 | A fazer |
| 9 | Publicar no CloudPanel | App em produção com acesso dos usuários | Etapa 8 e rede validada | A fazer |

## Quem acessa

Usuário responsável, Fred, Ricardo, sócios e financeiro. Perfis exatos (quem edita e quem só vê) serão definidos na etapa 6.
