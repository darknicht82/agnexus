const { spawnSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const { getRoot, getDirs, cotizacionPath } = require('./paths');

function parsePythonCommand() {
  return process.env.COTIZADOR_PYTHON || 'python';
}

/**
 * Exporta proforma a .docx vía scripts/export-proforma-docx.py
 * @param {string} ref
 * @param {{ rootDir?: string, outputPath?: string, allowFallbackName?: boolean }} [opts]
 */
function exportDocx(ref, opts = {}) {
  const root = opts.rootDir || getRoot();
  const jsonPath = cotizacionPath(ref, root);
  if (!fs.existsSync(jsonPath)) {
    const err = new Error(`Cotización no encontrada: ${ref}`);
    err.code = 'NOT_FOUND';
    throw err;
  }

  const script = path.join(root, 'scripts', 'export-proforma-docx.py');
  if (!fs.existsSync(script)) {
    throw new Error('export-proforma-docx.py no encontrado');
  }

  const python = parsePythonCommand();
  const defaultOut = path.join(getDirs(root).outputs, `PROFORMA-${ref}.docx`);
  const targetOut = opts.outputPath || defaultOut;

  function run(outPath) {
    const args = [script, ref, '-o', outPath];
    return spawnSync(python, args, {
      cwd: root,
      encoding: 'utf8',
      shell: process.platform === 'win32',
    });
  }

  let result = run(targetOut);

  if (
    result.status !== 0 &&
    opts.allowFallbackName !== false &&
    !opts.outputPath &&
    /Permission denied|Errno 13/i.test(`${result.stderr}${result.stdout}`)
  ) {
    const alt = path.join(getDirs(root).outputs, `PROFORMA-${ref}-word.docx`);
    result = run(alt);
    if (result.status === 0) {
      return {
        ref,
        docxPath: alt,
        fallbackName: true,
        hint: 'El .docx estándar estaba bloqueado (Word abierto). Se guardó con sufijo -word.',
      };
    }
  }

  if (result.status !== 0) {
    const err = new Error(
      (result.stderr || result.stdout || 'Error exportando DOCX').trim()
    );
    err.code = 'EXPORT_FAILED';
    throw err;
  }

  const match = (result.stdout || '').match(/OK:\s*(.+)/);
  const docxPath = match ? match[1].trim() : targetOut;

  return { ref, docxPath, fallbackName: docxPath.includes('-word.docx') };
}

module.exports = { exportDocx };
