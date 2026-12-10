# Modelo financeiro

Este documento descreve exatamente o que o simulador calcula, com as fórmulas implementadas em [`src/finance.js`](../src/finance.js) e [`src/products.js`](../src/products.js), e o que **não** é considerado.

## Glossário

| Termo | Significado |
| --- | --- |
| **Selic** | Taxa básica de juros da economia brasileira. |
| **CDI** | Taxa dos empréstimos entre bancos, quase igual à Selic. É a referência de CDB, LCI e LCA. |
| **IPCA** | Índice oficial de inflação. |
| **CDB** | Certificado de Depósito Bancário. Rende um percentual do CDI e paga IR. |
| **LCI/LCA** | Letras de crédito imobiliário/do agronegócio. Isentas de IR para pessoa física. |
| **Tesouro Selic** | Título público que acompanha a Selic. |
| **Tesouro IPCA+** | Título público que paga inflação mais uma taxa fixa. |
| **FII** | Fundo de investimento imobiliário. |
| **a.a. / a.m.** | Ao ano / ao mês. |
| **Bruto / líquido** | Antes / depois do imposto de renda. |
| **Nominal / real** | Sem / com desconto da inflação. |

## Conversão de taxas

O usuário informa uma taxa **anual efetiva**. A taxa mensal equivalente (juros compostos) é:

```text
i_mensal = (1 + i_anual)^(1/12) − 1
```

Exemplo: 12% a.a. equivale a **0,9489% a.m.**, e não 1%. Doze meses a 0,9489% compostos voltam exatamente a 12%.

## Simulação mês a mês

A função `simulate()` avança um mês por vez. Para cada mês `m` de 1 até o prazo:

1. Todo o saldo existente rende `i_mensal`.
2. Se houver aporte devido naquele mês, ele é adicionado **ao final do mês**, ou seja, só começa a render no mês seguinte.
3. É registrado um ponto com: total investido, saldo bruto, imposto devido, saldo líquido, valor real e o **rendimento bruto do mês** (`interest`).

Aportes:

- **Mensal:** devido todo mês.
- **Anual:** devido nos meses 12, 24, 36… (`month % 12 === 0`).
- O **valor inicial** entra no mês 0 e rende desde o primeiro mês.

### Lotes

Cada depósito (inicial ou aporte) é um **lote** com `principal`, `value` (principal mais juros) e `start` (mês de entrada). Os lotes existem porque o imposto depende do tempo que **cada** aporte ficou aplicado.

## Imposto de renda

Três modos, definidos por produto:

| Modo | Regra |
| --- | --- |
| `none` | Sem imposto (Poupança, LCI/LCA). |
| `regressive` | Tabela regressiva do IR sobre renda fixa, por lote. |
| `flat15` | 15% sobre o ganho, usado para Ações/FIIs como simplificação. |

**Tabela regressiva** (`irRate`), pelo tempo de cada lote:

| Prazo do lote | Alíquota |
| --- | --- |
| até 180 dias | 22,5% |
| 181 a 360 dias | 20% |
| 361 a 720 dias | 17,5% |
| acima de 720 dias | 15% |

O número de dias de um lote é `(mês atual − mês de entrada) × 30`. O imposto de cada ponto da simulação é calculado **como se o investidor resgatasse tudo naquele mês**:

```text
imposto = Σ por lote  max(0, valor_do_lote − principal) × alíquota(dias do lote)
líquido = bruto − imposto
```

Por isso, no gráfico de patrimônio, o valor líquido dá pequenos "saltos" quando lotes mudam de faixa.

## Inflação e valor real

Com inflação anual `π`, a inflação mensal é `π_m = (1 + π)^(1/12) − 1` e:

```text
valor_real(m) = líquido(m) / (1 + π_m)^m
```

O resultado está em **reais de hoje**, ou seja, mostra o poder de compra.

## Indicadores do resumo

| Indicador | Fórmula |
| --- | --- |
| Total investido | inicial + soma dos aportes |
| Lucro bruto | bruto − investido |
| Lucro líquido | líquido − investido |
| Rentabilidade | lucro líquido ÷ total investido |
| Taxa mensal equivalente | `(1 + i_anual)^(1/12) − 1` da taxa digitada |
| Rendimento do 1º mês | juros brutos do mês 1 |
| Rendimento do último mês | juros brutos do último mês |
| Rendimento médio mensal | lucro bruto ÷ número de meses |

> [!NOTE]
> O "rendimento mensal" é **bruto** (antes do IR), pois o imposto só incide no resgate.

## Séries dos gráficos

- **Torres por período** (`towerSeries`): para janelas de até 24 meses, uma torre por mês; acima disso, uma por ano. Cada torre mostra aportes acumulados e juros acumulados (brutos), e guarda o rendimento do período (soma dos `interest` dos meses abrangidos).
- **Comparação e valor final**: o mesmo `simulate()` para os seis produtos, com os mesmos aportes e prazo.

## Produtos e taxas

Calculadas em `buildProducts(rates)` a partir de Selic, CDI e IPCA (anuais):

| Produto | Taxa anual bruta | Tributação |
| --- | --- | --- |
| Poupança | Se Selic > 8,5%: `1,005^12 − 1` (≈ 6,17%). Caso contrário: 70% da Selic. | `none` |
| CDB | 100% do CDI (ajustável no código: `cdbPct`) | `regressive` |
| LCI/LCA | 90% do CDI (`lciPct`) | `none` |
| Tesouro Selic | Selic − 0,2 p.p. (aproxima a taxa de custódia) | `regressive` |
| Tesouro IPCA+ | `(1 + IPCA) × (1 + 6%) − 1` (`ipcaSpread`) | `regressive` |
| Ações / FIIs | 12% a.a. por padrão, ou o retorno anualizado do ticker buscado | `flat15` |

Ao selecionar um produto, a taxa sugerida vai para o campo de taxa e pode ser editada. A taxa digitada vale só para o produto selecionado; os demais usam suas taxas sugeridas.

## Exemplo completo

Entrada: inicial R$ 10.000, aporte mensal R$ 1.000, 10 anos, 12% a.a., IR regressivo, inflação 4,5% a.a.

| Resultado | Valor |
| --- | --- |
| Taxa mensal | 0,9489% |
| Total investido | R$ 130.000 |
| Bruto final | R$ 252.988,52 |
| IR | R$ 18.549,13 |
| Líquido final | R$ 234.439,40 |
| Valor real | R$ 150.962,02 |
| Rendimento no 1º mês | R$ 94,89 (= 10.000 × 0,9489%) |
| Rendimento no 120º mês | R$ 2.368,59 |

Este exemplo é verificado pelo teste *documented example* em `tests/finance.test.js`.

## Limitações e premissas

O modelo é **educacional** e simplifica a realidade:

- **Taxas constantes.** Selic, CDI e IPCA são tratados como fixos durante todo o prazo. Na prática eles variam.
- **Inflação constante** durante o prazo.
- **Sem IOF** (aplicável a resgates nos primeiros 30 dias).
- **Sem come-cotas**, taxas de administração ou de performance (relevantes em fundos).
- **Poupança** sem a TR e sem o aniversário de depósito.
- **Tesouro Direto** sem a taxa de custódia da B3 (0,20% a.a. sobre o valor) além da aproximação de 0,2 p.p. no Tesouro Selic, sem marcação a mercado e sem cupons semestrais.
- **Ações e FIIs**: 15% flat sobre o ganho é uma simplificação. Na realidade há isenção de vendas até R$ 20 mil por mês em ações, alíquotas diferentes para operações *day trade*, e rendimentos de FIIs isentos para pessoa física. Dividendos e variação de preço não são modelados separadamente.
- **Retorno de ticker** é calculado sobre os últimos 2 anos e **não prevê o futuro**.
- **Arredondamento:** os cálculos usam ponto flutuante; a interface mostra reais inteiros nos totais.
- **Dias:** um mês tem 30 dias para fins de faixa do IR.

Para decisões reais de investimento, consulte um profissional certificado.
