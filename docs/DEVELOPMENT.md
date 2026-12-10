# Guia de desenvolvimento

## Requisitos

| Ferramenta | Versão | Para quê |
| --- | --- | --- |
| Git | qualquer recente | Versionamento |
| Node.js | 20 ou superior (CI usa 22) | Rodar os testes |
| Python | 3.x | Servidor estático local (`npm start`) |
| Um navegador moderno | Chrome, Firefox ou Safari atuais | Rodar o app |
| GitHub CLI (`gh`) | opcional | Criar repositório, publicar, ver Actions |

Não há `npm install`: o projeto não possui dependências.

## Executando

```bash
npm start     # http://localhost:8080
npm test      # testes unitários
```

> [!IMPORTANT]
> O app usa ES Modules (`<script type="module">`), que **não funcionam abrindo o arquivo com `file://`**. Sempre use um servidor local.

Qualquer servidor estático serve, por exemplo `npx serve` ou a extensão Live Server do VS Code.

## Estrutura

Veja [ARCHITECTURE.md](ARCHITECTURE.md). Resumo: lógica de negócio em `src/finance.js` e `src/products.js`; rede em `src/api.js`; gráficos em `src/charts.js`; orquestração em `src/main.js`.

## Testes

- Framework: `node:test` e `node:assert/strict`, nativos do Node.
- Arquivos em `tests/*.test.js`, um por módulo testável.
- O que é testado: juros compostos, tabela do IR, frequência de aportes, rendimento mensal, séries das torres, produtos, formatação pt-BR e um exemplo completo de regressão.
- O que **não** é testado automaticamente: interface, gráficos e chamadas de rede.

Ao alterar cálculo financeiro, **escreva ou ajuste um teste primeiro**. Ao alterar o exemplo documentado, atualize também o README e [FINANCIAL_MODEL.md](FINANCIAL_MODEL.md).

## Integração contínua

`.github/workflows/ci.yml` roda `npm test` (Node 22) a cada push na `main` e em todo pull request.

## Publicação

O workflow `.github/workflows/pages.yml` publica o site estático no **GitHub Pages** a cada push na `main`.

Ativação (uma vez):

```bash
gh api -X POST repos/Lucas-Eduardo-Karvat/investment-returns-dashboard/pages -f build_type=workflow
```

Ou pelo site: *Settings → Pages → Build and deployment → Source: GitHub Actions*.

O endereço será `https://lucas-eduardo-karvat.github.io/investment-returns-dashboard/`.

## Convenções

### Código

- JavaScript moderno (ES2022), módulos ES, `const` por padrão.
- Nomes de funções e variáveis em **inglês**; textos da interface e documentação em **português**.
- Funções de domínio puras, sem acesso a DOM ou rede.
- Estilo definido em `.editorconfig`: UTF-8, LF, 2 espaços, nova linha no fim do arquivo.

### Commits

Padrão **[Conventional Commits](https://www.conventionalcommits.org/pt-br/)**:

```text
<tipo>(<escopo opcional>): <descrição no imperativo, minúscula, sem ponto>
```

| Tipo | Uso |
| --- | --- |
| `feat` | Funcionalidade nova |
| `fix` | Correção de bug |
| `docs` | Somente documentação |
| `style` | Estilo visual ou formatação sem mudar lógica |
| `refactor` | Reestruturação sem mudar comportamento |
| `test` | Testes |
| `chore` | Manutenção, metadados |
| `ci` | Workflows e automações |

Escopos usados: `core`, `ui`, `charts`, `api`, `products`, `app`.

Exemplos reais deste repositório:

```text
feat(core): support monthly and annual contribution frequency
fix(api): bypass conditional requests and fall back across Selic series so Banco Central rates load
```

### Versionamento

[SemVer](https://semver.org/lang/pt-BR/): `MAJOR.MINOR.PATCH`. O histórico fica em [CHANGELOG.md](../CHANGELOG.md), no formato [Keep a Changelog](https://keepachangelog.com/pt-BR/).

### Branches

Trabalho em `main` por enquanto. Para contribuições, use branches `feat/...`, `fix/...` ou `docs/...` e abra um pull request.

## Como adicionar um produto financeiro

1. Em `src/products.js`, acrescente um objeto em `buildProducts()` com `id`, `name`, `annualRate` e `tax` (`none`, `regressive` ou `flat15`).
2. Atualize `tests/products.test.js` (o teste que conta os produtos).
3. Documente a regra em [FINANCIAL_MODEL.md](FINANCIAL_MODEL.md#produtos-e-taxas) e no README.
4. A paleta de cores dos gráficos (`PALETTE` em `src/charts.js`) tem 6 cores; amplie-a se passar disso.

## Como adicionar um gráfico

1. Adicione o `<canvas id="chart-...">` em `index.html`, dentro de um `.card`.
2. Crie o gráfico em `createCharts()` e preencha os dados em `updateCharts()` (`src/charts.js`).
3. Inclua-o em `applyTheme()` para respeitar tema claro e escuro.

## Solução de problemas

| Sintoma | Causa provável | Solução |
| --- | --- | --- |
| Página em branco ao abrir o arquivo | Uso de `file://` | Use `npm start` |
| Gráficos não aparecem | CDN do Chart.js inacessível | Verifique a internet; abra o console do navegador |
| "taxas padrão (offline)" | Falha na API do BCB ou bloqueio de rede | Veja [DATA_SOURCES.md](DATA_SOURCES.md#tratamento-de-falhas) |
| Busca de ticker falha | Ticker inválido ou limite do serviço | Informe a taxa manualmente |
| `npm test` não acha testes | Versão antiga do Node | Use Node 20+ |
