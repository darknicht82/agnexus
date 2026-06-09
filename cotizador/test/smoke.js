const fs = require('fs');
const path = require('path');
const { generateProforma } = require('../lib/generate-proforma');
const { getRoot } = require('../lib/paths');

const root = getRoot();
const fixturePath = path.join(root, 'test', 'fixtures', 'smoke-cotizacion.json');
const data = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));
const ref = data.ref;

const outDir = path.join(root, 'outputs', '_smoke-test');
const { htmlPath, html } = generateProforma(data, { rootDir: root, outDir });

const newSize = fs.statSync(htmlPath).size;

if (newSize < 3000) {
  console.error('FAIL: HTML generado demasiado pequeño', newSize);
  process.exit(1);
}

if (!html.includes(ref)) {
  console.error('FAIL: HTML no contiene ref');
  process.exit(1);
}

fs.rmSync(outDir, { recursive: true, force: true });
console.log(`OK smoke: ${ref} (${newSize} bytes)`);
