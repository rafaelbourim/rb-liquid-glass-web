# Rendering notes

[Back to the demo](../README.md)

## Continuous renderer

1. **Scene.** Compose the gradient, reference curves and moving particles into one background image.
2. **Geometry.** For each sample inside the lens, find its distance from the rounded rectangle and the local normal. The normal is vertical or horizontal on straight edges and rotates continuously around each corner.
3. **Transmission.** The circular bevel displaces the background inward near the edge. The flat center has a small magnification, and red and blue are offset only along the curved rim. Reconstruct the background between texels instead of rounding the sample locations.
4. **Composition.** Add a narrow warm highlight on the rim. Clip the rendering to the panel and keep HTML text and controls in a separate foreground layer.

WebGL uses linear texture filtering and four subpixel samples. The Canvas 2D path interpolates neighboring pixels and limits its output size. A CSS-only treatment is available when rendering is unavailable, or when the browser reports reduced transparency or more contrast. It does not simulate refraction.

The renderer draws the **demo's known scene**. It does not read other DOM elements or the device screen. Browsers can differ in texture filtering, color handling and reduced-transparency support.

## SVG component

`makeMaps(width, height, radius, rim, maxResolution)` returns two RGBA buffers and their raster dimensions. The displacement map stores horizontal and vertical offsets in red and green. The alpha mask limits the effect to the rim.

`attachGlass(element, options)` connects those maps to an SVG backdrop filter and returns a cleanup function. SVG backdrop filters require browser support; this helper does not use the demo's rendering engine.

```html
<link rel="stylesheet" href="./src/glass.css">
<div id="surface">A glass rim</div>
<script type="module">
  import { attachGlass } from "./src/glass.js";

  const removeGlass = attachGlass(document.querySelector("#surface"), {
    radius: 28,
    rim: 17,
    strength: 85,
  });
</script>
```

Serve the example over HTTP for module imports. Call the returned function when removing the surface.

[Mobile screenshot](../media/mobile.webp) · [Stronger refraction](../media/refraction-detail.webp)
