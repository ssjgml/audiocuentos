import { readFile, writeFile } from 'node:fs/promises';

const source = new URL('../cuento.json', import.meta.url);
const target = new URL('../cuento-data.js', import.meta.url);
const story = JSON.parse(await readFile(source, 'utf8'));

if (!story.title || !story.language || !Array.isArray(story.pages) || !story.pages.length) {
  throw new Error('El cuento necesita título, idioma y al menos una página.');
}

await writeFile(target, '// Generado desde cuento.json con scripts/preparar-cuento.mjs.\n'
  + 'window.CUENTO = ' + JSON.stringify(story, null, 2) + ';\n');
