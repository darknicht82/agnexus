# Cotizador A&G Develop

Sistema de generación de proformas profesionales. Produce HTML imprimible/PDF con logo, datos del cliente, entregables, precios y hitos de pago.

**Servicios:** CLI · **MCP** (`agnexus-cotizador`) · **API HTTP** local (`127.0.0.1:3847`)

---

## Estructura

```
cotizador/
├── index.html              ← App web (formulario + preview)
├── generate.js             ← CLI: JSON → HTML
├── lib/                    ← Núcleo (generate-proforma, validate, batch)
├── mcp/server.js           ← Servidor MCP stdio
├── http/server.js          ← API HTTP local
├── cotizaciones/           ← JSON por referencia (fuente de verdad)
├── outputs/                ← Proformas HTML (única ubicación)
├── scripts/                ← Builders batch
├── lib/recipes.json        ← Recetas batch (venus-joma, …)
├── generate-venus-joma.ps1
├── imgs/
└── package.json
```

**Convención AGNexus:** todo HTML de proforma vive aquí. Documentación MD, estrategia de precios e informes van en la carpeta de cada proyecto (`joma-ecuador/docs/`, `middlewaretravel/docs/`, etc.).

---

## Instalación

```powershell
cd F:\Projects\agnexus\cotizador
npm install
```

---

## Uso: MCP (Cursor / Claude Code)

Registrar en `C:\Users\Christian\.cursor\mcp.json`:

```json
"agnexus-cotizador": {
  "command": "node",
  "args": ["F:/Projects/agnexus/cotizador/mcp/server.js"],
  "env": {
    "COTIZADOR_ROOT": "F:/Projects/agnexus/cotizador"
  }
}
```

Recargar MCP en Cursor. Tools disponibles:

| Tool | Descripción |
|------|-------------|
| `cotizador_schema` | Schema JSON + reglas de pricing |
| `cotizador_list` | Lista refs JSON/HTML |
| `cotizador_get` | Lee `{ref}.json` |
| `cotizador_save` | Guarda cotización (valida) |
| `cotizador_generate` | Genera HTML (`ref` o `data`) |
| `cotizador_export_word` | Genera `.docx` Word nativo desde JSON (`ref`) |
| `cotizador_batch` | Receta batch (`venus-joma`) |
| `cotizador_recipes` | Lista recetas |

**Flujo cotización nueva (agente):**

1. `cotizador_schema` — conocer campos y rates
2. Recopilar datos + premortem (skill `.cursor/skills/cotizador/`)
3. `cotizador_save` con JSON completo
4. `cotizador_generate` con `{ "ref": "CLIENTE-2026-001" }`
5. (Opcional) `cotizador_export_word` con la misma `ref` para Word editable

**Regenerar Venus solo Dejabú (6 proformas):**

```
cotizador_batch { "recipe": "venus-dejabu" }
```

**Regenerar Venus + Joma (12 proformas):**

```
cotizador_batch { "recipe": "venus-joma" }
```

**Regenerar Galavail/Hiro (9 proformas EC-DUAL):**

```
cotizador_batch { "recipe": "galavail-hiro" }
```

Equivalente a `npm run batch:galavail-hiro`.

Ver también: [`NIA/mcps/CURSOR.md`](../NIA/mcps/CURSOR.md)

---

## Uso: API HTTP local

```powershell
npm run http
# → http://127.0.0.1:3847
```

| Método | Ruta | Acción |
|--------|------|--------|
| `GET` | `/health` | Estado |
| `GET` | `/schema` | Schema + pricing rules |
| `GET` | `/cotizaciones` | Lista refs (`?ref=` filtro) |
| `GET` | `/cotizaciones/:ref` | JSON |
| `PUT` | `/cotizaciones/:ref` | Guardar JSON |
| `POST` | `/generate` | `{ "ref" }` o `{ "data": {...} }` |
| `POST` | `/export/word` | `{ "ref" }` → `.docx` |
| `POST` | `/batch/:recipeId` | Ej. `/batch/venus-joma` |
| `GET` | `/recipes` | Lista recetas |

Opcional: `COTIZADOR_HTTP_TOKEN` + header `X-Cotizador-Token`.

```bash
curl -s http://127.0.0.1:3847/health
curl -s -X POST http://127.0.0.1:3847/generate -H "Content-Type: application/json" -d "{\"ref\":\"GALAVAIL-EZUS-2026-001\"}"
```

Variables de entorno:

| Variable | Default |
|----------|---------|
| `COTIZADOR_ROOT` | directorio `cotizador/` |
| `COTIZADOR_HTTP_PORT` | `3847` |
| `COTIZADOR_HTTP_HOST` | `127.0.0.1` |

---

## Uso: App Web

1. Abrir `index.html` en el browser
2. Llenar el formulario (izquierda)
3. Ver el preview en tiempo real (derecha)
4. Exportar JSON → `cotizaciones/{ref}.json` o usar MCP/HTTP

---

## Uso: CLI (Node.js)

```bash
node generate.js cotizaciones/GALAVAIL-EZUS-2026-001.json
node generate.js cotizaciones/HIS-BRIDGE-2026-001.json --out outputs/

npm run test:smoke
npm run batch:venus-joma
```

### Exportar Word (.docx)

Generación **nativa para Word** desde el JSON (tablas, colores, cronograma en filas — no conversión HTML).

**Prerrequisito (una vez):**

```powershell
pip install -r scripts/requirements-docx.txt
```

| Canal | Uso |
|-------|-----|
| **MCP** | `cotizador_export_word` `{ "ref": "JOMA-EC-2026-MVP-CLIENTE" }` |
| **HTTP** | `POST /export/word` `{ "ref": "..." }` |
| **CLI** | `python scripts/export-proforma-docx.py JOMA-EC-2026-MVP-CLIENTE` |

Salida: `outputs/PROFORMA-{ref}.docx`. Si Word tiene el archivo abierto, el MCP/HTTP intenta `PROFORMA-{ref}-word.docx` automáticamente.

---

## Parámetros del JSON (schema)

Schema formal: [`lib/schema.json`](lib/schema.json). Campos principales:

| Campo | Tipo | Descripción |
|---|---|---|
| `ref` | string | N° de referencia (ej: `HIS-BRIDGE-2026-001`) |
| `fecha` | string ISO | Fecha de emisión (`YYYY-MM-DD`) |
| `validez` | string ISO | Válida hasta (`YYYY-MM-DD`) |
| `moneda` | string | `USD` / `EUR` |
| `clienteNombre` | string | Nombre del cliente |
| `clienteEmpresa` | string | Empresa del cliente |
| `proyectoNombre` | string | Nombre del proyecto |
| `precioCore` | number | Precio base |
| `precioModelo` | string | `total`, `mensual`, `unico`, `proyecto_mensual` |
| `entregablesCore` | array | `[{nombre, desc, opcional}]` |
| `hitos` | array | `[{nombre, porcentaje, condicion}]` |
| `semanas` | array | `[{desc}]` |
| `desglosePrecio` | array | Desglose opcional en tabla |
| `pagosMensuales` | array | Pagos mensuales (retainers) |

---

## Workflow recomendado por proyecto

1. Definir alcance en `proyecto/docs/commercial/` (MD estrategia)
2. Crear/actualizar JSON vía MCP, HTTP o `index.html`
3. Generar HTML → `outputs/PROFORMA-{ref}.html`
4. Enlazar desde índice comercial del proyecto (sin duplicar HTML)

---

## Integración con agentes NIA

- Skill: [`.cursor/skills/cotizador/`](../.cursor/skills/cotizador/SKILL.md) (y Windsurf mirror)
- `nia_assist mode=quote` recomienda MCP `agnexus-cotizador`

---

## Git (datos locales)

**No se versionan** cotizaciones ni proformas generadas:

| Carpeta | En Git | Contenido local |
|---------|--------|-----------------|
| `cotizaciones/` | solo `.gitkeep` | `{ref}.json` comerciales |
| `outputs/` | solo `.gitkeep` | `PROFORMA-*.{html,docx}` |

Tras clonar el repo:

1. `npm install` en `cotizador/`
2. Regenerar con MCP (`cotizador_batch`, `cotizador_save` + `cotizador_generate`) o builders (`npm run batch:venus-dejabu`, etc.)
3. O restaurar JSON/HTML desde backup local

**Secretos:** `COTIZADOR_HTTP_TOKEN` solo por variable de entorno; nunca commitear `.env`. Fixture de prueba: `test/fixtures/smoke-cotizacion.json` (sin datos reales).
