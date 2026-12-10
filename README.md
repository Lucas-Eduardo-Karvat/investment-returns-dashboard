# Rentabilidade — Investment Returns Dashboard

Simulador web de rentabilidade de investimentos, com gráficos que se atualizam em tempo real enquanto você digita.

*EN: a minimalist web app that simulates investment returns with smooth, real-time charts (Brazilian market: Selic, CDI, IPCA, CDB, Tesouro).*

**Demo:** https://lucas-eduardo-karvat.github.io/investment-returns-dashboard/

## Funcionalidades

- Valor inicial, aporte mensal, prazo e taxa, com campos e sliders sincronizados.
- Resumo: valor final líquido, total investido, lucro, rentabilidade e valor real.
- Resumo de rendimento mensal: taxa equivalente ao mês, rendimento no 1º e no último mês e média mensal.
- Gráficos animados: patrimônio vs. investido; torres por período (mês a mês, com o rendimento embaixo de cada torre e filtro de 6 meses a 10 anos); comparação entre investimentos; valor final por produto; composição (rosca); nominal vs. real.
- Aporte mensal ou anual, com campos formatados em reais (1.000).
- Produtos: Poupança, CDB, LCI/LCA, Tesouro Selic, Tesouro IPCA+ e Ações/FIIs.
- Imposto de renda regressivo calculado por aporte.
- Taxas reais (Selic, CDI e IPCA) pela API do Banco Central; retorno de tickers da B3 via [brapi](https://brapi.dev).
- Tema escuro e claro.

## Como rodar

```bash
git clone https://github.com/Lucas-Eduardo-Karvat/investment-returns-dashboard.git
cd investment-returns-dashboard
npm start        # http://localhost:8080
npm test         # testes dos cálculos financeiros
```

Sem build: HTML, CSS e JavaScript (ES modules) com [Chart.js](https://www.chartjs.org/).

## Estrutura

| Caminho | Conteúdo |
| --- | --- |
| `src/finance.js` | Cálculos puros: juros compostos, IR, inflação |
| `src/products.js` | Regras de cada produto financeiro |
| `src/api.js` | Banco Central e brapi |
| `src/charts.js` | Configuração e animação dos gráficos |
| `src/main.js` | Ligação entre interface e cálculos |
| `tests/` | Testes com `node:test` |

## Premissas e avisos

- Aportes no fim de cada mês; taxas convertidas pela equivalência composta.
- Ações/FIIs usam 15% flat sobre o ganho, uma simplificação.
- Rentabilidade passada não garante resultado futuro. Ferramenta educacional, **não é recomendação de investimento**.

## Licença

[MIT](LICENSE)
