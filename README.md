# RB Liquid Glass

A JavaScript study of what makes glass look like glass. Fine lines behind the panel bend at its rounded edge; the center stays clear and the text stays sharp.

[Run the demo](#run-the-demo) · [Rendering notes](docs/rendering.md) · [Português](docs/pt-br.md)

![Animated preview: the strength slider changes how the gold lines bend around the glass panel](media/demo.webp)

[View a still screenshot](media/laboratorio.webp)

## Run the demo

1. On GitHub, select **Code → Download ZIP**.
2. Extract the ZIP and open **`index.html`** in your browser.

Drag the strength slider. **Compare without glass** lets you toggle the effect without losing your setting. Switch between **PT** and **EN** in the header.

| Glass off | Glass on |
| :---: | :---: |
| ![Reference lines passing behind the panel without bending](media/glass-off.webp) | ![At the same position, reference lines bending along the glass edge](media/glass-on.webp) |

## Inside the repository

- **Interactive demo** · WebGL samples the animated background; Canvas 2D evaluates the same optical profile when WebGL is unavailable. The slider and text are ordinary HTML, drawn separately.
- **Reusable SVG component** · [`src/glass.js`](src/glass.js) exports a map generator and a DOM helper for a simpler rim effect. It is separate from the demo renderer and is not a drop-in reproduction of it.

The demo refracts its own scene, not arbitrary HTML behind it. When refraction is unavailable or the browser reports reduced transparency or increased contrast, it shows a simpler surface.

## Development

```sh
npm test
npm run build:standalone
```

To use a local development server instead, run `npm run serve` (Python 3) and open `http://localhost:8080` **on that same computer**. It is not a public demo URL.

Tests and the single-file build require Node.js 18 or newer. The build writes `dist/rb-liquid-glass.html`, which can be opened offline.

**Rafael Bourim** · [GitHub](https://github.com/rafaelbourim)
