# Changelog

Todas as mudanças relevantes deste projeto são registradas aqui.

O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o projeto adota [Versionamento Semântico](https://semver.org/lang/pt-BR/).

## [Não lançado]

### Adicionado
- Documentação completa: README, guia do usuário, arquitetura, modelo financeiro, fontes de dados, guia de desenvolvimento, contribuição, código de conduta e política de segurança.
- Modelos de issue e pull request e atualização automática das GitHub Actions (Dependabot).
- Teste de regressão do exemplo numérico documentado.

## [0.1.0] - 2026-12-10

Primeira versão.

### Adicionado
- Simulação de juros compostos mês a mês com aporte **mensal ou anual**.
- Imposto de renda regressivo calculado por lote de aporte, além dos modos isento e 15% fixo.
- Valor real descontando a inflação.
- Produtos: Poupança, CDB, LCI/LCA, Tesouro Selic, Tesouro IPCA+ e Ações/FIIs.
- Taxas de Selic, CDI e IPCA do Banco Central e retorno anualizado de tickers da B3 (brapi).
- Taxa mensal equivalente e rendimento mensal (1º mês, último mês e média).
- Gráficos animados: evolução do patrimônio, torres por período com rendimento embaixo de cada torre e filtro de tempo, comparação de produtos, valor final por produto, composição do resultado e nominal vs. real.
- Campos de valor com separador de milhar (`1.000`) e leitura de decimais com vírgula.
- Tema escuro e claro, layout responsivo, header com navegação e footer.
- Testes unitários com `node:test` e CI no GitHub Actions.
- Workflow de publicação no GitHub Pages.

### Corrigido
- Carregamento das taxas do Banco Central: a série da Selic respondia HTTP 304 sem corpo e fazia o app marcar tudo como offline. Agora há `fallback` entre séries e a requisição ignora o cache.

[Não lançado]: https://github.com/Lucas-Eduardo-Karvat/investment-returns-dashboard/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/Lucas-Eduardo-Karvat/investment-returns-dashboard/releases/tag/v0.1.0
