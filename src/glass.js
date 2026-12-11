const SVG_NS = 'http://www.w3.org/2000/svg';
const NEUTRAL_CHANNEL = 128;
const CHANNEL_RANGE = 106;

let nextFilterId = 0;

export function makeMaps(width, height, radius, rim, maxResolution = 480) {
  if (![width, height, radius, rim, maxResolution].every(Number.isFinite)
      || width < 1 || height < 1 || radius < 0 || rim <= 0 || maxResolution < 2) {
    throw new RangeError('Invalid glass dimensions');
  }

  const scale = Math.min(1, maxResolution / Math.max(width, height));
  const columns = Math.max(2, Math.round(width * scale));
  const rows = Math.max(2, Math.round(height * scale));
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  const cornerRadius = Math.min(radius, halfWidth, halfHeight);
  const displacement = new Uint8ClampedArray(columns * rows * 4);
  const mask = new Uint8ClampedArray(displacement.length);

  for (let row = 0; row < rows; row += 1) {
    const y = (row + 0.5) * height / rows - halfHeight;
    const edgeY = Math.abs(y) - (halfHeight - cornerRadius);

    for (let column = 0; column < columns; column += 1) {
      const x = (column + 0.5) * width / columns - halfWidth;
      const edgeX = Math.abs(x) - (halfWidth - cornerRadius);
      let normalX = 0;
      let normalY = 0;
      let depth;

      if (edgeX > 0 && edgeY > 0) {
        const length = Math.hypot(edgeX, edgeY);
        normalX = Math.sign(x) * edgeX / length;
        normalY = Math.sign(y) * edgeY / length;
        depth = cornerRadius - length;
      } else if (edgeX > edgeY) {
        normalX = Math.sign(x);
        depth = cornerRadius - edgeX;
      } else {
        normalY = Math.sign(y);
        depth = cornerRadius - edgeY;
      }

      const distance = Math.max(0, Math.min(1, depth / rim));
      const inside = depth >= 0;
      const weight = inside ? Math.sin(Math.PI * distance) ** 0.85 * (1 - distance) ** 0.25 : 0;
      const alpha = inside ? Math.round(255 * Math.min(1, distance * 22) * (1 - distance) ** 1.4) : 0;
      const offset = (row * columns + column) * 4;

      displacement[offset] = NEUTRAL_CHANNEL - Math.round(normalX * CHANNEL_RANGE * weight);
      displacement[offset + 1] = NEUTRAL_CHANNEL - Math.round(normalY * CHANNEL_RANGE * weight);
      displacement[offset + 2] = NEUTRAL_CHANNEL;
      displacement[offset + 3] = 255;
      mask[offset] = 255;
      mask[offset + 1] = 255;
      mask[offset + 2] = 255;
      mask[offset + 3] = alpha;
    }
  }

  return { width: columns, height: rows, displacement, mask };
}

function svg(tag, attributes = {}) {
  const element = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  return element;
}

function png(bytes, width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d').putImageData(new ImageData(bytes, width, height), 0, 0);
  return canvas.toDataURL();
}

export function attachGlass(element, { radius = 28, rim = 17, strength = 85 } = {}) {
  if (!(element instanceof HTMLElement)) throw new TypeError('Expected an HTMLElement');
  if (![radius, rim, strength].every(Number.isFinite) || radius < 0 || rim <= 0 || strength < 0) {
    throw new RangeError('Invalid glass options');
  }

  const id = `rb-glass-${++nextFilterId}`;
  const container = svg('svg', { width: 0, height: 0, 'aria-hidden': 'true' });
  container.style.position = 'absolute';
  const definitions = svg('defs');
  container.append(definitions);
  document.body.prepend(container);

  const layer = document.createElement('span');
  layer.className = 'rb-glass-rim';
  layer.setAttribute('aria-hidden', 'true');
  element.prepend(layer);
  element.classList.add('rb-glass');
  element.style.setProperty('--rb-radius', `${radius}px`);

  let size = '';
  let frame = 0;

  function render() {
    frame = 0;
    const width = element.offsetWidth;
    const height = element.offsetHeight;
    const dimensions = `${width}x${height}`;
    if (width < 2 || height < 2 || dimensions === size) return;
    size = dimensions;

    const map = makeMaps(width, height, radius, rim);
    const filter = svg('filter', {
      id, x: '0%', y: '0%', width: '100%', height: '100%',
      'color-interpolation-filters': 'sRGB', primitiveUnits: 'userSpaceOnUse',
    });
    filter.append(
      svg('feImage', {
        href: png(map.displacement, map.width, map.height), x: 0, y: 0, width, height,
        preserveAspectRatio: 'none', result: 'normalMap',
      }),
      svg('feDisplacementMap', {
        in: 'SourceGraphic', in2: 'normalMap', scale: strength,
        xChannelSelector: 'R', yChannelSelector: 'G',
      }),
    );
    definitions.replaceChildren(filter);

    layer.style.setProperty('--rb-mask', `url("${png(map.mask, map.width, map.height)}")`);
    layer.style.setProperty('--rb-filter', `url(#${id})`);
  }

  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(render);
  };
  const observer = new ResizeObserver(schedule);
  observer.observe(element);
  schedule();

  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    container.remove();
    layer.remove();
    element.classList.remove('rb-glass');
    element.style.removeProperty('--rb-radius');
  };
}
