# Guia de contribuição

Obrigado por querer contribuir! Este guia explica como.

## Antes de começar

- Leia o [README](README.md) e a [arquitetura](docs/ARCHITECTURE.md).
- Siga o [Código de Conduta](CODE_OF_CONDUCT.md).
- Confira o [escopo](README.md#roadmap): Monte Carlo, exportação de relatórios e carteira com vários ativos estão **fora do escopo**.

## Reportando problemas

Abra uma [issue](https://github.com/Lucas-Eduardo-Karvat/investment-returns-dashboard/issues/new/choose) usando o modelo adequado:

- **Bug:** descreva passos para reproduzir, resultado esperado e obtido, navegador e sistema.
- **Sugestão:** explique o problema que a ideia resolve.
- **Erro de cálculo:** informe os valores de entrada e o resultado que você esperava, com a fonte da regra.

> [!WARNING]
> Vulnerabilidades de segurança **não** devem ir em issues públicas. Veja [SECURITY.md](SECURITY.md).

## Enviando código

1. Faça um *fork* e crie uma branch a partir da `main`:
   ```bash
   git checkout -b feat/nome-curto
   ```
2. Rode o projeto e os testes:
   ```bash
   npm start
   npm test
   ```
3. Faça mudanças pequenas e focadas, com testes para qualquer lógica de cálculo.
4. Escreva commits no padrão [Conventional Commits](docs/DEVELOPMENT.md#commits), por exemplo `fix(core): handle zero months`.
5. Atualize a documentação afetada (README, `docs/` e [CHANGELOG](CHANGELOG.md), na seção *Não lançado*).
6. Abra um pull request preenchendo o modelo. O CI precisa passar.

## Checklist do pull request

- [ ] `npm test` passa.
- [ ] Cálculos novos têm testes.
- [ ] Interface verificada nos temas escuro e claro e em tela pequena.
- [ ] Documentação e changelog atualizados.
- [ ] Sem chaves de API, tokens ou dados pessoais.
- [ ] Commits no padrão Conventional Commits.

## Padrões de código

Resumo (detalhes em [DEVELOPMENT.md](docs/DEVELOPMENT.md#convenções)):

- Código em inglês, interface e documentação em português.
- Lógica financeira em funções puras, sem DOM e sem rede.
- Siga o `.editorconfig`.
- Não adicione dependências sem discutir antes em uma issue.

## Revisão

O mantenedor revisa os pull requests assim que possível. Pode haver pedidos de ajuste. PRs pequenos são revisados mais rápido.
