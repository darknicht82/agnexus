#!/usr/bin/env node
/**
 * Actualiza proyectoDesc / proyectoSubtitulo / notas en cotizaciones JSON.
 * Ejecutar antes de regenerar HTML: node scripts/apply-proforma-descriptions.js
 */

const fs = require('fs');
const path = require('path');
const {
  galavailCombined,
  galavailDual,
  galavailNotas,
  venusRetainerClienteDesc,
  venusRetainerPartnerDesc,
  venusDiagClienteDesc,
  venusDiagPartnerDesc,
  venusPlusClienteDesc,
  venusPlusPartnerDesc,
} = require('../lib/proforma-desc');

const COT = path.join(__dirname, '..', 'cotizaciones');

function load(ref) {
  const p = path.join(COT, `${ref}.json`);
  return { p, data: JSON.parse(fs.readFileSync(p, 'utf8')) };
}

function save(ref, data) {
  const p = path.join(COT, `${ref}.json`);
  fs.writeFileSync(p, JSON.stringify(data, null, 2) + '\n', 'utf8');
  console.log('✓', ref);
}

const GALAVAIL_INTRO =
  'Automatización del flujo Galavail → EZus (CRM) → Contifico (facturación electrónica SRI) para agencias de turismo.';

// —— Galavail EC combinado (A/B/C) ——
[
  {
    ref: 'GALAVAIL-EZUS-2026-EC-A',
    subtitulo: 'Plan Profesional · integración completa · 10–12 sem',
    tierKey: 'profesional',
    tierLabel: 'Plan Profesional',
    precio: 6000,
    semanas: '10–12',
    notasExtra:
      'Incluye análisis de campos sin cargo aparte. Recomendado para volumen medio o alto con trazabilidad y ambiente de pruebas.',
  },
  {
    ref: 'GALAVAIL-EZUS-2026-EC-B',
    subtitulo: 'Plan Estándar · recomendado · 8–10 sem',
    tierKey: 'estandar',
    tierLabel: 'Plan Estándar',
    precio: 5000,
    semanas: '8–10',
    notasExtra: 'Opción recomendada: mejor relación alcance, tiempo e inversión. Mapeo de campos incluido.',
  },
  {
    ref: 'GALAVAIL-EZUS-2026-EC-C',
    subtitulo: 'Plan Esencial · alcance acotado · 6–8 sem',
    tierKey: 'esencial',
    tierLabel: 'Plan Esencial',
    precio: 4200,
    semanas: '6–8',
    notasExtra: 'Alcance fijo y soporte 7 días — adecuado para volumen bajo o medio de reservas.',
  },
].forEach(({ ref, subtitulo, tierKey, tierLabel, precio, semanas, notasExtra }) => {
  const { data } = load(ref);
  data.proyectoSubtitulo = subtitulo;
  data.proyectoDesc = galavailCombined(GALAVAIL_INTRO, {
    precio,
    semanas,
    tierLabel,
    tierKey,
  });
  data.notas = galavailNotas(tierLabel, precio, notasExtra);
  save(ref, data);
});

// —— Galavail PROP (referencia internacional) ——
[
  { ref: 'GALAVAIL-EZUS-2026-PROP-A', tierKey: 'profesional', tierLabel: 'Plan Profesional', precio: 10000, semanas: '10–12', subtitulo: 'Plan Profesional · integración completa · 10–12 sem' },
  { ref: 'GALAVAIL-EZUS-2026-PROP-B', tierKey: 'estandar', tierLabel: 'Plan Estándar', precio: 8500, semanas: '8–10', subtitulo: 'Plan Estándar · recomendado · 8–10 sem' },
  { ref: 'GALAVAIL-EZUS-2026-PROP-C', tierKey: 'esencial', tierLabel: 'Plan Esencial', precio: 7000, semanas: '6–8', subtitulo: 'Plan Esencial · alcance acotado · 6–8 sem' },
].forEach(({ ref, subtitulo, tierKey, tierLabel, precio, semanas }) => {
  const { data } = load(ref);
  data.proyectoSubtitulo = subtitulo;
  data.proyectoDesc = galavailCombined(GALAVAIL_INTRO, { precio, semanas, tierLabel, tierKey });
  data.notas = galavailNotas(tierLabel, precio, null);
  save(ref, data);
});

// —— Galavail DUAL ——
[
  {
    ref: 'GALAVAIL-EZUS-2026-EC-DUAL-A',
    planLabel: 'Plan Profesional',
    semanas: '10–12',
    p1: 3600,
    p2: 2400,
    total: 6000,
    impl: [
      'PHP en VPS, base de datos de trazabilidad, reintentos y alertas',
      'Ambiente de pruebas + producción; mapeo incluido en ambos proyectos',
      'Soporte post-lanzamiento: 30 días',
    ],
  },
  {
    ref: 'GALAVAIL-EZUS-2026-EC-DUAL-B',
    planLabel: 'Plan Estándar',
    semanas: '8–10',
    p1: 3000,
    p2: 2000,
    total: 5000,
    impl: [
      'PHP en VPS del cliente; cron ≥ 60 s; control anti-duplicados',
      'Logs y alerta por correo si falla un envío; dos módulos en el mismo servidor',
      'Soporte post-lanzamiento: 15 días',
    ],
  },
  {
    ref: 'GALAVAIL-EZUS-2026-EC-DUAL-C',
    planLabel: 'Plan Esencial',
    semanas: '6–8',
    p1: 2500,
    p2: 1700,
    total: 4200,
    impl: [
      'PHP directo en VPS; cron ≥ 60 s; registro básico de ejecución',
      'Mapeo inicial incluido; alcance fijo',
      'Soporte post-lanzamiento: 7 días',
    ],
  },
].forEach(({ ref, planLabel, semanas, p1, p2, total, impl }) => {
  const { data } = load(ref);
  data.proyectoSubtitulo = `Dos proyectos en una cotización · ${planLabel}`;
  data.proyectoDesc = galavailDual({
    planLabel,
    semanas,
    p1Usd: p1,
    p2Usd: p2,
    totalUsd: total,
    implLines: impl,
  });
  save(ref, data);
});

// —— Venus (descripciones en build-venus-joma; parche directo refs clave) ——
{
  const { data } = load('VENUS-PLASTICAUCHO-2026-EC-PARTNER-CLIENTE');
  data.proyectoDesc = venusRetainerClienteDesc();
  save('VENUS-PLASTICAUCHO-2026-EC-PARTNER-CLIENTE', data);
}
{
  const { data } = load('VENUS-PLASTICAUCHO-2026-EC-PARTNER-PARTNER');
  data.proyectoDesc = venusRetainerPartnerDesc();
  save('VENUS-PLASTICAUCHO-2026-EC-PARTNER-PARTNER', data);
}
{
  const { data } = load('VENUS-PLASTICAUCHO-2026-EC-DIAG-CLIENTE');
  data.proyectoDesc = venusDiagClienteDesc();
  save('VENUS-PLASTICAUCHO-2026-EC-DIAG-CLIENTE', data);
}
{
  const { data } = load('VENUS-PLASTICAUCHO-2026-EC-DIAG-PARTNER');
  data.proyectoDesc = venusDiagPartnerDesc();
  save('VENUS-PLASTICAUCHO-2026-EC-DIAG-PARTNER', data);
}

{
  const { data } = load('VENUS-PLASTICAUCHO-2026-EC-PLUS-CLIENTE');
  data.proyectoDesc = venusPlusClienteDesc();
  save('VENUS-PLASTICAUCHO-2026-EC-PLUS-CLIENTE', data);
}
{
  const { data } = load('VENUS-PLASTICAUCHO-2026-EC-PLUS-PARTNER');
  data.proyectoDesc = venusPlusPartnerDesc();
  save('VENUS-PLASTICAUCHO-2026-EC-PLUS-PARTNER', data);
}

console.log('\nDescripciones actualizadas. Regenerar HTML: node scripts/regenerate-all-outputs.js');
