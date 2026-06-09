#!/usr/bin/env node
/**
 * generate.js — Template engine CLI (thin wrapper)
 * Uso: node generate.js <archivo.json> [--out outputs/]
 */

const fs = require('fs');
const path = require('path');
const { generateProforma } = require('./lib/generate-proforma');
const { getRoot } = require('./lib/paths');

const args = process.argv.slice(2);
const jsonArg = args.find((a) => a.endsWith('.json'));
const outIdx = args.indexOf('--out');
const outDir = outIdx >= 0 ? args[outIdx + 1] : 'outputs';

if (!jsonArg) {
  console.error('Uso: node generate.js <cotizacion.json> [--out outputs/]');
  process.exit(1);
}

const root = getRoot();
const data = JSON.parse(fs.readFileSync(jsonArg, 'utf8'));
const outDirAbs = path.isAbsolute(outDir) ? outDir : path.join(root, outDir);

try {
  const { htmlPath } = generateProforma(data, { rootDir: root, outDir: outDirAbs });
  console.log(`✅ Proforma generada: ${htmlPath}`);
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
