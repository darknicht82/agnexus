#!/usr/bin/env node
const { runBatch } = require('../lib/batch');

const recipeId = process.argv[2];
if (!recipeId) {
  console.error('Uso: node scripts/run-batch.js <recipeId>');
  process.exit(1);
}

try {
  const result = runBatch(recipeId);
  console.log(JSON.stringify(result, null, 2));
} catch (e) {
  console.error(e.message);
  if (e.log) console.error(JSON.stringify(e.log, null, 2));
  process.exit(1);
}
