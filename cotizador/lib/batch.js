const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { getRoot, getDirs } = require('./paths');
const { generateFromRef } = require('./store');

function loadRecipes(root = getRoot()) {
  const p = path.join(root, 'lib', 'recipes.json');
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function listRecipes(root = getRoot()) {
  const recipes = loadRecipes(root);
  return Object.entries(recipes).map(([id, r]) => ({
    id,
    description: r.description,
    refCount: (r.refs || []).length,
    hasBuild: !!r.build,
  }));
}

function runBatch(recipeId, root = getRoot()) {
  const recipes = loadRecipes(root);
  const recipe = recipes[recipeId];
  if (!recipe) {
    const err = new Error(`Receta no encontrada: ${recipeId}`);
    err.code = 'NOT_FOUND';
    throw err;
  }

  const log = [];

  if (recipe.build) {
    const dirs = getDirs(root);
    const cwd = recipe.build.cwdRelative
      ? path.join(root, recipe.build.cwdRelative)
      : root;
    const result = spawnSync(recipe.build.command, recipe.build.args, {
      cwd,
      encoding: 'utf8',
      shell: process.platform === 'win32',
    });
    log.push({
      step: 'build',
      command: [recipe.build.command, ...recipe.build.args].join(' '),
      exitCode: result.status,
      stderr: result.stderr || '',
    });
    if (result.status !== 0) {
      const err = new Error(`Build falló (exit ${result.status}): ${result.stderr}`);
      err.log = log;
      throw err;
    }
  }

  const generated = [];
  for (const ref of recipe.refs || []) {
    const out = generateFromRef(ref, root);
    generated.push({ ref, htmlPath: out.htmlPath, jsonPath: out.jsonPath });
  }

  return {
    recipeId,
    description: recipe.description,
    buildLog: log,
    generated,
    count: generated.length,
  };
}

module.exports = { loadRecipes, listRecipes, runBatch };
