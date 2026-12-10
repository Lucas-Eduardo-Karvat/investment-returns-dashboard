# Política de segurança

## Versões com suporte

| Versão | Suporte |
| --- | --- |
| 0.1.x | Sim |

## Reportando uma vulnerabilidade

**Não abra uma issue pública.** Use o relato privado do GitHub:

1. Acesse a aba **Security** do [repositório](https://github.com/Lucas-Eduardo-Karvat/investment-returns-dashboard/security).
2. Clique em **Report a vulnerability**.
3. Descreva o problema, como reproduzir e o impacto possível.

Você receberá uma resposta assim que possível. Pedimos que aguarde a correção antes de divulgar publicamente.

## Superfície do projeto

O app é estático e roda no navegador, sem back-end, sem contas e sem banco de dados. Os pontos de atenção são:

- **Dependências externas** carregadas por CDN (Chart.js via jsDelivr e fonte do Google Fonts). Prefira versões fixas e, se possível, [Subresource Integrity](https://developer.mozilla.org/pt-BR/docs/Web/Security/Subresource_Integrity).
- **Dados de APIs de terceiros** (Banco Central e brapi) são tratados como não confiáveis: os valores são convertidos para número antes de uso e nunca inseridos como HTML.
- **Entrada do usuário** (campos numéricos e ticker) é validada e o ticker é codificado com `encodeURIComponent` antes de ir à URL.
- **Segredos:** o projeto não usa chaves de API. Nunca versione tokens ou arquivos `.env`.

## Boas práticas para contribuidores

- Não use `innerHTML` com dados externos.
- Não adicione scripts de terceiros sem discussão.
- Mantenha as GitHub Actions com versões fixas e permissões mínimas.
