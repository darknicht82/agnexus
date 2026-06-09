#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { generateFromRef } = require('../lib/store');
const { getRoot } = require('../lib/paths');

const root = getRoot();
const cotDir = path.join(root, 'cotizaciones');
const refs = fs.readdirSync(cotDir).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, ''));

for (const ref of refs.sort()) {
  try {
    const out = generateFromRef(ref, root);
    console.log('✅', path.basename(out.htmlPath));
  } catch (e) {
    console.error('✗', ref, e.message);
    process.exitCode = 1;
  }
}

console.log(`\n${refs.length} proformas procesadas → ${path.join(root, 'outputs')}`);
