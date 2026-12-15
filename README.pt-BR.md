# RB Liquid Glass

[English](./README.md) · [Notas de renderização](./docs/rendering.md) · [Licença](./LICENSE) · [Aviso de mídia e marca](./NOTICE.md)

Um estudo em JavaScript sobre o que faz vidro parecer vidro. As linhas finas atrás do painel se curvam na borda arredondada; o centro continua claro e o texto continua nítido.

![Prévia animada da demo RB Liquid Glass: o controle de intensidade muda como as linhas douradas se curvam ao redor do painel de vidro](./media/demo.webp)

*Prévia animada da demonstração interativa incluída neste repositório.*

Este repositório tem duas partes relacionadas:

- **Demonstração interativa** — WebGL amostra o fundo animado; Canvas 2D avalia o mesmo perfil óptico quando WebGL não está disponível. O controle e o texto são HTML comum, desenhados separadamente do vidro.
- **Componente SVG reutilizável** — [`src/glass.js`](./src/glass.js) exporta um gerador de mapas de deslocamento e um helper de DOM para um efeito de borda mais simples. Ele é separado do renderizador da demo e não reproduz a imagem da demo como substituto direto.

## Como rodar a demo

No GitHub, clique em **Code → Download ZIP**, extraia o ZIP e abra **`index.html`** no navegador.

Mova o controle de intensidade. **Comparar sem vidro** liga e desliga o efeito sem perder o ajuste. Troque entre **PT** e **EN** no cabeçalho.

| Sem vidro | Com vidro |
| :---: | :---: |
| ![Linhas de referência passando atrás do painel sem se curvar](./media/glass-off.webp) | ![Na mesma posição, linhas de referência se curvando ao longo da borda do vidro](./media/glass-on.webp) |

A demo refrata a própria cena, não HTML arbitrário atrás dela. Quando a refração não está disponível, ou o navegador indica transparência reduzida ou contraste aumentado, ela mostra uma superfície mais simples.

Para desenvolvimento local, rode:

```sh
npm run serve
```

Depois abra `http://localhost:8080` no mesmo computador. O script de servidor usa Python 3. É uma prévia local, não uma URL pública de demo.

## Como usar o componente SVG

Copie [`src/glass.js`](./src/glass.js) e [`src/glass.css`](./src/glass.css) para o seu projeto, ou clone este repositório e importe os arquivos de `src/`. Ainda não há um pacote npm publicado.

```html
<link rel="stylesheet" href="./glass.css">

<div id="surface">
  <p>Uma borda de vidro</p>
</div>

<script type="module">
  import { attachGlass } from './glass.js';

  const removeGlass = attachGlass(document.querySelector('#surface'), {
    radius: 28,
    rim: 17,
    strength: 85,
  });

  // Quando a superfície sair da página:
  // removeGlass();
</script>
```

Sirva a página por HTTP ao usar módulos ES.

### `attachGlass(element, options)`

Aplica o efeito de borda a um elemento HTML e retorna uma função de limpeza.

| Opção | Padrão | Descrição |
| --- | ---: | --- |
| `radius` | `28` | Raio dos cantos, em pixels. Deve ser zero ou maior. |
| `rim` | `17` | Largura da borda que refrata, em pixels. Deve ser maior que zero. |
| `strength` | `85` | Escala de deslocamento do SVG. Deve ser zero ou maior. |

O helper observa mudanças de tamanho e regenera os mapas quando o elemento é redimensionado. Chame a função retornada para desconectar o observador e remover camada, filtro, classes e variáveis CSS geradas.

### `makeMaps(width, height, radius, rim, maxResolution)`

Gera os buffers de deslocamento e de máscara alfa usados por `attachGlass`.

- `width` e `height` são as dimensões da superfície, em pixels.
- `radius` é o raio dos cantos.
- `rim` é a largura da borda que refrata.
- `maxResolution` limita o maior lado do mapa gerado e tem padrão `480`.

Retorna `{ width, height, displacement, mask }`, em que `displacement` e `mask` são buffers RGBA `Uint8ClampedArray` nas dimensões retornadas.

## Comportamento e limites

- O componente reutilizável usa filtro SVG sobre o fundo. O suporte dos navegadores a essa combinação varia; teste nos navegadores que o seu projeto suporta.
- O CSS inclui um brilho mais simples quando `backdrop-filter` não está disponível. Esse fallback não simula refração.
- O componente não reproduz o renderizador da demonstração interativa. A demo calcula a própria cena conhecida com WebGL ou Canvas 2D; o componente aplica deslocamento de borda sobre o fundo.
- Texto e controles devem ficar em uma camada separada quando a leitura importa. A demo segue essa estrutura.
- Ainda não há uma matriz publicada de navegadores testados.

Veja as [notas de renderização](./docs/rendering.md) para o modelo óptico e a diferença entre o renderizador da demo e o componente SVG.

## Desenvolvimento

Os testes e o build de arquivo único requerem Node.js 18 ou mais recente.

```sh
npm test
npm run build:standalone
```

O build gera `dist/rb-liquid-glass.html`, que pode ser aberto offline.

Issues e pull requests são bem-vindos. Ao relatar um problema de renderização, inclua navegador, tamanho da tela, tamanho do elemento, opções usadas e uma reprodução pequena.

## Licença

O código-fonte está disponível sob a [licença MIT](./LICENSE). Você pode usar, copiar, modificar e redistribuir o código, inclusive comercialmente, desde que mantenha os avisos de copyright e de licença.

O nome RB Liquid Glass, o logo RB, as capturas, a prévia animada e outras mídias não estão cobertos pela licença MIT. Veja [NOTICE.md](./NOTICE.md). Este projeto é um estudo independente e não é afiliado nem endossado por nenhum fornecedor de plataforma.

**Rafael Bourim** · [GitHub](https://github.com/rafaelbourim)
