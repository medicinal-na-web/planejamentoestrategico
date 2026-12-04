# Pendências

O que precisamos de pessoas ou acessos para avançar. Atualizar a cada PR.

| Pendência | Para qual etapa | Responsável | Situação |
|---|---|---|---|
| Liberar o schema `planejamento` na API do Supabase | 3 e 6 | Medicinal | Feito em 04/12 por SQL (`alter role authenticator set pgrst.db_schemas`), sem mexer no `.env` |
| Decidir a regra do custo das fórmulas (ver regras-dre.md, "Diferença no CMV das fórmulas") | 3 e 4 | Financeiro | Perguntado; carga usa a regra limpa até a resposta |
| Ligar a carga diária no n8n | 3 | Claude, com a chave da API do n8n | Feito em 04/12: todo dia às 06:10 |
| O que são as contas 10931 e 10932, que vêm do ERP e não estão no plano de contas | 3 e 4 | Medicinal | 10931 = transferência entre caixas (inativa na MEGGS). 10932 não está na MEGGS. Nenhuma entra na DRE do Power BI; ficam fora também no app |
| Confirmar se o Supabase é acessível fora da VPN e como o CloudPanel chega nele | 2, 6 e 9 | Medicinal | Feito em 04/12: o Supabase responde pela internet (Cloudflare); o CloudPanel alcança sem VPN |
| Abrir no Power BI Service o dataflow `122d06cd…` (traz plano de contas MEGGS e FLUXOCAIXA) e ver a origem do saldo bancário e do estoque | 3 | Medicinal | Aguardando |
| Decidir onde o plano de contas passa a ser mantido (hoje numa planilha do dataflow; proposta: no próprio app, só admin) | 3 | Medicinal | Aguardando |
| Nomes completos de ECOM, WEBCOM e MKTCOM e como separar o realizado por empresa no ERP | 3 | Medicinal | Aguardando |
| Modelo da planilha Excel do plano 2027 | 5 | Medicinal | Cancelada em 04/12: o plano passa a ser montado no app |
| Definir perfis: quem edita o plano e quem só consulta | 9 | Medicinal | Adiado em 04/12: o app abre sem login até a versão final |
| Criar o usuário técnico do acesso aberto (`banco/7-usuario-acesso-aberto.sql`) e pôr a senha no `.env` do servidor | 6 | Medicinal | Aguardando |
| Desligar o acesso aberto e exigir login antes de divulgar o app | 9 | Claude e Medicinal | Aguardando |
| Dissídio na folha: aplicar como aumento (app) ou como no Power BI (ver `motor-do-plano.md`) | 5 | Medicinal (Ricardo) | Decidido em 04/12: aumento a partir de maio |
| Detalhamento da folha de jan a out/2026 (Michele), para o Ricardo planejar a folha de 2027 | 5 e 7 | Medicinal (Michele) | Pedido em 04/12 |
| Rodar `banco/8-premissa-conta.sql` no SQL Editor depois de aprovar o PR da etapa 5 | 5 | Medicinal | Aguardando |
