#!/usr/bin/env node
/**
 * MCP Cotizador A&G — stdio
 * Tools: cotizador_schema, cotizador_list, cotizador_get, cotizador_save,
 *        cotizador_generate, cotizador_export_word, cotizador_batch
 */

const store = require('../lib/store');
const { listRecipes, runBatch } = require('../lib/batch');
const { getRoot } = require('../lib/paths');

const TOOLS = [
  {
    name: 'cotizador_schema',
    description:
      'Schema JSON de cotización + reglas de pricing y cláusulas estándar A&G Develop',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'cotizador_list',
    description: 'Lista cotizaciones JSON y estado de HTML generado',
    inputSchema: {
      type: 'object',
      properties: {
        ref_filter: {
          type: 'string',
          description: 'Filtro parcial sobre ref (opcional)',
        },
      },
    },
  },
  {
    name: 'cotizador_get',
    description: 'Lee cotización JSON por ref',
    inputSchema: {
      type: 'object',
      properties: {
        ref: { type: 'string', description: 'Referencia ej. GALAVAIL-EZUS-2026-001' },
      },
      required: ['ref'],
    },
  },
  {
    name: 'cotizador_save',
    description: 'Guarda o actualiza cotizaciones/{ref}.json (valida schema)',
    inputSchema: {
      type: 'object',
      properties: {
        data: {
          type: 'object',
          description: 'Objeto cotización completo con ref obligatorio',
        },
      },
      required: ['data'],
    },
  },
  {
    name: 'cotizador_generate',
    description: 'Genera PROFORMA-{ref}.html desde ref existente o data inline',
    inputSchema: {
      type: 'object',
      properties: {
        ref: { type: 'string', description: 'Ref de cotización ya guardada' },
        data: { type: 'object', description: 'Cotización inline (guarda si tiene ref)' },
      },
    },
  },
  {
    name: 'cotizador_export_word',
    description:
      'Exporta PROFORMA-{ref}.docx desde JSON (python-docx, layout Word nativo). Requiere pip install -r scripts/requirements-docx.txt',
    inputSchema: {
      type: 'object',
      properties: {
        ref: { type: 'string', description: 'Referencia ej. JOMA-EC-2026-MVP-CLIENTE' },
        output_path: {
          type: 'string',
          description: 'Ruta .docx opcional (default: outputs/PROFORMA-{ref}.docx)',
        },
      },
      required: ['ref'],
    },
  },
  {
    name: 'cotizador_batch',
    description: 'Ejecuta receta batch (ej. venus-joma: 12 proformas)',
    inputSchema: {
      type: 'object',
      properties: {
        recipe: {
          type: 'string',
          description: 'ID de receta en lib/recipes.json',
        },
      },
      required: ['recipe'],
    },
  },
  {
    name: 'cotizador_recipes',
    description: 'Lista recetas batch disponibles',
    inputSchema: { type: 'object', properties: {} },
  },
];

function jsonText(obj) {
  return { type: 'text', text: JSON.stringify(obj, null, 2) };
}

async function handleTool(name, args) {
  const root = getRoot();

  switch (name) {
    case 'cotizador_schema':
      return jsonText(store.getSchemaBundle(root));

    case 'cotizador_list':
      return jsonText(store.listCotizaciones(root, args?.ref_filter));

    case 'cotizador_get':
      return jsonText(store.getCotizacion(args.ref, root));

    case 'cotizador_save': {
      const saved = store.saveCotizacion(args.data, root);
      return jsonText({ ok: true, ...saved });
    }

    case 'cotizador_generate': {
      if (args.data) {
        const out = store.generateFromData(args.data, root);
        return jsonText({ ok: true, ...out });
      }
      if (args.ref) {
        const out = store.generateFromRef(args.ref, root);
        return jsonText({ ok: true, ...out });
      }
      throw new Error('Proporcione ref o data');
    }

    case 'cotizador_export_word': {
      const out = store.exportWordFromRef(args.ref, root, {
        outputPath: args.output_path,
      });
      return jsonText({ ok: true, ...out });
    }

    case 'cotizador_batch':
      return jsonText(runBatch(args.recipe, root));

    case 'cotizador_recipes':
      return jsonText(listRecipes(root));

    default:
      throw new Error(`Tool desconocida: ${name}`);
  }
}

async function main() {
  const { Server } = await import('@modelcontextprotocol/sdk/server/index.js');
  const { StdioServerTransport } = await import(
    '@modelcontextprotocol/sdk/server/stdio.js'
  );
  const { ListToolsRequestSchema, CallToolRequestSchema } = await import(
    '@modelcontextprotocol/sdk/types.js'
  );

  const server = new Server(
    { name: 'agnexus-cotizador', version: '1.0.0' },
    { capabilities: { tools: {} } }
  );

  server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }));

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args = {} } = request.params;
    try {
      const content = await handleTool(name, args);
      return { content: [content] };
    } catch (e) {
      return {
        content: [
          jsonText({
            error: e.message,
            validationErrors: e.validationErrors,
            code: e.code,
          }),
        ],
        isError: true,
      };
    }
  });

  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error(`agnexus-cotizador MCP listo (root: ${getRoot()})`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
