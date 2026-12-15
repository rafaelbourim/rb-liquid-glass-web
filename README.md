# RB Liquid Glass

[Português](./README.pt-BR.md) · [Rendering notes](./docs/rendering.md) · [License](./LICENSE) · [Media and brand notice](./NOTICE.md)

A JavaScript study of what makes glass look like glass. Fine lines behind the panel bend at its rounded edge; the center stays clear and the text stays sharp.

![Animated preview of the RB Liquid Glass demo: the strength slider changes how the gold lines bend around the glass panel](./media/demo.webp)

*Animated preview of the interactive demo included in this repository.*

This repository contains two related pieces:

- **Interactive demo** — WebGL samples the animated background; Canvas 2D evaluates the same optical profile when WebGL is unavailable. The slider and text are ordinary HTML, drawn separately from the glass.
- **Reusable SVG component** — [`src/glass.js`](./src/glass.js) exports a displacement-map generator and a DOM helper for a simpler rim effect. It is separate from the demo renderer and is not a drop-in reproduction of the demo image.

## Run the demo

On GitHub, select **Code → Download ZIP**, extract the ZIP, and open **`index.html`** in your browser.

Drag the strength slider. **Compare without glass** toggles the effect without losing your setting. Switch between **PT** and **EN** in the header.

| Glass off | Glass on |
| :---: | :---: |
| ![Reference lines passing behind the panel without bending](./media/glass-off.webp) | ![At the same position, reference lines bending along the glass edge](./media/glass-on.webp) |

The demo refracts its own scene, not arbitrary HTML behind it. When refraction is unavailable, or the browser reports reduced transparency or increased contrast, it shows a simpler surface.

For local development, run:

```sh
npm run serve
```

Then open `http://localhost:8080` on that same computer. The serve script uses Python 3. It is a local preview, not a public demo URL.

## Use the SVG component

Copy [`src/glass.js`](./src/glass.js) and [`src/glass.css`](./src/glass.css) into your project, or clone this repository and import them from `src/`. There is no published npm package yet.

```html
<link rel="stylesheet" href="./glass.css">

<div id="surface">
  <p>A glass rim</p>
</div>

<script type="module">
  import { attachGlass } from './glass.js';

  const removeGlass = attachGlass(document.querySelector('#surface'), {
    radius: 28,
    rim: 17,
    strength: 85,
  });

  // When the surface leaves the page:
  // removeGlass();
</script>
```

Serve the page over HTTP when using ES modules.

### `attachGlass(element, options)`

Attaches the rim effect to an HTML element and returns a cleanup function.

| Option | Default | Description |
| --- | ---: | --- |
| `radius` | `28` | Corner radius in pixels. Must be zero or greater. |
| `rim` | `17` | Width of the refracting rim in pixels. Must be greater than zero. |
| `strength` | `85` | SVG displacement scale. Must be zero or greater. |

The helper observes size changes and regenerates the maps when the element is resized. Call the returned function to disconnect the observer and remove the generated layer, filter, classes, and CSS variables.

### `makeMaps(width, height, radius, rim, maxResolution)`

Generates the displacement and alpha-mask buffers used by `attachGlass`.

- `width` and `height` are the surface dimensions in pixels.
- `radius` is the corner radius.
- `rim` is the refracting rim width.
- `maxResolution` limits the longest generated map side and defaults to `480`.

It returns `{ width, height, displacement, mask }`, where `displacement` and `mask` are `Uint8ClampedArray` RGBA buffers at the returned raster dimensions.

## Behavior and limits

- The reusable component uses an SVG backdrop filter. Browser support for that combination varies; test it in the browsers your project supports.
- The CSS includes a simpler highlight when `backdrop-filter` is unavailable. That fallback does not simulate refraction.
- The component does not reproduce the interactive demo renderer. The demo computes its known scene with WebGL or Canvas 2D; the component applies a rim displacement to the backdrop.
- Text and controls should remain in a separate foreground layer when readability matters. The demo follows that structure.
- Browser support has not been published as a tested matrix yet.

See [Rendering notes](./docs/rendering.md) for the optical model and the difference between the demo renderer and the SVG component.

## Development

Tests and the single-file build require Node.js 18 or newer.

```sh
npm test
npm run build:standalone
```

The build writes `dist/rb-liquid-glass.html`, which can be opened offline.

Issues and pull requests are welcome. Please include the browser, viewport, element size, options used, and a small reproduction when reporting a rendering problem.

## License

The source code is available under the [MIT License](./LICENSE). You may use, copy, modify, and redistribute the code, including commercially, as long as the copyright and license notices are kept.

The RB Liquid Glass name, RB logo, screenshots, animated preview, and other media are not covered by the MIT License. See [NOTICE.md](./NOTICE.md). This project is an independent study and is not affiliated with or endorsed by any platform vendor.

**Rafael Bourim** · [GitHub](https://github.com/rafaelbourim)
