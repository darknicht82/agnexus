/**
 * Galavail / Hiro — EC-DUAL PARTNER + CLIENTE + alias legacy EC-DUAL-{A,B,C}
 * Uso: node scripts/build-galavail-hiro-cotizaciones.js
 */
const fs = require('fs');
const path = require('path');
const {
  galavailDual,
  galavailDualPartnerNotas,
  galavailDualClienteNotas,
  galavailClienteGarantia,
  galavailClienteCondicionesComerciales,
} = require('../lib/proforma-desc');

const OUT = path.join(__dirname, '..', 'cotizaciones');
const HIRO_EMPRESA = 'Ingenio Web Total';
const HIRO_NOMBRE = 'Hiroyoshi Tanaka';
const CLIENTE_EMPRESA = 'Agencia de turismo (Galavail · EZus · Contifico)';

const TIERS = {
  A: {
    suffix: 'A',
    planLabel: 'Plan Profesional',
    semanas: '10–12',
    partner: { total: 6000, p1: 3600, p2: 2400 },
    cliente: { total: 8000, p1: 4800, p2: 3200 },
    implPartner: [
      'PHP en VPS, base de datos de trazabilidad, reintentos y alertas',
      'Ambiente de pruebas + producción; mapeo incluido en ambos proyectos',
      'Soporte post-lanzamiento: 30 días',
    ],
    implCliente: [
      'Middleware en VPS con trazabilidad, reintentos y alertas por correo',
      'Ambiente de pruebas y producción; mapeo de campos en ambos flujos',
      'Soporte post-lanzamiento: 30 días calendario',
    ],
    soporteSemana: 'Soporte 30 días (incluido)',
    soporteDias: '30 días',
    soporteIncidentesDias: 14,
    garantiaDefectosDias: 30,
    hitosResumen: '50% al firmar e iniciar · 30% con Proyecto 1 (CRM) operativo y verificado · 20% con Proyecto 2 en producción y documentación entregada',
    hitosIntro: 'Integración dual — hitos 50/30/20 (Plan Profesional).',
    soporteEntregable:
      '14 días incidentes Lun–Vie + 30 días garantía por defectos (detalle en sección Garantía y Soporte)',
    precioEtiquetaPartner: 'Fee subcontrato — dos integraciones',
    precioEtiquetaCliente: 'Inversión total — dos integraciones',
    hitos: [
      { nombre: 'Anticipo — inicio (ambos proyectos)', porcentaje: 50, condicion: 'Firma + credenciales Galavail, EZus y Contifico' },
      { nombre: 'Proyecto 1 operativo (CRM)', porcentaje: 30, condicion: 'Galavail→EZus verificado con casos de prueba acordados' },
      { nombre: 'Cierre — Proyecto 2 en producción', porcentaje: 20, condicion: 'EZus→Contifico emitiendo correctamente + documentación entregada' },
    ],
    entregablesShared: [
      { nombre: '【Compartido】 Staging, producción y documentación', desc: 'Ambiente de pruebas + producción; VPS PHP 8.1+; capacitación remota 1 h; guía de operación', opcional: false },
      { nombre: '【Compartido】 Soporte post-lanzamiento', desc: '14 días incidentes Lun–Vie + 30 días garantía por defectos (ver sección Garantía y Soporte)', opcional: false },
    ],
    p1Op: 'BD trazabilidad, anti-duplicados, reintentos automáticos, logs, alertas; cron ≥ 60 s; deltas',
    p2Detalle: 'Clientes y facturación electrónica desde EZus · validación fiscal · 3–5 semanas',
    noStagingExclude: true,
  },
  B: {
    suffix: 'B',
    planLabel: 'Plan Estándar',
    semanas: '8–10',
    partner: { total: 5000, p1: 3000, p2: 2000 },
    cliente: { total: 6750, p1: 4050, p2: 2700 },
    implPartner: [
      'PHP en VPS del cliente; cron ≥ 60 s; control anti-duplicados',
      'Logs y alerta por correo si falla un envío; dos módulos en el mismo servidor',
      'Soporte post-lanzamiento: 14 días incidentes + 30 días garantía por defectos',
    ],
    implCliente: [
      'Integración PHP en VPS; cron ≥ 60 s; anti-duplicados y logs',
      'Alertas por correo; dos módulos en el mismo servidor',
      'Soporte post-lanzamiento: 14 días incidentes + 30 días garantía por defectos',
    ],
    soporteSemana: 'Soporte 14+30 días (incluido)',
    soporteDias: '30 días',
    soporteIncidentesDias: 14,
    garantiaDefectosDias: 30,
    hitosResumen:
      '50% al firmar e iniciar · 30% con Proyecto 1 (CRM) operativo y verificado · 20% con Proyecto 2 en producción y documentación entregada',
    hitosIntro: 'Integración dual — hitos 50/30/20 (Plan Estándar).',
    soporteEntregable:
      '14 días incidentes Lun–Vie + 30 días garantía por defectos (detalle en sección Garantía y Soporte)',
    precioEtiquetaPartner: 'Fee subcontrato — dos integraciones',
    precioEtiquetaCliente: 'Inversión total — dos integraciones',
    hitos: [
      { nombre: 'Anticipo — inicio (ambos proyectos)', porcentaje: 50, condicion: 'Firma + credenciales Galavail, EZus y Contifico' },
      { nombre: 'Proyecto 1 operativo (CRM)', porcentaje: 30, condicion: 'Galavail→EZus verificado con casos de prueba acordados' },
      { nombre: 'Cierre — Proyecto 2 en producción', porcentaje: 20, condicion: 'EZus→Contifico emitiendo correctamente + documentación entregada' },
    ],
    entregablesShared: [
      { nombre: '【Compartido】 Instalación y documentación', desc: 'VPS PHP 8.1+, cron, configuración segura, guía de operación para ambos flujos', opcional: false },
      { nombre: '【Compartido】 Soporte post-lanzamiento', desc: '14 días incidentes Lun–Vie + 30 días garantía por defectos (ver sección Garantía y Soporte)', opcional: false },
    ],
    p1Op: 'Tabla anti-duplicados, logs, email en error; intervalo mínimo 60 s entre corridas; solo procesar cambios (deltas)',
    p2Detalle: 'Clientes y facturación electrónica desde EZus · reglas fiscales acordadas · 3–5 semanas',
    noStagingExclude: false,
  },
  C: {
    suffix: 'C',
    planLabel: 'Plan Esencial',
    semanas: '6–8',
    partner: { total: 4200, p1: 2500, p2: 1700 },
    cliente: { total: 5750, p1: 3400, p2: 2350 },
    implPartner: [
      'PHP directo en VPS; cron ≥ 60 s; registro básico de ejecución',
      'Mapeo inicial incluido; alcance fijo',
      'Soporte post-lanzamiento: 7 días',
    ],
    implCliente: [
      'PHP en VPS; cron ≥ 60 s; registro de ejecución',
      'Mapeo inicial; alcance fijo al firmar',
      'Soporte post-lanzamiento: 7 días incidentes + 15 días garantía por defectos',
    ],
    soporteSemana: 'Soporte 7+15 días (incluido)',
    soporteDias: '15 días',
    soporteIncidentesDias: 7,
    garantiaDefectosDias: 15,
    hitosResumen: '60% al firmar e iniciar · 40% con ambos flujos en producción y documentación entregada',
    hitosIntro: 'Integración dual — hitos 60/40 (Plan Esencial).',
    soporteEntregable:
      '7 días incidentes Lun–Vie + 15 días garantía por defectos (detalle en sección Garantía y Soporte)',
    precioEtiquetaPartner: 'Fee subcontrato — dos integraciones',
    precioEtiquetaCliente: 'Inversión total — dos integraciones',
    hitos: [
      { nombre: 'Anticipo — inicio (ambos proyectos)', porcentaje: 60, condicion: 'Firma + credenciales Galavail, EZus y Contifico' },
      { nombre: 'Entrega — ambos flujos en producción', porcentaje: 40, condicion: 'Proyecto 1 y 2 probados (mín. 3 casos por flujo) + documentación' },
    ],
    entregablesShared: [
      { nombre: '【Compartido】 Instalación y documentación', desc: 'VPS PHP 8.1+, cron, guía de operación', opcional: false },
      { nombre: '【Compartido】 Soporte post-lanzamiento', desc: '7 días incidentes Lun–Vie + 15 días garantía por defectos (ver sección Garantía y Soporte)', opcional: false },
    ],
    p1Op: 'Anti-duplicados básico, log de ejecución; cron ≥ 60 s',
    p2Detalle: 'Facturación desde EZus · regla simple acordada · hasta 2 tipos comprobante SRI · 3–4 semanas',
    noStagingExclude: false,
    condicionExtra: 'Alcance fijo al firmar; campos o flujos extra se cotizan aparte',
  },
};

function entregablesCore(tier) {
  return [
    { nombre: '【Proyecto 1】 Mapeo Galavail ↔ EZus', desc: 'Alcance por escrito: campos, estados de reserva, ID externos; validación con ejemplo JSON tipo integración CRM existente (p. ej. Zoho)', opcional: false },
    { nombre: '【Proyecto 1】 Conector Galavail → EZus', desc: 'PHP + cron: consulta API Galavail (API Key/Token u OAuth), crea/actualiza clientes y proyectos en EZus sin duplicar', opcional: false },
    { nombre: '【Proyecto 1】 Operación CRM', desc: tier.p1Op, opcional: false },
    { nombre: '【Proyecto 2】 Mapeo EZus ↔ Contifico', desc: 'Campos para cliente y comprobante SRI; cuándo se factura (estado reserva/venta acordado); tipos de documento incluidos', opcional: false },
    { nombre: '【Proyecto 2】 Conector EZus → Contifico', desc: 'PHP + cron: emisión de facturas/comprobantes en Contifico según datos EZus y configuración POS/SRI del cliente', opcional: false },
    { nombre: '【Proyecto 2】 Operación fiscal', desc: tier.suffix === 'C' ? 'Validaciones básicas antes de emitir; logs' : 'Validaciones antes de emitir; logs y alertas; pruebas en sandbox SRI cuando aplique', opcional: false },
    ...tier.entregablesShared.map((e) =>
      e.nombre.includes('Soporte') && tier.soporteEntregable
        ? { ...e, desc: tier.soporteEntregable }
        : e,
    ),
  ];
}

function desglose(p1, p2, p2Detalle) {
  return [
    {
      partida: 'Proyecto 1 — Galavail → EZus (CRM)',
      detalle:
        'Reservas automáticas al CRM · mapeo incluido · API Key/OAuth · polling responsable (≥60 s) · 4–6 semanas · Precio sujeto a confirmar payload Galavail en primeros 5 días hábiles tras anticipo',
      monto: p1,
      unidad: 'único',
      subtotal: p1,
    },
    {
      partida: 'Proyecto 2 — EZus → Contifico (SRI)',
      detalle: p2Detalle,
      monto: p2,
      unidad: 'único',
      subtotal: p2,
    },
  ];
}

function semanas(tier) {
  const soporte = tier.soporteSemana;
  return [
    { desc: 'Kick-off: accesos Galavail (docs/API Key), EZus y Contifico; acuerdo de campos ambos proyectos' },
    { desc: 'Scout Galavail: endpoints y payload (con credenciales); arranque Proyecto 1' },
    { desc: 'Desarrollo y pruebas Galavail → EZus' },
    { desc: 'Ajustes CRM con cliente; inicio Proyecto 2 (mapeo fiscal)' },
    { desc: 'Desarrollo y pruebas EZus → Contifico (sandbox SRI)' },
    { desc: 'Prueba integral: reserva → EZus → Contifico' },
    { desc: 'Producción, cron, documentación' },
    { desc: soporte },
  ];
}

function noIncluye(tier) {
  const base = [
    'Contratar solo un proyecto sin el otro: usar las partidas del desglose; el total aplica si se ejecutan ambos',
    'Modificar el software Galavail, EZus o Contifico (solo integración vía API)',
    'VPS, dominio, SSL ni hosting mensual (cliente provee servidor)',
    'Panel web de administración o producto SaaS multi-agencia',
    'Sincronización bidireccional (escribir en Galavail desde EZus, etc.)',
    'Migración masiva de reservas o facturas históricas',
    'Capacitación presencial in situ',
    'Cesión total del código fuente (premium por escrito)',
  ];
  if (!tier.noStagingExclude) {
    base.splice(4, 0, 'Ambiente staging en servidor separado');
  }
  return base;
}

function condiciones(tier, audience) {
  const c = [
    'Son dos alcances distintos con precios en el desglose; la firma puede cubrir ambos o acordar por escrito ejecutar solo Proyecto 1 o solo Proyecto 2 al precio de su partida',
    `Plazo ${tier.semanas} semanas desde anticipo y credenciales completas`,
    'Galavail: API operativa (otros clientes ya integrados); requerimos API Key/Token u OAuth, ejemplo de payload/campos y contacto técnico',
    'Proyecto 1: si la API difiere del supuesto (sin JSON de referencia), se presenta ajuste de precio o alcance antes de continuar',
    'EZus: API key + usuario/contraseña; Contifico: API_KEY, API_TOKEN + POS/SRI',
    'Cron en producción: intervalo mínimo 60 segundos; backoff si API responde 429/5xx',
    'Retraso en accesos del cliente desplaza el calendario',
    'Licencia de uso de la instancia; núcleo reutilizable no cedido salvo acuerdo escrito',
  ];
  if (tier.condicionExtra) c.push(tier.condicionExtra);
  if (audience === 'partner') {
    c.push('Documento fee subcontrato A&G Develop → Ingenio Web Total; no sustituye contrato entre Hiro y agencia final');
  }
  return c;
}

function garantiaTier(tier) {
  return galavailClienteGarantia({
    soporteDias: tier.soporteIncidentesDias,
    garantiaDias: tier.garantiaDefectosDias,
  });
}

function buildDual(tierKey, audience) {
  const tier = TIERS[tierKey];
  const prices = audience === 'partner' ? tier.partner : tier.cliente;
  const impl = audience === 'partner' ? tier.implPartner : tier.implCliente;
  const refSuffix = audience === 'partner' ? 'PARTNER' : 'CLIENTE';
  const ref = `GALAVAIL-EZUS-2026-EC-DUAL-${tier.suffix}-${refSuffix}`;

  const subtituloPartner = `Subcontrato · dos proyectos en una cotización · ${tier.planLabel}`;
  const subtituloCliente = `Dos integraciones · ${tier.planLabel} · ${tier.semanas} sem`;

  return {
    ref,
    fecha: '2026-06-02',
    validez: '2026-07-15',
    moneda: 'USD',
    clienteNombre: audience === 'partner' ? HIRO_NOMBRE : 'Por definir',
    clienteEmpresa: audience === 'partner' ? HIRO_EMPRESA : CLIENTE_EMPRESA,
    clienteEmail: '',
    proyectoNombre: 'Integraciones Galavail · EZus · Contifico',
    proyectoSubtitulo: audience === 'partner' ? subtituloPartner : subtituloCliente,
    proyectoDesc: galavailDual({
      planLabel: tier.planLabel,
      semanas: tier.semanas,
      p1Usd: prices.p1,
      p2Usd: prices.p2,
      totalUsd: prices.total,
      implLines: impl,
    }),
    precioCore: prices.total,
    precioModelo: 'total',
    precioEtiqueta: audience === 'partner' ? tier.precioEtiquetaPartner : tier.precioEtiquetaCliente,
    precioMensualConcepto: 'Proyecto 1 (CRM) + Proyecto 2 (Contifico)',
    desgloseTotalLabel: 'Total (ambos proyectos)',
    desglosePrecio: desglose(prices.p1, prices.p2, tier.p2Detalle),
    adicionalActivo: false,
    adicionalNombre: '',
    adicionalPrecio: 0,
    entregablesCore: entregablesCore(tier),
    entregablesAdicional: [],
    noIncluye: noIncluye(tier),
    hitos: tier.hitos,
    semanas: semanas(tier),
    condiciones: condiciones(tier, audience),
    garantia: garantiaTier(tier),
    notas:
      audience === 'partner'
        ? galavailDualPartnerNotas(tier.planLabel, prices.p1, prices.p2, prices.total)
        : galavailClienteCondicionesComerciales({
            planLabel: tier.planLabel,
            hitosResumen: tier.hitosResumen,
            inicioPlazoExtra: '',
          }),
    ...(audience === 'cliente' ? { notasTitulo: 'Condiciones comerciales', hitosIntro: tier.hitosIntro } : {}),
  };
}

function write(ref, data) {
  const p = path.join(OUT, `${ref}.json`);
  fs.writeFileSync(p, JSON.stringify(data, null, 2) + '\n', 'utf8');
  console.log('✓', ref);
}

const refs = [];
for (const tierKey of ['A', 'B', 'C']) {
  const partner = buildDual(tierKey, 'partner');
  const cliente = buildDual(tierKey, 'cliente');
  write(partner.ref, partner);
  write(cliente.ref, cliente);
  refs.push(partner.ref, cliente.ref);

  // Alias legacy (misma cotización que PARTNER — compatibilidad docs previos)
  const legacyRef = `GALAVAIL-EZUS-2026-EC-DUAL-${tierKey}`;
  const legacy = { ...partner, ref: legacyRef };
  write(legacyRef, legacy);
  refs.push(legacyRef);
}

console.log(`\n${refs.length} JSON escritos. Siguiente: npm run descriptions:apply && npm run outputs:regenerate`);
