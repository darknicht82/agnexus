const fs = require('fs');
const path = require('path');

const DEFAULT_ROOT = path.resolve(__dirname, '..');

function getRoot() {
  const env = process.env.COTIZADOR_ROOT;
  if (env) return path.resolve(env);
  return DEFAULT_ROOT;
}

function getDirs(root = getRoot()) {
  return {
    root,
    cotizaciones: path.join(root, 'cotizaciones'),
    outputs: path.join(root, 'outputs'),
    imgs: path.join(root, 'imgs'),
    scripts: path.join(root, 'scripts'),
    lib: path.join(root, 'lib'),
  };
}

function cotizacionPath(ref, root = getRoot()) {
  const safe = String(ref).replace(/[^a-zA-Z0-9._-]/g, '');
  if (!safe || safe !== ref) {
    throw new Error(`ref inválida: ${ref}`);
  }
  return path.join(getDirs(root).cotizaciones, `${safe}.json`);
}

function outputHtmlPath(ref, root = getRoot()) {
  const safe = String(ref).replace(/[^a-zA-Z0-9._-]/g, '');
  return path.join(getDirs(root).outputs, `PROFORMA-${safe || 'nueva'}.html`);
}

function ensureDirs(root = getRoot()) {
  const d = getDirs(root);
  fs.mkdirSync(d.cotizaciones, { recursive: true });
  fs.mkdirSync(d.outputs, { recursive: true });
  return d;
}

module.exports = {
  getRoot,
  getDirs,
  cotizacionPath,
  outputHtmlPath,
  ensureDirs,
};
