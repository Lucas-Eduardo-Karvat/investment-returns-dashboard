# Rentabilidade — Simulador de Investimentos

[![CI](https://github.com/Lucas-Eduardo-Karvat/investment-returns-dashboard/actions/workflows/ci.yml/badge.svg)](https://github.com/Lucas-Eduardo-Karvat/investment-returns-dashboard/actions/workflows/ci.yml)
[![Licença: MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-green.svg)](LICENSE)
![Sem build](https://img.shields.io/badge/build-nenhum-blue)
![JavaScript ES Modules](https://img.shields.io/badge/JavaScript-ES%20Modules-f7df1e)
![Chart.js](https://img.shields.io/badge/Chart.js-4.4-ff6384)

Aplicação web que simula a rentabilidade de dinheiro investido e mostra o resultado em gráficos animados que se atualizam em tempo real enquanto você digita. Foi pensada para o mercado brasileiro: usa Selic, CDI e IPCA do Banco Central e calcula o imposto de renda regressivo.

*EN: a minimalist web app that simulates investment returns with smooth, real-time charts for the Brazilian market (Selic, CDI, IPCA, CDB, LCI/LCA, Tesouro Direto, stocks and REITs).*

**Demo:** https://lucas-eduardo-karvat.github.io/investment-returns-dashboard/ *(disponível depois que o GitHub Pages for ativado, veja [Publicação](docs/DEVELOPMENT.md#publicação))*

> [!NOTE]
> Ferramenta **educacional**. Os resultados são projeções baseadas em premissas simplificadas e **não são recomendação de investimento**. Veja as [limitações](docs/FINANCIAL_MODEL.md#limitações-e-premissas).

## Sumário

- [Visão geral](#visão-geral)
- [Funcionalidades](#funcionalidades)
- [Como usar](#como-usar)
- [Como rodar localmente](#como-rodar-localmente)
- [Como funciona](#como-funciona)
- [Tecnologias e ferramentas](#tecnologias-e-ferramentas)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Documentação](#documentação)
- [Roadmap](#roadmap)
- [Contribuindo](#contribuindo)
- [Créditos](#créditos)
- [Licença](#licença)

## Visão geral

Quem investe costuma ter perguntas simples: *quanto isso vira em 10 anos? Quanto rende por mês? Vale mais a pena um CDB ou um Tesouro? Quanto a inflação e o imposto comem?* Planilhas respondem, mas escondem o raciocínio e dão pouco retorno visual.

Este projeto responde essas perguntas na hora. Você informa valor inicial, aporte, prazo e produto, e a tela mostra:

- o **valor final líquido** de imposto e o **valor real** (descontada a inflação);
- o **rendimento mensal**, tanto a taxa equivalente quanto o valor em reais no primeiro e no último mês;
- **gráficos** que comparam produtos, mostram a evolução mês a mês e a composição do resultado.

Princípios do projeto:

| Princípio | Como se aplica |
| --- | --- |
| **Simplicidade** | HTML, CSS e JavaScript puros, sem etapa de build e sem framework. Abre direto no navegador. |
| **Cálculo testável** | A lógica financeira fica em funções puras, separadas da interface, e coberta por testes automatizados. |
| **Resiliência** | Se a API do Banco Central ou da brapi falhar, o app continua funcionando com taxas padrão. |
| **Transparência** | Premissas e limitações do modelo estão documentadas em [FINANCIAL_MODEL.md](docs/FINANCIAL_MODEL.md). |

## Funcionalidades

**Parâmetros**
- Valor inicial e aporte, com campos formatados em reais (`1.000`, `10.000`).
- Aporte **mensal ou anual**.
- Prazo de 1 a 50 anos (campo e slider sincronizados).
- Taxa bruta anual editável, com a **taxa mensal equivalente** exibida ao lado.
- Inflação esperada, preenchida automaticamente com o IPCA de 12 meses.

**Produtos comparados**

| Produto | Regra de tributação |
| --- | --- |
| Poupança | Isenta |
| CDB (100% do CDI) | IR regressivo |
| LCI/LCA (90% do CDI) | Isenta |
| Tesouro Selic | IR regressivo |
| Tesouro IPCA+ | IR regressivo |
| Ações / FIIs | 15% sobre o ganho (simplificação) |

**Resultados**
- Valor final líquido, total investido, lucro líquido, rentabilidade e valor real.
- Taxa mensal, rendimento do 1º mês, do último mês e média mensal.

**Gráficos** (todos animados)
1. Evolução do patrimônio contra o total investido.
2. Torres por período: aportes e juros acumulados, com o rendimento embaixo de cada torre, filtro de 6 meses a 10 anos e animação de subida.
3. Comparação de todos os produtos ao longo do tempo.
4. Valor final por investimento.
5. Composição do resultado (investido, lucro, imposto).
6. Nominal vs. real.

**Outros**
- Tema escuro e claro, com preferência salva no navegador.
- Layout responsivo (desktop e celular).
- Taxas reais do Banco Central e retorno de tickers da B3 (brapi).

## Como usar

Há um passo a passo com explicação de cada campo e gráfico no [Guia do usuário](docs/USER_GUIDE.md).

## Como rodar localmente

Pré-requisitos: **Git**, **Python 3** (servidor estático) e **Node.js 20+** (somente para os testes).

```bash
git clone https://github.com/Lucas-Eduardo-Karvat/investment-returns-dashboard.git
cd investment-returns-dashboard

npm start        # abre o servidor em http://localhost:8080
npm test         # roda os testes dos cálculos
```

Não há dependências para instalar: o Chart.js é carregado por CDN. Detalhes em [DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Como funciona

```mermaid
flowchart LR
    U[Usuário] -->|digita| UI[Interface<br/>index.html + main.js]
    UI --> F[finance.js<br/>cálculo puro]
    UI --> P[products.js<br/>regras dos produtos]
    UI --> C[charts.js<br/>Chart.js]
    API[api.js] -->|Selic, CDI, IPCA| BCB[(Banco Central)]
    API -->|retorno de ticker| BR[(brapi)]
    UI --> API
    F --> C
```

Resumo do fluxo: a cada alteração de campo a interface lê os valores, chama a simulação mês a mês (`finance.js`) para o produto escolhido e para os demais produtos, e atualiza os gráficos existentes no lugar, o que gera a animação suave. A explicação completa está em [ARCHITECTURE.md](docs/ARCHITECTURE.md) e as fórmulas em [FINANCIAL_MODEL.md](docs/FINANCIAL_MODEL.md).

**Exemplo:** R$ 10.000 iniciais, R$ 1.000 por mês, 10 anos, 12% a.a. bruto, IR regressivo e inflação de 4,5% a.a.

| Resultado | Valor |
| --- | --- |
| Total investido | R$ 130.000 |
| Valor bruto final | R$ 252.989 |
| Imposto de renda | R$ 18.549 |
| **Valor líquido final** | **R$ 234.439** |
| Lucro líquido | R$ 104.439 (80,3% sobre o investido) |
| Valor real (em R$ de hoje) | R$ 150.962 |
| Rendimento no 1º mês | R$ 94,89 (taxa de 0,9489% a.m.) |
| Rendimento no 120º mês | R$ 2.368,59 |

Esses números são reproduzidos pelos testes e podem ser conferidos rodando o código.

## Tecnologias e ferramentas

| Categoria | Ferramenta | Uso |
| --- | --- | --- |
| Linguagem | JavaScript (ES Modules) | Lógica, interface e testes |
| Marcação e estilo | HTML5, CSS3 | Estrutura, temas com variáveis CSS, layout com Grid/Flexbox |
| Gráficos | [Chart.js 4.4](https://www.chartjs.org/) | Linhas, barras empilhadas, rosca e plugin próprio de rótulos |
| Fonte | [Inter](https://rsms.me/inter/) (Google Fonts) | Tipografia |
| Dados | [API SGS do Banco Central](https://dadosabertos.bcb.gov.br/) | Selic, CDI e IPCA |
| Dados | [brapi](https://brapi.dev) | Cotação e histórico de ativos da B3 |
| Testes | `node:test` e `node:assert` (nativos do Node) | Testes unitários sem dependências |
| Servidor local | `python3 -m http.server` | Servir os arquivos estáticos |
| Versionamento | Git, GitHub, GitHub CLI (`gh`) | Código, repositório e autenticação |
| CI/CD | GitHub Actions, GitHub Pages | Testes automáticos e publicação |
| Padrões | Conventional Commits, EditorConfig, SemVer, Keep a Changelog | Qualidade e histórico |
| Desenvolvimento assistido | **Antigravity** (assistente de IA agêntico do Google DeepMind) | Planejamento, geração e revisão de código, testes e documentação, sempre sob direção e revisão do autor |

## Estrutura do projeto

```text
.
├── index.html                 # Página única
├── styles.css                 # Estilos e temas
├── src/
│   ├── main.js                # Orquestração: eventos, estado, renderização
│   ├── finance.js             # Cálculos puros (juros, IR, inflação, séries)
│   ├── products.js            # Produtos e taxas derivadas de Selic/CDI/IPCA
│   ├── api.js                 # Banco Central e brapi
│   ├── charts.js              # Gráficos e animações (Chart.js)
│   └── format.js              # Formatação e leitura de números pt-BR
├── tests/                     # Testes unitários (node:test)
├── docs/                      # Documentação técnica
├── .github/                   # Workflows, templates de issue e PR
├── CHANGELOG.md
├── CONTRIBUTING.md
├── CODE_OF_CONDUCT.md
├── SECURITY.md
└── LICENSE
```

## Documentação

| Documento | Conteúdo |
| --- | --- |
| [Guia do usuário](docs/USER_GUIDE.md) | Como usar cada campo e interpretar os gráficos |
| [Arquitetura](docs/ARCHITECTURE.md) | Módulos, fluxo de dados, decisões de projeto |
| [Modelo financeiro](docs/FINANCIAL_MODEL.md) | Fórmulas, tributação, premissas e limitações |
| [Fontes de dados](docs/DATA_SOURCES.md) | APIs, séries utilizadas, tratamento de falhas |
| [Desenvolvimento](docs/DEVELOPMENT.md) | Ambiente, testes, CI, publicação, convenções |
| [Contribuindo](CONTRIBUTING.md) | Fluxo de contribuição e padrão de commits |
| [Segurança](SECURITY.md) | Como reportar vulnerabilidades |
| [Changelog](CHANGELOG.md) | Histórico de versões |

## Roadmap

- [ ] Captura de tela e demo online no README.
- [ ] Lint e formatação automática (ESLint e Prettier).
- [ ] Testes de interface ponta a ponta.
- [ ] Projeção de taxas futuras (curva de juros) em vez de taxa constante.
- [ ] Tributação mais fiel para ações e FIIs.
- [ ] Salvar e compartilhar cenários por link.

Fora do escopo por decisão do projeto: simulação de Monte Carlo, exportação de relatórios e carteira com vários ativos.

## Contribuindo

Contribuições são bem-vindas. Leia o [guia de contribuição](CONTRIBUTING.md) e o [código de conduta](CODE_OF_CONDUCT.md) antes de abrir uma issue ou pull request.

## Créditos

Desenvolvido por **Lucas Eduardo Karvat**, com apoio do **Antigravity**, assistente de IA do Google DeepMind, usado para acelerar a escrita de código, testes e documentação. Decisões de produto, escopo e revisão foram do autor. Dados de mercado: Banco Central do Brasil e brapi.

## Licença

Distribuído sob a licença [MIT](LICENSE).
