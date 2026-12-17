// Makes Human Atlas work from a sub-folder (for example /Anatomy-album/human-atlas/).
// It originally fetches its models from the site root ("/models/..."), so every runtime URL
// is rewritten to start from Vite's BASE_URL. Fails loudly if upstream changed and a patch no longer applies.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2];
if (!dir) { console.error('Usage: node patch-human-atlas.mjs <human-atlas-folder>'); process.exit(1); }

const patches = [
  ['app/page.tsx', "fetch('/models/atlas.json'", "fetch(import.meta.env.BASE_URL+'models/atlas.json'"],
  // Hide the camera buttons (¾ F S B, auto-rotate, reset) so only the model controls from our site remain.
  ['web/index.html', '</head>', '<style>.view-controls{display:none!important}</style></head>'],
  ['app/scene.tsx', 'fetch(compressed?chunk.gzip!:chunk.url,', "fetch(import.meta.env.BASE_URL+(compressed?chunk.gzip!:chunk.url).replace(/^\\//,''),"]
];

for (const [file, from, to] of patches) {
  const path = join(dir, file);
  const text = readFileSync(path, 'utf8');
  if (text.includes(to)) { console.log(`already patched: ${file}`); continue; }
  const count = text.split(from).length - 1;
  if (count !== 1) { console.error(`Cannot patch ${file}: expected 1 match, found ${count}. Human Atlas changed upstream; update scripts/patch-human-atlas.mjs.`); process.exit(1); }
  writeFileSync(path, text.replace(from, () => to));
  console.log(`patched: ${file}`);
}
