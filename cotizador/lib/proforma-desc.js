/** Textos estructurados para proyectoDesc (saltos \\n reales; el renderer HTML los formatea). */

function joinBlocks(...blocks) {
  return blocks.filter(Boolean).join('\n\n');
}

/** Encabezado + viñetas en un solo bloque (evita listas de un ítem). */
function section(heading, bullets) {
  const lines = [heading, ...bullets.map((b) => (b.startsWith('-') ? b : `- ${b}`))];
  return lines.join('\n');
}

function galavailObjetivo() {
  return section('Objetivo de negocio:', [
    'Eliminar la captura manual de la misma reserva en tres sistemas.',
    'Mantener clientes y proyectos actualizados en EZus desde Galavail.',
    'Emitir comprobantes en Contifico alineados a lo registrado en EZus.',
  ]);
}

function galavailAlcanceCombined(tier) {
  const base = [
    'Análisis de APIs y mapeo de campos (referencia integración CRM previa, p. ej. Zoho).',
    'Integración Galavail → EZus: reservas a clientes y proyectos en CRM.',
    'Integración EZus → Contifico: clientes, catálogo si aplica y comprobante SRI.',
    'Base de datos, control anti-duplicados, logs y alertas por correo en fallos.',
    'Implementación en PHP sobre VPS del cliente; cron con intervalo mínimo 60 s.',
  ];
  if (tier === 'profesional') {
    base.push('Ambiente de pruebas y producción, documentación y capacitación remota (1 h).');
    base.push('Soporte post-lanzamiento: 30 días calendario.');
  } else if (tier === 'estandar') {
    base.push('Ambiente de pruebas y producción; documentación de operación.');
    base.push('Soporte post-lanzamiento: 15 días calendario.');
  } else {
    base.push('Despliegue en producción con registro básico de ejecución.');
    base.push('Soporte post-lanzamiento: 7 días calendario.');
  }
  return section('Alcance incluido:', base);
}

function galavailCombined(intro, { precio, semanas, tierLabel, tierKey }) {
  return joinBlocks(
    intro,
    galavailObjetivo(),
    galavailAlcanceCombined(tierKey),
    `Inversión total (${tierLabel}): USD ${Number(precio).toLocaleString('en-US')}. Duración estimada: ${semanas} semanas desde anticipo y credenciales completas.`,
  );
}

function galavailDual({ planLabel, semanas, p1Usd, p2Usd, totalUsd, implLines }) {
  return joinBlocks(
    `Dos integraciones contratables en un solo documento (${planLabel}), con precio desglosado por proyecto.`,
    galavailObjetivo(),
    section('Proyecto 1 — CRM (Galavail → EZus):', [
      'Lectura de reservas vía API Galavail (API Key/Token u OAuth).',
      'Creación y actualización de clientes y proyectos en EZus sin duplicar registros.',
      'Mapeo de campos incluido; validación con ejemplo JSON de integración existente.',
    ]),
    section('Proyecto 2 — Facturación (EZus → Contifico):', [
      'Toma de datos acordados en EZus para emitir comprobantes electrónicos SRI.',
      'Validaciones previas a emitir; pruebas en sandbox cuando aplique.',
      'Reglas fiscales y tipos de documento definidos en alcance firmado.',
    ]),
    section('Implementación compartida:', implLines),
    `Inversión total: USD ${Number(totalUsd).toLocaleString('en-US')} (Proyecto 1: USD ${Number(p1Usd).toLocaleString('en-US')} · Proyecto 2: USD ${Number(p2Usd).toLocaleString('en-US')}). Duración estimada: ${semanas} semanas.`,
  );
}

function galavailNotas(planName, precio, extra) {
  const lines = [
    `Inversión total — ${planName}: USD ${Number(precio).toLocaleString('en-US')}.`,
    'Incluye flujos Galavail→EZus y EZus→Contifico salvo que el desglose indique un solo proyecto.',
    'Válida hasta la fecha del encabezado; precios en USD.',
  ];
  if (extra) lines.splice(2, 0, extra);
  return lines;
}

function galavailDualPartnerNotas(planName, p1, p2, total) {
  return [
    `Total ${planName} (subcontrato): USD ${Number(total).toLocaleString('en-US')} = P1 USD ${Number(p1).toLocaleString('en-US')} + P2 USD ${Number(p2).toLocaleString('en-US')}.`,
    'Solo Proyecto 1 o solo Proyecto 2: precio de la partida correspondiente en el desglose.',
    'Precios fee A&G → Ingenio Web Total; Hiro define margen hacia la agencia final.',
    'Válida hasta la fecha del encabezado.',
  ];
}

function galavailDualClienteNotas(planName, p1, p2, total) {
  return [
    `Inversión ${planName}: USD ${Number(total).toLocaleString('en-US')} (Proyecto 1 USD ${Number(p1).toLocaleString('en-US')} · Proyecto 2 USD ${Number(p2).toLocaleString('en-US')}).`,
    'Puede contratarse un solo proyecto al precio de su fila en el desglose.',
    'Incluye mapeo de campos y soporte post-lanzamiento según plan.',
    'Válida hasta la fecha del encabezado; precios en USD.',
  ];
}

/** Garantía + soporte post-entrega (formato Joma, adaptado integraciones). */
function galavailClienteGarantia({ soporteDias, garantiaDias }) {
  const lines = [
    `Soporte post-lanzamiento: ${soporteDias} días calendario desde la puesta en producción de los flujos contratados — atención prioritaria Lun–Vie para incidentes del alcance firmado`,
    `Garantía por defectos: ${garantiaDias} días calendario desde la puesta en producción — corrección sin costo de fallos atribuibles al entregable`,
    'No cubre: cambios de alcance, APIs o políticas de Galavail/EZus/Contifico, VPS/hosting del cliente, migraciones históricas ni cambios en producción (cron, credenciales, firewall) hechos sin coordinación',
  ];
  return lines;
}

/** Condiciones comerciales (notasTitulo en proforma cliente). */
function galavailClienteCondicionesComerciales({
  planLabel,
  hitosResumen,
  inicioPlazoExtra,
}) {
  return [
    'Moneda: USD. Retenciones e IVA aplicables según normativa ecuatoriana y forma de facturación acordada con el cliente.',
    `El total en la sección Inversión corresponde al ${planLabel} con ambos proyectos (Galavail→EZus y EZus→Contifico). Si se contrata solo Proyecto 1 o 2, el monto es el de la partida en el desglose, acordado por escrito antes de firmar.`,
    `Pagos: ${hitosResumen} (montos en la tabla de hitos).`,
    `Inicio del plazo de desarrollo: anticipo recibido + credenciales API Galavail, EZus y Contifico + VPS del cliente disponible${inicioPlazoExtra || ''}. Vigencia de esta proforma: hasta la fecha indicada en el encabezado.`,
    'Emisor: A&G Develop.',
  ];
}

function venusRetainerClienteDesc() {
  return joinBlocks(
    'Partnership e-commerce 12 meses para venus.com.ec (Magento 2 + SAP Business One, ~5.000 SKUs).',
    section('Cada mes incluye (4 pilares):', [
      'Soporte: SLA Lun–Vie 9–18 EC (incidentes Magento, checkout, señales SAP).',
      'Ejecución: quick wins y mejoras del backlog acordado con TI.',
      'Ideas: 3 propuestas proactivas por mes (SEO, UX, rendimiento, multi-tienda).',
      'Planificación: informe KPI mensual + comité trimestral + plan 90 días.',
    ]),
    'Mes 1: diagnóstico + baseline KPIs + reunión 60 min. Meses 2–12: retainer 8 h/mes.',
    'Inversión referencia: USD 10.500/año (diagnóstico USD 1.500 + USD 850/mes × 11). Nueva tienda/marca: add-on desde USD 12.000.',
  );
}

function venusRetainerPartnerDesc() {
  return joinBlocks(
    'Retainer 12 meses Plasticaucho / venus.com.ec (subcontrato Dejabú): soporte SLA, ejecución backlog, 3 ideas/mes, informe KPI + comité trimestral.',
    section('Entregables AGNexus:', [
      'Diagnóstico mes 1 (informe ejecutivo + baseline SMART).',
      '8 h/mes: Magento, SEO técnico, UX menor, estabilidad ~5k SKUs.',
      'Informe KPI mensual (día 5 hábil) — white-label Dejabú.',
    ]),
    'Metas año 1: SEO 72→≥85, +15% orgánico, uptime ≥99,5%, SAP pedidos ≥99,5% (con acceso).',
    'Fee partner año 1: USD 7.500. Cliente final sugerido: USD 10.500.',
  );
}

function venusDiagClienteDesc() {
  return joinBlocks(
    'Diagnóstico estratégico de venus.com.ec (~5.000 SKUs, Magento 2 + SAP Business One).',
    section('Incluye:', [
      'Auditoría SEO y visibilidad orgánica.',
      'Revisión UX móvil: home, categorías, ficha producto y checkout.',
      'Seguridad de superficie y estabilidad percibida.',
      'Benchmark frente a referentes e-commerce de calzado.',
    ]),
    'Entregables: informe ejecutivo, línea base KPIs SMART (12 meses), roadmap 3 escenarios y reunión 60 min.',
    'Duración: 2 semanas. Inversión: USD 1.500. Presentado por Dejabú · Aliado técnico: A&G Develop.',
  );
}

function venusDiagPartnerDesc() {
  return joinBlocks(
    'Diagnóstico inicial venus.com.ec para Plasticaucho (~5.000 SKUs, Magento 2 + SAP Business One).',
    section('Alcance:', [
      'Auditoría SEO on-page y técnica externa.',
      'UX home, categorías, PDP y checkout móvil.',
      'Seguridad de superficie y estabilidad percibida.',
      'Benchmark referentes calzado (p. ej. Marathon).',
    ]),
    'Entrega: informe ejecutivo white-label para Dejabú, baseline KPIs SMART y roadmap 12 meses.',
    'Duración: 2 semanas desde anticipo. Inversión subcontrato: USD 1.000.',
  );
}

function venusPlusClienteDesc() {
  return joinBlocks(
    'Retainer mensual premium para venus.com.ec (Magento 2 + SAP Business One).',
    section('Incluye:', [
      'Diagnóstico profundo en staging y validación integración SAP.',
      'Optimización de rendimiento con catálogo ~5.000 SKUs.',
      'Hardening de seguridad admin y soporte 12 h/mes.',
    ]),
    'Ideal cuando se requiere staging + SAP desde el inicio y preparar el backend para futuras tiendas.',
    'Referencia: USD 1.250/mes · 12 meses.',
  );
}

function venusPlusPartnerDesc() {
  return joinBlocks(
    'Retainer mensual Plus (subcontrato Dejabú) para Plasticaucho: staging Magento, validación SAP B1, rendimiento ~5.000 SKUs, hardening admin y coordinación TI/SAP.',
    section('Alcance:', [
      '12 horas mensuales de soporte y mejoras.',
      'Diagnóstico profundo en ambiente espejo cuando aplique.',
    ]),
    'Referencia cliente final: USD 1.250/mes.',
  );
}

module.exports = {
  joinBlocks,
  section,
  galavailCombined,
  galavailDual,
  galavailNotas,
  galavailDualPartnerNotas,
  galavailDualClienteNotas,
  galavailClienteGarantia,
  galavailClienteCondicionesComerciales,
  venusRetainerClienteDesc,
  venusRetainerPartnerDesc,
  venusDiagClienteDesc,
  venusDiagPartnerDesc,
  venusPlusClienteDesc,
  venusPlusPartnerDesc,
};
