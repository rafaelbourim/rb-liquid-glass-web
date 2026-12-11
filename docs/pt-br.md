# RB Liquid Glass

[English](../README.md) · [Notas técnicas](rendering.md)

Um estudo de refração em JavaScript. As linhas ao fundo se curvam nas bordas e aparecem ampliadas no centro. O texto e os controles ficam em outra camada, sem distorção.

![Painel escuro com refração nas bordas e controle de intensidade](../media/laboratorio.webp)

## Como experimentar

No GitHub, clique em **Code → Download ZIP**. Extraia o ZIP e abra **`index.html`** no navegador. Não precisa instalar nada nem iniciar um servidor. Mova **Força do vidro** e clique em **Comparar sem vidro** para ver o antes e depois sem perder o ajuste.

A demo calcula a refração em WebGL ou Canvas 2D sobre a própria cena. O componente SVG em `src/` é um experimento separado: pode ser reutilizado, mas não produz a mesma imagem da demo.

Com Node.js 18 ou mais recente, rode `npm test` para testar e `npm run build:standalone` para gerar o HTML que funciona offline.
