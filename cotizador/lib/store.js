const fs = require('fs');
const path = require('path');
const {
  getRoot,
  getDirs,
  cotizacionPath,
  outputHtmlPath,
  ensureDirs,
} = require('./paths');
const { validateCotizacion } = require('./validate');
const { generateProforma } = require('./generate-proforma');
const { exportDocx } = require('./export-docx');

function listCotizaciones(root = getRoot(), filterRef) {
  const { cotizaciones, outputs } = getDirs(root);
  const jsonFiles = fs.existsSync(cotizaciones)
    ? fs.readdirSync(cotizaciones).filter((f) => f.endsWith('.json'))
    : [];
  const htmlFiles = fs.existsSync(outputs)
    ? fs.readdirSync(outputs).filter((f) => f.startsWith('PROFORMA-') && f.endsWith('.html'))
    : [];

  let refs = jsonFiles.map((f) => f.replace(/\.json$/, ''));
  if (filterRef) {
    const q = filterRef.toLowerCase();
    refs = refs.filter((r) => r.toLowerCase().includes(q));
  }

  return refs.map((ref) => ({
    ref,
    jsonPath: path.join(cotizaciones, `${ref}.json`),
    htmlPath: fs.existsSync(outputHtmlPath(ref, root))
      ? outputHtmlPath(ref, root)
      : null,
    hasHtml: htmlFiles.includes(`PROFORMA-${ref}.html`),
  }));
}

function getCotizacion(ref, root = getRoot()) {
  const p = cotizacionPath(ref, root);
  if (!fs.existsSync(p)) {
    const err = new Error(`Cotización no encontrada: ${ref}`);
    err.code = 'NOT_FOUND';
    throw err;
  }
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function saveCotizacion(data, root = getRoot()) {
  const v = validateCotizacion(data);
  if (!v.valid) {
    const err = new Error(`Validación fallida: ${v.errors.join('; ')}`);
    err.validationErrors = v.errors;
    throw err;
  }
  ensureDirs(root);
  const p = cotizacionPath(data.ref, root);
  fs.writeFileSync(p, JSON.stringify(data, null, 2), 'utf8');
  return { ref: data.ref, jsonPath: p };
}

function generateFromRef(ref, root = getRoot()) {
  const data = getCotizacion(ref, root);
  const result = generateProforma(data, { rootDir: root });
  return { ...result, jsonPath: cotizacionPath(ref, root) };
}

function exportWordFromRef(ref, root = getRoot(), opts = {}) {
  return exportDocx(ref, { rootDir: root, ...opts });
}

function generateFromData(data, root = getRoot()) {
  if (data.ref) {
    saveCotizacion(data, root);
  }
  return generateProforma(data, { rootDir: root });
}

function getSchemaBundle(root = getRoot()) {
  const schemaPath = path.join(root, 'lib', 'schema.json');
  const pricingPath = path.join(root, 'lib', 'pricing-rules.json');
  return {
    schema: JSON.parse(fs.readFileSync(schemaPath, 'utf8')),
    pricingRules: JSON.parse(fs.readFileSync(pricingPath, 'utf8')),
    root,
  };
}

module.exports = {
  listCotizaciones,
  getCotizacion,
  saveCotizacion,
  generateFromRef,
  generateFromData,
  exportWordFromRef,
  getSchemaBundle,
};
