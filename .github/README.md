# apl-consulting.com

Site estático em francês, português e inglês, publicado pelo GitHub Pages a partir da branch `main`.

**Fazer merge para `main` publica o site.** Todo o trabalho fica na branch `apl-v2` até haver autorização.

## Organização

| Caminho | Conteúdo |
| --- | --- |
| `_src/site.json` | Domínio, email, idiomas e endereços das páginas |
| `_src/content/fr.json`, `pt.json`, `en.json` | Todos os textos, com a mesma estrutura nas três línguas |
| `_src/content/legal-data.json` | Dados legais. `null` significa por confirmar |
| `_src/content/projects/` | Projetos reais, um ficheiro por projeto |
| `_src/templates.mjs` | Estrutura HTML das páginas |
| `_src/desenhos.mjs` | Desenhos técnicos em SVG, calculados a partir de medidas |
| `assets/desenhos.js` | Movimento dos desenhos |
| `_src/build.mjs` | Gerador, sem dependências |
| `_src/tests/browser.py` | Validação num Chrome real |
| `assets/` | CSS, JavaScript, tipo de letra e imagens |
| `logo-apl-branco.png` | Logótipo original, intocado |

As páginas HTML, `404.html`, `robots.txt` e `sitemap.xml` são geradas. Não as editar à mão.
O GitHub Pages não publica pastas começadas por `_`, por isso `_src/` não fica no site.

## Enquadramento

O site é uma apresentação de competências e projetos: não oferece serviços nem usa dados de registo. A lista `forbidden` em `_src/site.json` faz falhar
a geração se voltarem aos textos termos incompatíveis com esse enquadramento.

O editor é identificado em `_src/content/legal-data.json`, segundo o artigo 1-1 da lei n.º 2004-575 (LCEN):

- `identified`: publica nome, morada e telefone.
- `anonymous`: regime dos editores não profissionais (1-1, II). Basta o alojamento, desde que a identidade real tenha sido comunicada ao GitHub (`hostInformed`). O nome pode ser mostrado por opção.

## Alterar o site

```
node _src/build.mjs              # gera as páginas
node _src/build.mjs --check      # confirma que estão atualizadas
python3 -m http.server 8000      # pré-visualização em http://localhost:8000
```

Os textos escrevem-se com apóstrofo simples. O gerador converte-o em tipográfico e trata os espaços do francês.
Travessões e emojis fazem falhar a geração.

## Cruz de Malta

Geometria e movimento em `_src/desenhos.mjs` e `assets/desenhos.js`. Uma volta da manivela dá 60° de cruz, com 120° de acionamento e 240° de repouso.
Em contacto, o rolete rola sem deslizar na face da ranhura que empurra a cruz (hipótese: carga resistente constante). Fora de contacto acompanha a manivela.
`node _src/tests/mecanismo.mjs` confirma tudo isto.
Botão, clique, toque e teclado chamam a mesma função `passo()`, com um ciclo em curso e no máximo outro em espera.

## Adicionar um projeto

Sem projetos publicados não existe página, ligação no menu nem entrada no sitemap. Ver `_src/content/projects/README.md`.

## Antes de publicar

1. Preencher `_src/content/legal-data.json`. O repositório é público: dados pessoais só com autorização (`personalDataAuthorized`).
   `retention` descreve a prática real de conservação das mensagens, e `mailProvider` o fornecedor confirmado na configuração atual. Usar `false` nas linhas a não mostrar.
2. `node _src/build.mjs --release` não pode dar erros.
3. `python3 _src/tests/browser.py --axe caminho/axe.min.js` tem de passar.
4. Confirmar no domínio real o `robots.txt`, o HTML servido e o email, porque pode existir um serviço intermédio que os altere.
5. Obter autorização expressa para o merge.

`CNAME`, DNS e serviços de email não fazem parte deste processo e não devem ser alterados.
O tipo de letra Hubot Sans tem licença SIL OFL 1.1 com nome reservado (`assets/hubot-sans-OFL.txt`): usar o ficheiro tal como é distribuído.
