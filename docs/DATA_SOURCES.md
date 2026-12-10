# Fontes de dados

O app consulta duas APIs públicas, diretamente do navegador. Nenhuma exige chave de API.

## Banco Central do Brasil (SGS)

Sistema Gerenciador de Séries Temporais: <https://dadosabertos.bcb.gov.br/>

Formato da requisição:

```text
GET https://api.bcb.gov.br/dados/serie/bcdata.sgs.{SERIE}/dados/ultimos/1?formato=json
```

Resposta: `[{ "data": "10/12/2026", "valor": "13.65" }]`. O valor vem em porcentagem e como texto; o código divide por 100.

| Taxa | Série SGS | Observação |
| --- | --- | --- |
| Selic | **1178** (fallback: **432**) | 1178 = Selic anualizada; 432 = meta definida pelo Copom |
| CDI | **4389** | CDI anualizado |
| IPCA | **13522** | IPCA acumulado em 12 meses; também alimenta o campo de inflação |

### Tratamento de falhas

- Requisições com `AbortSignal.timeout(8000)`.
- `cache: 'no-store'`. O gateway do BCB pode responder **HTTP 304 com corpo vazio** a requisições condicionais (visto na série 432). Como o código só aceita respostas `2xx` com JSON, forçar a requisição sem cache evita o erro.
- Cada taxa é buscada de forma independente (`Promise.allSettled`). Se uma falha, as demais continuam valendo e a falha usa o valor padrão.
- O selo no topo mostra o que foi carregado: as três taxas, "(parcial)" ou "taxas padrão (offline)".

Valores padrão (`DEFAULT_RATES` em `products.js`): Selic 13,65%, CDI 13,55%, IPCA 4,63%. Convém revisá-los de tempos em tempos.

### CORS

A API do BCB responde com `access-control-allow-origin: *`, então o navegador pode consultá-la diretamente, inclusive a partir do GitHub Pages.

## brapi (B3)

<https://brapi.dev>

Usada para o campo **Ticker** (Ações / FIIs):

```text
GET https://brapi.dev/api/quote/{TICKER}?range=2y&interval=1mo
```

O app pega o primeiro e o último fechamento mensais e calcula o retorno anualizado:

```text
retorno_anual = (fechamento_final / fechamento_inicial)^(1 / anos) − 1
```

Limitações:

- É um retorno **passado** e só de preço (não inclui dividendos). Não prevê o futuro.
- O serviço pode exigir token ou limitar o uso conforme o plano. Se a busca falhar, a tela pede para informar a taxa manualmente.
- Retornos negativos são tratados como 0% para a taxa sugerida.

## Privacidade

- O app **não coleta nem envia** os valores digitados. Os cálculos são locais.
- As requisições às APIs contêm apenas a série ou o ticker consultado.
- O navegador guarda somente a preferência de tema (`localStorage`, chave `theme`).
- A fonte Inter é carregada do Google Fonts e o Chart.js do jsDelivr, o que expõe seu IP a esses serviços como em qualquer site que os use.
