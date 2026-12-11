import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = new URL('../', import.meta.url);
const stylesheet = 'assets/lab.css';
const scripts = ['assets/analytic.js', 'assets/lab.js'];
const mark = 'assets/rb.svg';

export async function standaloneHtml() {
  const read = (file) => readFile(new URL(file, root), 'utf8');
  const [template, css, ...sources] = await Promise.all([
    read('index.html'),
    read(stylesheet),
    ...scripts.map(read),
    read(mark),
  ]);

  const logo = sources.pop();
  let html = template.replace(
    `<link rel="stylesheet" href="${stylesheet}">`,
    () => `<style>\n${css}\n</style>`,
  );
  for (const [index, file] of scripts.entries()) {
    html = html.replace(`<script src="${file}" defer></script>`, '');
    const source = sources[index].replace(/<\/script/gi, '<\\/script');
    html = html.replace('</body>', () => `<script>\n${source}\n</script>\n</body>`);
  }
  const icon = `data:image/svg+xml;base64,${Buffer.from(logo).toString('base64')}`;
  return html.replaceAll(mark, icon);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const output = new URL('dist/rb-liquid-glass.html', root);
  await mkdir(new URL('dist/', root), { recursive: true });
  await writeFile(output, await standaloneHtml());
  console.log(fileURLToPath(output));
}
