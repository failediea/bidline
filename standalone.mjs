import {readFile, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';

const root = resolve('dist');
let html = await readFile(resolve(root, 'index.html'), 'utf8');
for (const match of [...html.matchAll(/<script[^>]+src="([^"]+)"[^>]*><\/script>/g)]) {
  const script = await readFile(resolve(root, match[1]), 'utf8');
  html = html.replace(match[0], () => '<script type="module">' + script.replaceAll('</script', '<\\/script') + '</script>');
}
for (const match of [...html.matchAll(/<link[^>]+href="([^"]+\.css)"[^>]*>/g)]) {
  const css = await readFile(resolve(root, match[1]), 'utf8');
  html = html.replace(match[0], () => '<style>' + css + '</style>');
}
await writeFile('Bidline.html', html);
