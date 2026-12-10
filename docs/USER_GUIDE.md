# Guia do usuário

Como usar o simulador e interpretar cada resultado.

## 1. Aportes

| Campo | O que informar |
| --- | --- |
| **Valor inicial** | Quanto você já tem para investir hoje. Pode ser 0. Digite só números: o ponto de milhar aparece sozinho (`10000` vira `10.000`). |
| **Valor do aporte** | Quanto você vai colocar de novo periodicamente. |
| **Mensal / Anual** | Define a frequência do aporte. No modo anual, o valor entra uma vez a cada 12 meses. |
| **Prazo** | Quantos anos o dinheiro ficará investido, de 1 a 50. Use o campo ou o slider. |

## 2. Investimento

- **Produto:** escolha entre Poupança, CDB, LCI/LCA, Tesouro Selic, Tesouro IPCA+ e Ações/FIIs. Ao escolher, a taxa sugerida é preenchida.
- **Taxa bruta anual:** pode ser editada. Use vírgula para decimais (`12,5`). Logo abaixo aparece a **taxa mensal equivalente**.
- **Ticker (B3):** aparece em Ações/FIIs. Digite, por exemplo, `PETR4` ou `HGLG11` e clique em **Buscar** para usar o retorno anualizado dos últimos 2 anos como taxa. Isso é histórico e **não** garante o futuro.

## 3. Cenário

- **Inflação esperada:** usada para calcular o valor real. Vem preenchida com o IPCA de 12 meses quando a API do Banco Central responde. Pode ser editada.

## Resultado

| Indicador | Significado |
| --- | --- |
| **Valor final líquido** | Quanto você teria ao fim do prazo, já descontado o imposto de renda. |
| **Total investido** | Soma do que você colocou do próprio bolso. |
| **Lucro líquido** | Valor final líquido menos total investido. |
| **Rentabilidade** | Lucro líquido dividido pelo total investido. |
| **Valor real** | O valor final expresso em reais de hoje, descontando a inflação. É o poder de compra. |
| **Taxa mensal equivalente** | A taxa anual convertida para mês por juros compostos. |
| **Rendimento no 1º mês** | Juros brutos ganhos no primeiro mês. |
| **Rendimento no último mês** | Juros brutos ganhos no último mês, com a média mensal embaixo. |

> [!TIP]
> Compare o valor final com o valor real: a diferença mostra o quanto da "riqueza" é só inflação.

## Gráficos

1. **Evolução do patrimônio.** A linha cheia é seu patrimônio líquido, a tracejada é o que você investiu. O espaço entre elas é o lucro.
2. **Evolução por período (torres).** Cada torre mostra os aportes (roxo) e os juros (verde) acumulados. O número acima é o total, e o número **embaixo** é o **rendimento daquele período**.
   - Use o filtro (6 meses, 1 ano, 2 anos, 5 anos, 10 anos, Tudo) para mudar o recorte.
   - Até 2 anos, cada torre é um mês; acima disso, cada torre é um ano.
   - Passe o mouse para ver os detalhes.
3. **Comparação ao longo do tempo.** Todos os produtos com os mesmos aportes e prazo. O produto selecionado tem a linha mais grossa.
4. **Valor final por investimento.** O mesmo, em barras, para o fim do prazo. O destacado é o selecionado.
5. **Composição do resultado.** Quanto do valor final é dinheiro seu, lucro e imposto.
6. **Nominal vs. real.** O valor líquido contra o poder de compra. A distância entre as linhas cresce com a inflação e com o tempo.

## Tema

O botão no canto superior direito alterna entre tema escuro e claro. A escolha fica salva no navegador.

## Dúvidas comuns

**Por que o rendimento mensal aumenta todo mês?**
Porque os juros incidem sobre um saldo que cresce (juros compostos) e, com aportes, ainda recebe dinheiro novo.

**Por que o valor líquido tem pequenos saltos?**
Quando um aporte completa 180, 360 ou 720 dias, a alíquota do IR cai e o líquido sobe.

**O app mostra "taxas padrão (offline)". E agora?**
Não foi possível consultar o Banco Central. Os cálculos funcionam com taxas padrão; você pode ajustar a taxa manualmente.

**Posso usar isso para decidir onde investir?**
Use como apoio para entender ordens de grandeza. As premissas são simplificadas ([lista completa](FINANCIAL_MODEL.md#limitações-e-premissas)) e a ferramenta não é recomendação de investimento.
