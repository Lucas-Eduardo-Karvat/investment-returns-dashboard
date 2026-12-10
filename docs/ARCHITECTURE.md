# Arquitetura

Este documento descreve como o código está organizado, como os dados fluem e por que as principais decisões foram tomadas.

## Visão geral

O projeto é uma **aplicação estática de página única** (SPA simples), sem back-end e sem etapa de build. Todo o processamento acontece no navegador do usuário.

```mermaid
flowchart TD
    subgraph Navegador
        HTML[index.html<br/>estrutura] --- CSS[styles.css<br/>temas e layout]
        MAIN[main.js<br/>estado + eventos + render]
        FIN[finance.js<br/>funções puras]
        PROD[products.js<br/>regras dos produtos]
        API[api.js<br/>rede]
        CH[charts.js<br/>Chart.js]
        FMT[format.js<br/>pt-BR]
    end
    MAIN --> FIN
    MAIN --> PROD
    MAIN --> API
    MAIN --> CH
    MAIN --> FMT
    CH --> FMT
    API --> PROD
    API -->|HTTPS| BCB[(API SGS - Banco Central)]
    API -->|HTTPS| BRAPI[(brapi.dev)]
```

## Camadas e responsabilidades

| Módulo | Camada | Responsabilidade | Depende de DOM/rede? |
| --- | --- | --- | --- |
| `src/finance.js` | Domínio | Simulação mês a mês, IR regressivo, inflação, resumo e séries para os gráficos | Não |
| `src/products.js` | Domínio | Define os produtos e converte Selic/CDI/IPCA em taxa anual de cada um | Não |
| `src/format.js` | Utilitário | Formatação em reais e porcentagem, leitura de números pt-BR, máscara de milhar, animação numérica | Parcialmente (`bindCurrencyInput`, `animateNumber`) |
| `src/api.js` | Infraestrutura | Busca de taxas e retorno de tickers, com *timeout* e *fallback* | Rede |
| `src/charts.js` | Apresentação | Criação e atualização dos gráficos, plugin de rótulos, animações | DOM e Chart.js |
| `src/main.js` | Aplicação | Estado, eventos, filtros e ciclo de renderização | DOM |

A regra central: **a lógica financeira não conhece a interface**. Por isso `finance.js`, `products.js` e a parte pura de `format.js` são testados com `node:test` sem navegador.

## Fluxo de dados

```mermaid
sequenceDiagram
    participant U as Usuário
    participant M as main.js
    participant F as finance.js
    participant C as charts.js
    U->>M: altera um campo
    M->>M: schedule() agrupa em um requestAnimationFrame
    M->>M: render() lê campos e estado
    M->>F: simulate() para o produto selecionado
    M->>F: simulate() para cada produto (comparação)
    F-->>M: pontos mês a mês
    M->>F: summarize() e towerSeries()
    M->>C: updateCharts(dados)
    C->>C: altera datasets existentes e chama update()
    C-->>U: animação suave
```

1. **Evento.** Qualquer `input` chama `schedule()`, que usa `requestAnimationFrame` para executar no máximo um `render()` por quadro, mesmo que o usuário digite rápido.
2. **Leitura.** `render()` lê valores formatados (`parseCurrency`, `parseDecimal`) e o estado (`productId`, `frequency`, `towerWindow`).
3. **Simulação.** `simulate()` roda para o produto escolhido (com a taxa digitada) e para os seis produtos (com a taxa sugerida de cada um) para alimentar as comparações.
4. **Atualização.** Os gráficos **não são recriados**: seus `datasets` são alterados e `update()` é chamado. É isso que produz a transição suave.
5. **Números.** Os indicadores usam `animateNumber`, que faz a interpolação do valor anterior para o novo com *easing*.

## Carregamento de taxas

Na inicialização o app renderiza imediatamente com taxas padrão (`DEFAULT_RATES`). Em paralelo, `fetchRates()` consulta o Banco Central. Ao concluir, o estado é atualizado e a tela é redesenhada. O selo no topo informa quais taxas vieram da API. Veja [DATA_SOURCES.md](DATA_SOURCES.md).

## Gráficos e animações

- Os gráficos são criados uma vez em `createCharts()` e reutilizados.
- **Torres por período** (`chart-towers`): barras empilhadas de aportes e juros acumulados. O rendimento do período vai no rótulo do eixo X, em segunda linha (`['Mês 3', '+R$ 95']`). Um plugin próprio (`valueLabels`) escreve o total acima de cada torre.
- **Animação de subida:** quando `replay` é verdadeiro (primeira renderização e troca de filtro), os dados são zerados com `update('none')` e depois restaurados com `animation.delay` proporcional ao índice da barra. O rótulo de valor aparece gradualmente conforme a barra sobe. Em atualizações normais (digitação), a animação é curta e sem atraso.
- **Tema:** as cores vêm de variáveis CSS. `applyTheme()` relê essas variáveis e atualiza opções e *datasets*.

## Estado

O estado fica em um objeto simples em `main.js`:

```js
const state = { rates, productId, equity, frequency, towerWindow };
```

Os valores dos campos de texto ficam no próprio DOM e são lidos a cada `render()`. Não há biblioteca de estado porque o fluxo é unidirecional e pequeno.

## Decisões de projeto

| Decisão | Motivo | Alternativa considerada |
| --- | --- | --- |
| JavaScript puro, sem build | Menor barreira para rodar e publicar (GitHub Pages direto do repositório) | React + Vite: mais estrutura, porém mais complexidade para o escopo |
| Chart.js via CDN | Zero dependência instalada, gráficos animados prontos | Gráficos em canvas ou SVG próprios: mais trabalho para o mesmo resultado |
| Cálculo em funções puras | Testável e reutilizável | Cálculo dentro dos handlers de evento |
| Chamadas de API direto do navegador | Sem servidor para manter; o Banco Central e a brapi permitem CORS | Back-end proxy: necessário apenas se alguma fonte bloquear o navegador |
| `fallback` para taxas padrão | App nunca fica inutilizável por falha de rede | Bloquear a tela até a API responder |
| Imposto por lote de aporte | Cada aporte tem seu próprio prazo na tabela regressiva | Alíquota única sobre o total (menos fiel) |
| `node:test` | Nenhuma dependência de desenvolvimento | Jest ou Vitest |

## Limites conhecidos da arquitetura

- Sem *lint* e sem teste de interface automatizado (veja o [roadmap](../README.md#roadmap)).
- O Chart.js depende de CDN. Sem internet, a página abre, mas os gráficos não são desenhados.
- A busca de tickers depende de um serviço de terceiros com limites de uso próprios.
