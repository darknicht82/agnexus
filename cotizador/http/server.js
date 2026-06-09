#!/usr/bin/env node
/**
 * API HTTP local — Cotizador A&G
 * Default: http://127.0.0.1:3847
 */

const http = require('http');
const { URL } = require('url');
const store = require('../lib/store');
const { listRecipes, runBatch } = require('../lib/batch');
const { getRoot } = require('../lib/paths');

const PORT = Number(process.env.COTIZADOR_HTTP_PORT || 3847);
const HOST = process.env.COTIZADOR_HTTP_HOST || '127.0.0.1';
const TOKEN = process.env.COTIZADOR_HTTP_TOKEN || '';

function checkAuth(req) {
  if (!TOKEN) return true;
  return req.headers['x-cotizador-token'] === TOKEN;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 2 * 1024 * 1024) reject(new Error('Body too large'));
    });
    req.on('end', () => {
      if (!data) return resolve(null);
      try {
        resolve(JSON.parse(data));
      } catch {
        reject(new Error('JSON inválido'));
      }
    });
    req.on('error', reject);
  });
}

function send(res, status, obj) {
  const body = JSON.stringify(obj, null, 2);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, PUT, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Cotizador-Token',
  });
  res.end(body);
}

async function route(req, res) {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, PUT, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-Cotizador-Token',
    });
    return res.end();
  }

  if (!checkAuth(req)) {
    return send(res, 401, { error: 'Unauthorized' });
  }

  const url = new URL(req.url, `http://${req.headers.host}`);
  const root = getRoot();

  try {
    if (req.method === 'GET' && url.pathname === '/health') {
      return send(res, 200, {
        ok: true,
        service: 'agnexus-cotizador',
        version: '1.0.0',
        root,
      });
    }

    if (req.method === 'GET' && url.pathname === '/schema') {
      return send(res, 200, store.getSchemaBundle(root));
    }

    if (req.method === 'GET' && url.pathname === '/recipes') {
      return send(res, 200, { recipes: listRecipes(root) });
    }

    if (req.method === 'GET' && url.pathname === '/cotizaciones') {
      const filter = url.searchParams.get('ref') || undefined;
      return send(res, 200, { items: store.listCotizaciones(root, filter) });
    }

    const cotMatch = url.pathname.match(/^\/cotizaciones\/([^/]+)$/);
    if (req.method === 'GET' && cotMatch) {
      const ref = decodeURIComponent(cotMatch[1]);
      return send(res, 200, store.getCotizacion(ref, root));
    }

    if (req.method === 'PUT' && cotMatch) {
      const ref = decodeURIComponent(cotMatch[1]);
      const body = await readBody(req);
      if (!body || typeof body !== 'object') {
        return send(res, 400, { error: 'Body JSON requerido' });
      }
      body.ref = body.ref || ref;
      if (body.ref !== ref) {
        return send(res, 400, { error: 'ref en body debe coincidir con URL' });
      }
      const saved = store.saveCotizacion(body, root);
      return send(res, 200, { ok: true, ...saved });
    }

    if (req.method === 'POST' && url.pathname === '/generate') {
      const body = await readBody(req);
      if (!body) return send(res, 400, { error: 'Body requerido: { ref } o { data }' });
      if (body.data) {
        const out = store.generateFromData(body.data, root);
        return send(res, 200, { ok: true, ref: out.ref, htmlPath: out.htmlPath });
      }
      if (body.ref) {
        const out = store.generateFromRef(body.ref, root);
        return send(res, 200, { ok: true, ref: out.ref, htmlPath: out.htmlPath });
      }
      return send(res, 400, { error: 'Proporcione ref o data' });
    }

    if (req.method === 'POST' && url.pathname === '/export/word') {
      const body = await readBody(req);
      if (!body?.ref) return send(res, 400, { error: 'Body requerido: { ref }' });
      const out = store.exportWordFromRef(body.ref, root, {
        outputPath: body.output_path,
      });
      return send(res, 200, { ok: true, ...out });
    }

    const batchMatch = url.pathname.match(/^\/batch\/([^/]+)$/);
    if (req.method === 'POST' && batchMatch) {
      const recipeId = decodeURIComponent(batchMatch[1]);
      const result = runBatch(recipeId, root);
      return send(res, 200, { ok: true, ...result });
    }

    return send(res, 404, { error: 'Not found', path: url.pathname });
  } catch (e) {
    const status = e.code === 'NOT_FOUND' ? 404 : 400;
    return send(res, status, {
      error: e.message,
      validationErrors: e.validationErrors,
    });
  }
}

const server = http.createServer((req, res) => {
  route(req, res).catch((e) => send(res, 500, { error: e.message }));
});

server.listen(PORT, HOST, () => {
  console.log(`Cotizador HTTP http://${HOST}:${PORT} (root: ${getRoot()})`);
});
