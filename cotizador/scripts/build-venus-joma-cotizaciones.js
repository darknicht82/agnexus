/**
 * Genera los 12 JSON Venus/Joma al estándar cotizador (modelo GALAVAIL-EZUS-2026-EC-A).
 * Uso: node scripts/build-venus-joma-cotizaciones.js
 */
const fs = require('fs');
const path = require('path');
const {
  venusRetainerClienteDesc,
  venusRetainerPartnerDesc,
  venusDiagClienteDesc,
  venusDiagPartnerDesc,
  venusPlusClienteDesc,
  venusPlusPartnerDesc,
} = require('../lib/proforma-desc');

const OUT = path.join(__dirname, '..', 'cotizaciones');

/** Emisión hoy (fecha local); validez +45 días (estándar proforma EC). */
function toYmd(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function cotizacionFechas() {
  const hoy = new Date();
  const validezDt = new Date(hoy);
  validezDt.setDate(validezDt.getDate() + 45);
  return { fecha: toYmd(hoy), validez: toYmd(validezDt) };
}

const base = (overrides) => ({
  ...cotizacionFechas(),
  moneda: 'USD',
  clienteEmail: '',
  adicionalActivo: false,
  adicionalNombre: '',
  adicionalPrecio: 0,
  entregablesAdicional: [],
  ...overrides,
});

// Venus: retainer mensual renovable (ciclo de 4 semanas).
const venusRetainerSemanas = (horasMes) => [
  { desc: `Semana 1: planificación del mes y revisión de backlog (retainer ${horasMes} h)` },
  { desc: `Semana 2: ejecución quick wins priorizados (retainer ${horasMes} h)` },
  { desc: `Semana 3: estabilidad/performance + coordinación TI/SAP (retainer ${horasMes} h)` },
  { desc: `Semana 4: cierre del mes e informe breve (retainer ${horasMes} h)` },
];

const venusEntregablesCore = (hMes) => [
  { nombre: 'Diagnóstico y baseline KPIs', desc: 'Informe ejecutivo, línea base SMART (SEO, uptime, SAP, conversión) y roadmap 12 meses acordado con TI', opcional: false },
  { nombre: 'Quick wins 90 días', desc: 'SEO técnico, UX incremental en home/PLP/PDP/checkout móvil, seguridad básica según backlog priorizado', opcional: false },
  { nombre: `Retainer ${hMes} h/mes`, desc: 'Soporte Magento, SEO técnico, estabilidad ~5k SKUs, parches menores y coordinación con TI Plasticaucho', opcional: false },
  { nombre: 'Informe KPI mensual', desc: 'Reporte mensual: SEO, tráfico orgánico, uptime, incidentes, horas consumidas y avance vs metas', opcional: false },
  { nombre: 'SLA de soporte e-commerce', desc: 'P1 crítico 4 h · P2 alto 12 h · P3 normal 24 h hábiles (Lun–Vie 9:00–18:00 hora Ecuador)', opcional: false },
  { nombre: 'Coordinación SAP Business One', desc: 'Revisión integración pedidos/stock en staging o logs acordados; metas ≥99,5% sync con acceso TI', opcional: false },
  { nombre: 'Comité trimestral (opcional)', desc: 'Sesión remota TI + negocio para priorizar backlog y validar KPIs (si el retainer se mantiene activo)', opcional: false },
];

const venusNoIncluye = [
  'Hosting, licencias Magento, SAP Business One, pasarelas de pago y costos de terceros',
  'Nuevas tiendas/marcas adicionales en el mismo Magento (se cotizan como proyecto separado)',
  'Contenido creativo masivo (fotografía, video, copywriting de campañas)',
  'Pentest formal certificado o auditoría legal de cumplimiento PCI (fuera de hardening básico)',
  'Horas fuera del banco mensual: USD 85/h con aprobación previa por escrito',
];

const venusCondiciones = (staging) => [
  'El servicio de acompañamiento es bajo retainer mensual (renovable) y comienza tras el diagnóstico o activación acordada',
  'Metas SAP-01 a SAP-03 requieren acceso staging o logs de integración y colaboración del equipo SAP de Plasticaucho',
  staging
    ? 'Para auditoría profunda y pruebas SAP se requiere ambiente staging espejo Magento y, si aplica, VPN'
    : 'Partner EC estándar puede iniciar con análisis externo; profundidad SAP mejora con acceso acordado en mes 1',
  'Cualquier funcionalidad, módulo o integración no descrita en entregables se cotiza como cambio de alcance',
  'Si existen otros proyectos paralelos sobre el mismo Magento, se coordinarán ventanas de staging por escrito con TI',
  'Scope creep, campañas paid o rediseño completo de tema se presupuestan aparte',
  'Cancelación del retainer: aviso con 15 días antes del siguiente ciclo',
];

const venusGarantia = [
  'SLA de soporte durante la vigencia del retainer mensual según severidad definida',
  '30 días post-cierre de cada quick win crítico: corrección de defectos dentro del alcance de ese entregable',
  'No cubre caídas por hosting del cliente, cambios de API SAP/Magento de terceros ni nuevos requisitos no previstos',
  'Soporte fuera del banco mensual: USD 85/hora o bolsa de horas acordada',
];

const hitos404020 = (labels) => [
  { nombre: labels[0], porcentaje: 40, condicion: labels[1] },
  { nombre: labels[2], porcentaje: 40, condicion: labels[3] },
  { nombre: labels[4], porcentaje: 20, condicion: labels[5] },
];

/** Precio mensual + desglose por ref (sin presentar “costo anual”). */
const PRICING = {
  'VENUS-PLASTICAUCHO-2026-EC-DIAG-PARTNER': {
    precioModelo: 'unico',
    precioEtiqueta: 'Fee subcontrato Dejabú — pago único',
    precioMensualConcepto: 'Diagnóstico 2 semanas · informe white-label',
    precioCore: 1000,
    desglosePrecio: [
      {
        partida: 'Diagnóstico Venus (tu costo partner)',
        detalle: 'SEO, UX, seguridad, KPIs baseline, roadmap',
        monto: 1000,
        unidad: 'único',
        subtotal: 1000,
      },
    ],
    desgloseTotalLabel: 'Total fee subcontrato',
  },
  'VENUS-PLASTICAUCHO-2026-EC-DIAG-CLIENTE': {
    precioModelo: 'unico',
    precioEtiqueta: 'Diagnóstico Plasticaucho — pago único',
    precioMensualConcepto: '2 semanas · sin compromiso de retainer',
    precioCore: 1500,
    desglosePrecio: [
      {
        partida: 'Diagnóstico estratégico venus.com.ec',
        detalle: 'Informe ejecutivo, KPIs SMART y sesión con TI/negocio',
        monto: 1500,
        unidad: 'único',
        subtotal: 1500,
      },
    ],
    desgloseTotalLabel: 'Total diagnóstico',
  },
  'VENUS-PLASTICAUCHO-2026-EC-PARTNER-PARTNER': {
    precioModelo: 'mensual',
    precioEtiqueta: 'Fee subcontrato mensual (Dejabú → AGNexus)',
    precioMensual: 625,
    precioMensualConcepto: 'Retainer mensual · 8 h/mes · Magento + SAP-aware',
    precioCore: 625,
    plazoTitulo: 'Ciclo mensual (renovable)',
    hitosIntro: 'Calendario de pago mensual; retainer renovable.',
    desglosePrecio: [
      {
        partida: 'Retainer mensual subcontrato',
        detalle: '8 h/mes · soporte, SEO técnico, coordinación TI/SAP',
        monto: 625,
        unidad: 'mes',
      },
    ],
    pagosMensuales: [
      { periodo: 'Mensual', monto: 625, condicion: 'Se factura al inicio de cada ciclo mensual' }
    ],
  },
  'VENUS-PLASTICAUCHO-2026-EC-PARTNER-CLIENTE': {
    precioModelo: 'mensual',
    precioEtiqueta: 'Retainer mensual Partner EC',
    precioMensual: 850,
    precioMensualConcepto: 'Retainer mensual · 8 h/mes · informe KPI mensual',
    precioCore: 850,
    plazoTitulo: 'Ciclo mensual (renovable)',
    hitosIntro: 'Calendario de pago mensual; diagnóstico se cotiza por separado (pago único).',
    desglosePrecio: [
      {
        partida: 'Retainer mensual Partner EC',
        detalle: '8 h/mes · soporte, mantenimiento y mejoras puntuales',
        monto: 850,
        unidad: 'mes',
      },
    ],
    pagosMensuales: [
      { periodo: 'Mensual', monto: 850, condicion: 'Se factura al inicio de cada ciclo mensual' }
    ],
  },
  'VENUS-PLASTICAUCHO-2026-EC-PLUS-PARTNER': {
    precioModelo: 'mensual',
    precioEtiqueta: 'Fee subcontrato Plus — cuota mensual',
    precioMensual: 958,
    precioMensualConcepto: 'Retainer mensual · 12 h/mes · staging + SAP profundo',
    precioCore: 958,
    plazoTitulo: 'Ciclo mensual (renovable)',
    hitosIntro: 'Calendario de pago mensual.',
    desglosePrecio: [
      {
        partida: 'Retainer mensual Plus (subcontrato)',
        detalle: '12 h/mes · staging + SAP profundo · hardening básico',
        monto: 958,
        unidad: 'mes',
      },
    ],
    pagosMensuales: [
      { periodo: 'Mensual', monto: 958, condicion: 'Se factura al inicio de cada ciclo mensual' }
    ],
  },
  'VENUS-PLASTICAUCHO-2026-EC-PLUS-CLIENTE': {
    precioModelo: 'mensual',
    precioEtiqueta: 'Retainer mensual Partner EC Plus',
    precioMensual: 1250,
    precioMensualConcepto: '12 h/mes · staging + SAP · comités trimestrales',
    precioCore: 1250,
    plazoTitulo: 'Ciclo mensual (renovable)',
    hitosIntro: 'Calendario de pago mensual; diagnóstico profundo se activa al iniciar el retainer Plus.',
    desglosePrecio: [
      {
        partida: 'Retainer mensual Plus',
        detalle: '12 h/mes · staging + SAP · hardening + KPIs',
        monto: 1250,
        unidad: 'mes',
      },
    ],
    pagosMensuales: [
      { periodo: 'Mensual', monto: 1250, condicion: 'Se factura al inicio de cada ciclo mensual' }
    ],
  },
  'JOMA-EC-2026-MVP-PARTNER': {
    precioModelo: 'total',
    precioEtiqueta: 'Inversión total del proyecto',
    precioMensualConcepto: '10–12 semanas · Escenario A base',
    precioCore: 7500,
    hitosIntro: 'Proyecto único — precio base Escenario A (multi-tienda).',
    desglosePrecio: [
      { partida: 'Reunión de arranque + staging', detalle: 'Accesos, tema hijo, inventario integraciones', monto: 1875, unidad: 'único', subtotal: 1875 },
      { partida: 'Tema funcional + catálogo', detalle: 'Home/PLP/PDP/checkout + ~740 SKUs / 6 categorías', monto: 3750, unidad: 'único', subtotal: 3750 },
      { partida: 'SAP básico + puesta en producción', detalle: 'Regresión pedido test, despliegue, soporte 7 días', monto: 1875, unidad: 'único', subtotal: 1875 },
    ],
    desgloseTotalLabel: 'Total implementación Esencial (subcontrato)',
  },
  'JOMA-EC-2026-MVP-CLIENTE': {
    precioModelo: 'total',
    precioEtiqueta: 'Inversión total del proyecto',
    precioMensualConcepto: '10–12 semanas · Escenario A base',
    precioCore: 10000,
    hitosIntro: 'Proyecto único — precio base Escenario A (multi-tienda).',
    desglosePrecio: [
      { partida: 'Reunión de arranque + staging', detalle: 'Workshop, accesos, tema hijo Joma', monto: 2500, unidad: 'único', subtotal: 2500 },
      { partida: 'Tema + catálogo', detalle: 'UX funcional + import ~740 SKUs', monto: 5000, unidad: 'único', subtotal: 5000 },
      { partida: 'Integraciones + puesta en producción', detalle: 'SAP regresión básica, soporte 7 días, garantía 30 días', monto: 2500, unidad: 'único', subtotal: 2500 },
    ],
    desgloseTotalLabel: 'Total implementación Esencial',
  },
  'JOMA-EC-2026-STD-PARTNER': {
    precioModelo: 'total',
    precioEtiqueta: 'Inversión total del proyecto',
    precioMensualConcepto: '14–16 semanas · Escenario A base',
    precioCore: 10500,
    hitosIntro: 'Proyecto único — hitos 40/40/20 (precio base Escenario A).',
    desglosePrecio: [
      { partida: 'Fase 1 — Reunión de arranque y diseño', detalle: 'Workshop, paridad UX joma.com.pe', monto: 2100, unidad: 'fase', subtotal: 2100 },
      { partida: 'Fase 2 — Tema y catálogo', detalle: 'Home, PLP, PDP, checkout + import', monto: 2100, unidad: 'fase', subtotal: 2100 },
      { partida: 'Fase 3 — Integraciones Venus', detalle: 'SAP/CRM/pagos/envíos + regresión', monto: 2100, unidad: 'fase', subtotal: 2100 },
      { partida: 'Fase 4 — SEO top 20', detalle: 'On-page + plan dominio/redirects', monto: 2100, unidad: 'fase', subtotal: 2100 },
      { partida: 'Fase 5 — Pruebas y puesta en producción', detalle: 'Matriz de pruebas, soporte 14 días, garantía 30 días', monto: 2100, unidad: 'fase', subtotal: 2100 },
    ],
    desgloseTotalLabel: 'Total implementación Estándar (subcontrato)',
  },
  'JOMA-EC-2026-STD-CLIENTE': {
    precioModelo: 'total',
    precioEtiqueta: 'Inversión total del proyecto',
    precioMensualConcepto: '14–16 semanas · Escenario A base',
    precioCore: 14000,
    hitosIntro: 'Proyecto único — hitos 40/40/20 (precio base Escenario A).',
    desglosePrecio: [
      { partida: 'Fase 1 — Reunión de arranque y diseño', detalle: 'Alcance firmado, paridad joma.com.pe', monto: 2800, unidad: 'fase', subtotal: 2800 },
      { partida: 'Fase 2 — Tema y catálogo', detalle: 'Plantillas + ~740 SKUs', monto: 2800, unidad: 'fase', subtotal: 2800 },
      { partida: 'Fase 3 — Integraciones', detalle: 'Réplica Venus + pruebas staging', monto: 2800, unidad: 'fase', subtotal: 2800 },
      { partida: 'Fase 4 — SEO top 20', detalle: 'URLs prioritarias (informe auditoría SEO)', monto: 2800, unidad: 'fase', subtotal: 2800 },
      { partida: 'Fase 5 — Pruebas y puesta en producción', detalle: 'Producción, soporte 14 días, garantía 30 días', monto: 2800, unidad: 'fase', subtotal: 2800 },
    ],
    desgloseTotalLabel: 'Total implementación Estándar',
  },
  'JOMA-EC-2026-PREM-PARTNER': {
    precioModelo: 'total',
    precioEtiqueta: 'Inversión total del proyecto',
    precioMensualConcepto: '16–18 sem + monitor SEO · Esc. A base',
    precioCore: 13000,
    hitosIntro: 'Proyecto único — implementación completa + soporte extendido (precio base Esc. A).',
    desglosePrecio: [
      { partida: 'Fases 1–4 — Implementación core', detalle: 'Tema, catálogo, integraciones, SEO, pruebas de aceptación', monto: 2100, unidad: 'fase', cantidad: 4, subtotal: 8400 },
      { partida: 'Fase 5 — Soporte y transferencia', detalle: '4 sem soporte + 8 h TI + runbook + garantía 60 días', monto: 2100, unidad: 'fase', subtotal: 2100 },
      { partida: 'Monitor SEO post-lanzamiento', detalle: '3 informes mensuales (90 días)', monto: 2500, unidad: 'único', subtotal: 2500 },
    ],
    desgloseTotalLabel: 'Total implementación Profesional (subcontrato)',
  },
  'JOMA-EC-2026-PREM-CLIENTE': {
    precioModelo: 'total',
    precioEtiqueta: 'Inversión total del proyecto',
    precioMensualConcepto: '16–18 sem + monitor SEO · Esc. A base',
    precioCore: 17000,
    hitosIntro: 'Proyecto único — implementación completa + soporte extendido (precio base Esc. A).',
    desglosePrecio: [
      { partida: 'Fases 1–4 — Implementación core', detalle: 'Tema, catálogo, integraciones, SEO, pruebas de aceptación', monto: 2800, unidad: 'fase', cantidad: 4, subtotal: 11200 },
      { partida: 'Fase 5 — Soporte y transferencia', detalle: '4 sem + runbook + 8 h TI + garantía 60 días', monto: 2800, unidad: 'fase', subtotal: 2800 },
      { partida: 'Monitor SEO post-lanzamiento', detalle: '3 informes mensuales (90 días)', monto: 3000, unidad: 'único', subtotal: 3000 },
    ],
    desgloseTotalLabel: 'Total implementación Profesional',
  },
};

function applyPricing(c) {
  const p = PRICING[c.ref];
  const merged = p ? { ...c, ...p } : c;
  const modelo = merged.precioModelo;
  // Ocultar totales solo cuando el headline es mensual (retainer / híbrido).
  if (modelo === 'mensual') {
    return {
      ...merged,
      desgloseHideSubtotals: true,
      desgloseHideTotales: true,
    };
  }
  return merged;
}

const cotizaciones = [
  base({
    ref: 'VENUS-PLASTICAUCHO-2026-EC-DIAG-PARTNER',
    clienteNombre: 'Juan',
    clienteEmpresa: 'Dejabú Agencia Multimedia',
    proyectoNombre: 'Diagnóstico e-commerce Zapatos Venus',
    proyectoSubtitulo: 'Subcontrato partner EC — Magento 2 + SAP B1',
    proyectoDesc: venusDiagPartnerDesc(),
    precioCore: 1000,
    entregablesCore: [
      { nombre: 'Auditoría SEO externa', desc: 'Meta titles/descriptions, schema Product, indexación, mapa de URLs prioritarias, Core Web Vitals estimados y gap vs benchmark', opcional: false },
      { nombre: 'UX e-commerce visible', desc: 'Heurísticas home, PLP, PDP y checkout móvil; hallazgos priorizados por impacto en conversión', opcional: false },
      { nombre: 'Seguridad y estabilidad (superficie)', desc: 'HTTPS, headers, señales de admin expuesto, TTFB muestral y errores HTTP en crawl controlado', opcional: false },
      { nombre: 'Informe ejecutivo + baseline KPIs', desc: 'Documento para presentación a Plasticaucho: metas SEO 72→85, +15% orgánico, uptime 99,5%, SAP ≥99,5%', opcional: false },
      { nombre: 'Roadmap 12 meses', desc: 'Fases diagnóstico, quick wins 90 días y retainer; recomendación Partner EC vs Plus', opcional: false },
      { nombre: 'Call alineación TI', desc: 'Sesión remota 60 min con contacto TI Plasticaucho (si disponible) para validar hipótesis SAP', opcional: false },
    ],
    noIncluye: [
      'Acceso staging Magento o auditoría profunda SAP (requiere accesos y alcance adicional)',
      'Implementación de correcciones — solo diagnóstico y recomendaciones',
      'Hosting, licencias Magento/SAP y costos de pasarelas',
      'Contenido creativo, campañas paid o proyecto Joma',
    ],
    hitos: [{ nombre: 'Anticipo — inicio', porcentaje: 100, condicion: 'Al confirmar orden de servicio Dejabú y autorización de análisis del sitio público' }],
    semanas: [
      { desc: 'Semana 1: crawl SEO/UX, seguridad externa, benchmark Marathon y recopilación datos públicos venus.com.ec' },
      { desc: 'Semana 2: redacción informe ejecutivo, baseline KPIs SMART, roadmap 12 meses y entrega white-label a Dejabú' },
    ],
    condiciones: [
      'Plazo cuenta desde anticipo recibido, no solo desde la firma',
      'Plasticaucho debe autorizar análisis del sitio público; GA4/GSC aceleran baseline si se comparten',
      'Trabajo de ejecución posterior se cotiza en propuesta Partner EC aparte',
      'Cliente final: Plasticaucho / Zapatos Venus; contratante frente a A&G Develop: Dejabú',
    ],
    garantia: [
      'Una ronda de aclaraciones sobre el informe (7 días calendario post-entrega) sin costo adicional',
      'No incluye soporte operativo ni SLA post-diagnóstico',
    ],
    notas: [
      'Inversión subcontrato partner: USD 1.000 (mil dólares americanos), impuestos según facturación aplicable',
      'Dejabú marca up comercial al cliente final (referencia diagnóstico cliente: USD 1.500)',
      'Aliado técnico: A&G Develop — Christian Aguirre',
    ],
  }),

  base({
    ref: 'VENUS-PLASTICAUCHO-2026-EC-DIAG-CLIENTE',
    clienteNombre: 'Por definir',
    clienteEmpresa: 'Plasticaucho / Zapatos Venus',
    proyectoNombre: 'Diagnóstico e-commerce Zapatos Venus',
    proyectoSubtitulo: 'Magento 2 + SAP Business One · venus.com.ec',
    proyectoDesc: venusDiagClienteDesc(),
    precioCore: 1500,
    entregablesCore: [
      { nombre: 'Auditoría SEO y visibilidad', desc: 'Estado actual (~72/100 baseline), oportunidades técnicas, schema producto y plan de mejora por fases', opcional: false },
      { nombre: 'UX y conversión (revisión externa)', desc: 'Home, categorías, ficha producto y checkout móvil; quick wins identificados con prioridad', opcional: false },
      { nombre: 'Seguridad y estabilidad', desc: 'Revisión HTTPS, headers, exposición admin y recomendaciones de hardening inicial', opcional: false },
      { nombre: 'Baseline KPIs y roadmap 12 meses', desc: 'Metas acordadas: SEO ≥85, +15% orgánico, uptime ≥99,5%, integración SAP ≥99,5% pedidos', opcional: false },
      { nombre: 'Benchmark competitivo', desc: 'Referencia e-commerce calzado EC (ej. Marathon) — brechas UX/SEO priorizadas', opcional: false },
      { nombre: 'Sesión de presentación', desc: 'Reunión remota 60 min con TI y negocio para revisar hallazgos y próximos pasos', opcional: false },
    ],
    noIncluye: [
      'Implementación de mejoras (contrato Partner EC aparte)',
      'Acceso profundo staging/SAP sin accesos y alcance adicional acordado',
      'Hosting, licencias, costos SAP o pasarelas',
      'Proyecto nueva marca Joma (cotización separada)',
    ],
    hitos: [{ nombre: 'Anticipo', porcentaje: 100, condicion: 'Al aprobar diagnóstico e iniciar trabajo (USD 1.500)' }],
    semanas: [
      { desc: 'Semana 1: análisis técnico externo, benchmark competitivo y recopilación de evidencias' },
      { desc: 'Semana 2: informe ejecutivo, KPIs baseline, roadmap y presentación a stakeholders' },
    ],
    condiciones: [
      'Inicio tras anticipo y autorización para analizar venus.com.ec',
      'Acceso a Google Analytics 4 y Search Console recomendado para baseline de tráfico y SEO',
      'Cualquier trabajo de ejecución posterior se cotiza en plan Partner EC (USD 10.500/año referencia)',
    ],
    garantia: [
      'Aclaraciones sobre el informe durante 7 días calendario post-entrega sin costo',
      'No incluye SLA de soporte continuo',
    ],
    notas: [
      'Inversión diagnóstico: USD 1.500 (pago único 100% anticipo)',
      'Recomendado antes del plan Partner EC (retainer mensual desde ~USD 850/mes desde el mes 2)',
      'Técnico: A&G Develop',
    ],
  }),

  base({
    ref: 'VENUS-PLASTICAUCHO-2026-EC-PARTNER-PARTNER',
    clienteNombre: 'Juan',
    clienteEmpresa: 'Dejabú Agencia Multimedia',
    proyectoNombre: 'Acompañamiento e-commerce Zapatos Venus',
    proyectoSubtitulo: 'Subcontrato Partner EC · retainer mensual · 8 h/mes · Magento + SAP',
    proyectoDesc: venusRetainerPartnerDesc(),
    precioCore: 625,
    entregablesCore: venusEntregablesCore(8),
    noIncluye: venusNoIncluye,
    hitos: hitos404020([
      'Anticipo — kick-off',
      'Al firmar y recibir 40% (USD 3.000); inicio mes 1 diagnóstico',
      'Informe semestral',
      'Mes 6: informe KPIs semestral aceptado por TI/negocio',
      'Cierre del periodo',
      'Mes 12: informe de cierre y validación de metas SMART del periodo',
    ]),
    semanas: venusRetainerSemanas(8),
    condiciones: venusCondiciones(false),
    garantia: venusGarantia,
    notas: [
      'Fee subcontrato mensual: ver “Inversión” y calendario de pagos',
      'Retainer mensual según alcance y prioridades del mes',
      'Cliente final: Plasticaucho / venus.com.ec',
      'Aliado técnico: A&G Develop',
    ],
  }),

  base({
    ref: 'VENUS-PLASTICAUCHO-2026-EC-PARTNER-CLIENTE',
    clienteNombre: 'Por definir',
    clienteEmpresa: 'Plasticaucho / Zapatos Venus',
    proyectoNombre: 'Acompañamiento e-commerce Zapatos Venus',
    proyectoSubtitulo: 'Magento 2 + SAP B1 · retainer mensual · acompañamiento e-commerce',
    proyectoDesc: venusRetainerClienteDesc(),
    precioCore: 850,
    entregablesCore: venusEntregablesCore(8),
    noIncluye: venusNoIncluye,
    hitos: hitos404020([
      'Anticipo — kick-off',
      '40% al firmar Partner EC (USD 4.200) e inicio diagnóstico mes 1',
      'Informe semestral',
      'Mes 6: revisión KPIs y plan Q3–Q4 aceptados',
      'Cierre del periodo',
      'Mes 12: informe de cierre entregado',
    ]),
    semanas: venusRetainerSemanas(8),
    condiciones: venusCondiciones(false),
    garantia: venusGarantia,
    notas: [
      'Retainer mensual Partner EC: ver calendario de pagos',
      'Diagnóstico previo (pago único) recomendado para propuesta de mejoras',
      'Válida hasta fecha del encabezado; precios USD; impuestos según acuerdo',
    ],
  }),

  base({
    ref: 'VENUS-PLASTICAUCHO-2026-EC-PLUS-PARTNER',
    clienteNombre: 'Juan',
    clienteEmpresa: 'Dejabú Agencia Multimedia',
    proyectoNombre: 'Acompañamiento e-commerce Zapatos Venus',
    proyectoSubtitulo: 'Subcontrato Partner EC Plus · retainer mensual · 12 h/mes · staging + SAP',
    proyectoDesc: venusPlusPartnerDesc(),
    precioCore: 958,
    entregablesCore: [
      ...venusEntregablesCore(12).slice(0, 2),
      { nombre: 'Diagnóstico profundo staging + SAP', desc: 'Auditoría en ambiente espejo: rendimiento catálogo, flujo pedido→SAP, logs y plan multi-tienda', opcional: false },
      ...venusEntregablesCore(12).slice(2),
      { nombre: 'Hardening seguridad inicial', desc: '2FA admin 100%, parches críticos Magento, checklist superficie y restore test documentado', opcional: false },
    ],
    noIncluye: venusNoIncluye,
    hitos: hitos404020([
      'Anticipo',
      '40% al firmar + acceso staging acordado (USD 4.600)',
      'Mes 6',
      'Informe semestral SAP/rendimiento aceptado',
      'Mes 12',
      'Cierre del periodo y entrega plan siguiente etapa',
    ]),
    semanas: venusRetainerSemanas(12),
    condiciones: venusCondiciones(true),
    garantia: venusGarantia,
    notas: [
      'Fee subcontrato Plus: ver cuota mensual',
      'Requiere staging espejo y contacto SAP para iniciar Plus',
      'A&G Develop',
    ],
  }),

  base({
    ref: 'VENUS-PLASTICAUCHO-2026-EC-PLUS-CLIENTE',
    clienteNombre: 'Por definir',
    clienteEmpresa: 'Plasticaucho / Zapatos Venus',
    proyectoNombre: 'Acompañamiento e-commerce Zapatos Venus',
    proyectoSubtitulo: 'Retainer mensual premium · staging + SAP B1 · 12 h/mes',
    proyectoDesc: venusPlusClienteDesc(),
    precioCore: 1250,
    entregablesCore: [
      { nombre: 'Diagnóstico profundo', desc: 'Staging, SAP B1, rendimiento catálogo, informe técnico y plan multi-tienda', opcional: false },
      { nombre: 'Retainer 12 h/mes', desc: 'Soporte, SEO, Magento, integraciones y evolución continua', opcional: false },
      { nombre: 'Quick wins ampliados', desc: '90 días con despliegue controlado desde staging a producción', opcional: false },
      { nombre: 'Hardening seguridad', desc: '2FA admin, parches críticos, reducción superficie y prueba de restore', opcional: false },
      { nombre: '12 informes KPI + 4 comités', desc: 'Gobernanza trimestral TI + negocio; métricas SAP cuando aplique', opcional: false },
      { nombre: 'Metas SMART completas', desc: 'SEO, SAP ≥99,5%, uptime, conversión checkout −5% vs baseline', opcional: false },
    ],
    noIncluye: venusNoIncluye,
    hitos: hitos404020([
      'Anticipo',
      'USD 6.000 (40%) — firma + acceso staging',
      'Mes 6',
      'USD 6.000 (40%) — informe semestral aceptado',
      'Mes 12',
      'USD 3.000 (20%) — cierre del periodo',
    ]),
    semanas: venusRetainerSemanas(12),
    condiciones: venusCondiciones(true),
    garantia: venusGarantia,
    notas: [
      'Retainer mensual Plus: USD 1.250/mes (incluye diagnóstico profundo al iniciar)',
      'Renovable por ciclos mensuales según necesidad',
    ],
  }),
];

// Joma helpers — tres planes (Esencial / Estándar / Profesional)
const JOMA_ESC_B_MULT = 1.25;
const JOMA_ESC_C_MULT = 1.55;

const JOMA_SEMANAS_BY_PLAN = {
  MVP: { a: '10–12 semanas', b: '13–15 semanas', c: '16–20 semanas' },
  STD: { a: '14–16 semanas', b: '17–19 semanas', c: '20–24 semanas' },
  PREM: {
    a: '16–18 semanas + monitor SEO 3 meses',
    b: '19–21 semanas + monitor SEO 3 meses',
    c: '22–26 semanas + monitor SEO 3 meses',
  },
};

function jomaEscenariosImplementacion(baseUsd, planKey) {
  const sem = JOMA_SEMANAS_BY_PLAN[planKey];
  const b = Math.round(baseUsd * JOMA_ESC_B_MULT);
  const c = Math.round(baseUsd * JOMA_ESC_C_MULT);
  return [
    {
      id: 'A',
      nombre: 'Multi-tienda en Magento Venus',
      resumen:
        'Mismo Magento en producción (venus.com.ec). Se crea website/store view Joma, se importan ~740 SKUs con visibilidad solo en Joma. Venus conserva su catálogo — no se borran productos en producción.',
      precioUsd: baseUsd,
      semanas: sem.a,
      recomendado: false,
      nota: 'Opción más económica y rápida si TI acepta convivencia de marcas en la misma instancia.',
    },
    {
      id: 'B',
      nombre: 'Clon Magento Venus (instancia Joma)',
      resumen:
        'Clonar código, base de datos y configuración de Venus a un servidor/ambiente separado para Joma. En el clon: eliminar catálogo y categorías Venus; conservar métodos de pago, envíos y módulos de integración ya operativos. Import Joma, diseño Joma, puesta en producción en dominio Joma. venus.com.ec no se toca.',
      precioUsd: b,
      semanas: sem.b,
      recomendado: false,
      nota: 'Alinea con “borrar productos y cargar Joma” sin riesgo a Venus. Requiere infra/hosting Joma y revalidación de integraciones en el clon (+25% vs Esc. A).',
    },
    {
      id: 'C',
      nombre: 'Magento nuevo desde cero',
      resumen:
        'Instalación Magento limpia (misma versión objetivo acordada con TI). Revisar e implementar integraciones SAP, CRM, pagos y envíos una a una. Mayor plazo; recomendado solo si TI exige stack separado sin clonar Venus.',
      precioUsd: c,
      semanas: sem.c,
      recomendado: false,
      nota: '“Revisar integraciones” implica re-implementación completa, no solo configuración (+55% vs Esc. A).',
    },
  ];
}

function jomaProyectoDesc({
  intro,
  alcance,
  inversionUsd,
  semanas,
}) {
  return [
    intro,
    '',
    'Alcance principal (independiente del escenario elegido con TI al inicio del proyecto):',
    ...alcance.map((b) => `- ${b}`),
    '',
    `Inversión base (Escenario A): USD ${inversionUsd.toLocaleString('en-US')}. Plazo de desarrollo: ${semanas}.`,
    '',
    'Integraciones incluidas en esta proforma: inventariar lo operativo en Venus (SAP, CRM, pagos, envíos) y dejarlo funcionando para Joma. No incluye desarrollo de CRM nuevo ni migración de plataforma.',
    '',
    'Arquitectura de implementación (Esc. A, B y C), inversión y plazos: ver tabla en la sección «Escenarios de implementación».',
  ].join('\n');
}

const JOMA_ALCANCE_COMUN = [
  'Catálogo ~740 SKUs en 6 categorías (import, atributos, visibilidad o limpieza según escenario A/B/C)',
  'Tema hijo Joma (referencia UX: joma.com.pe) en staging acordado con TI',
  'Puesta en producción controlada según escenario firmado con TI',
];

const jomaSemanasEsencial = () => [
  { desc: 'Reunión de arranque, accesos staging y definición catálogo (~740 SKUs, 6 categorías)' },
  { desc: 'Inventario integraciones Venus (documento) + plan mínimo para Joma' },
  { desc: 'Wireframes funcionales home, PLP y PDP' },
  { desc: 'Configuración tema hijo Joma y estructura de categorías' },
  { desc: 'Desarrollo home, PLP, PDP y checkout (UX funcional, sin paridad alta)' },
  { desc: 'Importación catálogo Joma' },
  { desc: 'Regresión SAP B1 en staging (pedido de prueba)' },
  { desc: 'Prueba de aceptación básica en staging con TI' },
  { desc: 'Ajustes finales pre-producción' },
  { desc: 'Puesta en producción tienda Joma' },
];

const jomaSemanasStd = () => [
  { desc: 'Reunión de arranque, accesos staging y definición catálogo' },
  { desc: 'Inventario integraciones Venus + plan de réplica para Joma' },
  { desc: 'Diseño alta fidelidad vs joma.com.pe' },
  { desc: 'Desarrollo home y PLP (paridad visual)' },
  { desc: 'PDP, checkout, mini-carrito y estados vacíos' },
  { desc: 'Import catálogo + reglas de visibilidad Joma' },
  { desc: 'Configuración integraciones Venus→Joma (SAP, CRM*, pagos, envíos) + regresión' },
  { desc: 'SEO top 20 on-page (URLs del informe de auditoría SEO)' },
  { desc: 'Documentación dominio y redirects' },
  { desc: 'Pruebas de aceptación formal: matriz de casos + validación TI' },
  { desc: 'Ajustes pre-producción en staging' },
  { desc: 'Integración / hardening final' },
  { desc: 'Puesta en producción tienda Joma' },
  { desc: 'Cierre documentación operativa y transferencia a TI' },
];

const JOMA_CLIENTE_EMPRESA = 'Venus / Joma Ecuador';

const jomaCondiciones = [
  'Escenario arquitectónico A, B o C se elige y firma en la reunión de arranque (tabla en esta proforma)',
  'El plazo de desarrollo comienza al recibir el anticipo del 40% y credenciales completas de staging Magento Venus',
  'joma.com.pe opera en WooCommerce/Elementor — la paridad es de experiencia de usuario en Magento, no una copia 1:1 de plugins',
  'El equipo TI de Venus valida la integración SAP; cambios en APIs de terceros quedan fuera de alcance',
  'Integraciones CRM: configuración del conector existente en Venus — no desarrollo ni migración de CRM',
  'Si existe otro trabajo paralelo sobre el mismo Magento, se coordinarán ventanas de staging por escrito con TI',
  'Funcionalidad no listada en entregables se cotiza como cambio de alcance',
  'Assets de marca (logo, paleta, tipografía) provistos por el cliente antes de la semana 3',
];

function jomaNotasCliente() {
  return [
    'Moneda: USD. Retenciones e IVA aplicables según normativa ecuatoriana y forma de facturación acordada con el cliente.',
    'El total en la sección Inversión corresponde al Escenario A (multi-tienda). Si en la reunión de arranque se elige Escenario B o C, el monto se ajusta según la tabla de escenarios antes de firmar.',
    'Pagos: 40% al firmar e iniciar el proyecto · 40% con pruebas de aceptación en staging aprobadas por TI · 20% al activar la tienda en producción (montos en la tabla de hitos).',
    'Inicio del plazo de desarrollo: anticipo recibido + accesos completos a staging Magento Venus. Vigencia de esta proforma: hasta la fecha indicada en el encabezado.',
    'Emisor: A&G Develop.',
  ];
}

function jomaNotasPartner(feeUsd) {
  return [
    `Fee subcontrato (Ingenio Web Total → A&G Develop): USD ${Number(feeUsd).toLocaleString('en-US')}.`,
    'Pagos alineados a hitos 40/40/20 de la sección Inversión (mismos triggers que el proyecto cliente).',
    'Markup al cliente final, contrato comercial Hiro–Venus y aspectos fiscales entre partes quedan fuera de este documento.',
    'Emisor: A&G Develop.',
  ];
}

const jomaHitos = (amt40) => hitos404020([
  'Anticipo — inicio de proyecto',
  `40% al firmar (USD ${amt40}) y entrega de accesos a staging`,
  'Pruebas de aceptación en staging aprobadas',
  'Tema, catálogo y SEO (si aplica) validados en staging por TI',
  'Puesta en producción',
  'Tienda Joma activa en producción e inicio del soporte post-lanzamiento',
]);

const JOMA_GARANTIA_EXCLUSION =
  'No cubre: cambios de alcance, APIs/hosting de terceros, contenido del cliente ni modificaciones en producción hechas por TI sin coordinación';

const jomaSemanasPremExtra = () => [
  { desc: 'Regresión ampliada de integraciones (casos borde acordados con TI)' },
  { desc: 'Runbook operativo y sesión de transferencia a TI (8 h capacitación remota)' },
];

/** soporteDias: respuesta prioritaria tras puesta en producción · garantiaDias: corrección de defectos del entregable */
function jomaPostGoLive(soporteDias, garantiaDias, extras = []) {
  const soporteLabel =
    soporteDias === 28 ? '28 días calendario (4 semanas)' : `${soporteDias} días calendario`;
  return [
    `Soporte post-lanzamiento: ${soporteLabel} desde la puesta en producción — atención prioritaria Lun–Vie para incidentes del alcance firmado`,
    `Garantía por defectos: ${garantiaDias} días calendario desde la puesta en producción — corrección sin costo de fallos atribuibles al entregable`,
    JOMA_GARANTIA_EXCLUSION,
    ...extras,
  ];
}

cotizaciones.push(
  base({
    ref: 'JOMA-EC-2026-MVP-PARTNER',
    clienteNombre: 'Por definir',
    clienteEmpresa: 'Ingenio Web Total',
    proyectoNombre: 'Joma Ecuador — Plan Esencial',
    proyectoSubtitulo: 'Subcontrato · tienda funcional · 10–12 sem',
    proyectoDesc: jomaProyectoDesc({
      intro:
        'Implementación funcional de Joma Ecuador sobre la base Magento de venus.com.ec: tienda operativa con identidad Joma, catálogo ~740 SKUs e integración SAP validada en staging. Incluye prueba de aceptación básica, soporte post-lanzamiento 7 días y garantía 30 días.',
      alcance: [
        ...JOMA_ALCANCE_COMUN,
        'Tema funcional (home, PLP, PDP, checkout) — paridad UX, no pixel-perfect',
        'Inventario integraciones Venus + regresión SAP B1 (pedido test)',
        'Prueba de aceptación básica en staging + puesta en producción',
        'Soporte post-lanzamiento 7 días + garantía por defectos 30 días',
      ],
      inversionUsd: 7500,
      semanas: '10–12 semanas',
    }),
    precioCore: 7500,
    escenariosImplementacion: jomaEscenariosImplementacion(7500, 'MVP'),
    entregablesCore: [
      { nombre: 'Reunión de arranque y alcance firmado', desc: 'Workshop, mapa catálogo, wireframes funcionales', opcional: false },
      { nombre: 'Ambiente staging', desc: 'Tema hijo Joma sin afectar producción Venus', opcional: false },
      { nombre: 'Catálogo (~740 SKUs, 6 cat.)', desc: 'Import y visibilidad store Joma', opcional: false },
      { nombre: 'Tema funcional', desc: 'Home, PLP, PDP, checkout responsive', opcional: false },
      { nombre: 'Integraciones', desc: 'Inventario Venus documentado + regresión SAP B1 pedido test', opcional: false },
      { nombre: 'Puesta en producción', desc: 'Despliegue en producción + soporte 7 días + garantía 30 días', opcional: false },
    ],
    noIncluye: [
      'Desarrollo, migración o licencias de CRM',
      'Paridad visual alta vs joma.com.pe',
      'Configuración/regresión completa CRM, pasarelas y envíos',
      'SEO top 20 implementado on-page',
      'Pruebas de aceptación formales con matriz de casos',
      'Hosting, licencias Magento/SAP',
    ],
    hitos: jomaHitos('3.000'),
    semanas: jomaSemanasEsencial(),
    condiciones: jomaCondiciones,
    garantia: jomaPostGoLive(7, 30),
    notas: jomaNotasPartner(7500),
    notasTitulo: 'Condiciones comerciales',
  }),

  base({
    ref: 'JOMA-EC-2026-MVP-CLIENTE',
    clienteNombre: 'Por definir',
    clienteEmpresa: JOMA_CLIENTE_EMPRESA,
    proyectoNombre: 'Joma Ecuador — Implementación Magento',
    proyectoSubtitulo: 'Alcance funcional · 10–12 semanas',
    proyectoDesc: jomaProyectoDesc({
      intro:
        'Implementación de Joma Ecuador sobre la base Magento de venus.com.ec: tienda operativa con branding Joma, catálogo importado y validación SAP en staging. Incluye prueba de aceptación básica, soporte post-lanzamiento 7 días y garantía 30 días.',
      alcance: [
        ...JOMA_ALCANCE_COMUN,
        'Tema funcional responsive (referencia joma.com.pe, sin pixel-perfect)',
        'Inventario integraciones Venus + regresión SAP B1',
        'Prueba de aceptación básica en staging + puesta en producción',
        'Soporte post-lanzamiento 7 días + garantía por defectos 30 días',
      ],
      inversionUsd: 10000,
      semanas: '10–12 semanas',
    }),
    precioCore: 10000,
    escenariosImplementacion: jomaEscenariosImplementacion(10000, 'MVP'),
    entregablesCore: [
      { nombre: 'Workshop y alcance', desc: 'Catálogo, categorías, criterios de aceptación básicos', opcional: false },
      { nombre: 'Tema hijo Joma', desc: 'Home, PLP, PDP, checkout funcional', opcional: false },
      { nombre: 'Catálogo (~740 SKUs, 6 categorías)', desc: 'Import y store view Joma', opcional: false },
      { nombre: 'Integraciones', desc: 'Inventario Venus + SAP B1 validado en staging', opcional: false },
      { nombre: 'Puesta en producción', desc: 'Tienda Joma activa + soporte 7 días + garantía 30 días', opcional: false },
    ],
    noIncluye: [
      'Desarrollo o migración de CRM',
      'Paridad visual alta vs joma.com.pe',
      'Configuración completa CRM, pasarelas y envíos',
      'SEO top 20 implementado',
      'Monitor SEO post-lanzamiento o capacitación TI extendida',
      'Contenido foto/video masivo',
      'Hosting, licencias Magento/SAP',
    ],
    hitos: jomaHitos('4.000'),
    semanas: jomaSemanasEsencial(),
    condiciones: jomaCondiciones,
    garantia: jomaPostGoLive(7, 30),
    notas: jomaNotasCliente(),
    notasTitulo: 'Condiciones comerciales',
  }),

  base({
    ref: 'JOMA-EC-2026-STD-PARTNER',
    clienteNombre: 'Por definir',
    clienteEmpresa: 'Ingenio Web Total',
    proyectoNombre: 'Joma Ecuador — Plan Estándar',
    proyectoSubtitulo: 'Subcontrato · paridad joma.com.pe · integraciones · SEO · 14–16 sem',
    proyectoDesc: jomaProyectoDesc({
      intro:
        'Implementación de Joma Ecuador: paridad UX vs joma.com.pe, revisión y configuración de integraciones operativas de Venus (SAP, CRM*, pagos, envíos), SEO top 20, pruebas de aceptación formal con TI, soporte post-lanzamiento 14 días y garantía 30 días. *CRM = configurar/probar el conector ya usado en Venus.',
      alcance: [
        ...JOMA_ALCANCE_COMUN,
        'Paridad visual alta home/PLP/PDP vs joma.com.pe (must/should, no pixel-perfect infinito)',
        'Réplica/config integraciones Venus→Joma (SAP, CRM*, pagos, envíos) + regresión ampliada',
        'SEO top 20 on-page + plan dominio/redirects',
        'Pruebas de aceptación formal con matriz + puesta en producción',
        'Soporte post-lanzamiento 14 días + garantía por defectos 30 días',
      ],
      inversionUsd: 10500,
      semanas: '14–16 semanas',
    }),
    precioCore: 10500,
    escenariosImplementacion: jomaEscenariosImplementacion(10500, 'STD'),
    entregablesCore: [
      { nombre: 'Reunión de arranque y diseño', desc: 'Workshop, paridad UX vs joma.com.pe, alcance firmado', opcional: false },
      { nombre: 'Tema alta fidelidad', desc: 'Home/PLP/PDP alineados a joma.com.pe', opcional: false },
      { nombre: 'Catálogo ~740 SKUs', desc: 'Import, atributos y visibilidad Joma', opcional: false },
      { nombre: 'Integraciones', desc: 'Inventario Venus + config/regresión SAP, CRM*, pagos, envíos (*conector existente)', opcional: false },
      { nombre: 'SEO top 20', desc: 'Implementación on-page URLs prioritarias', opcional: false },
      { nombre: 'Plan dominio', desc: 'Escenarios dominio/redirects documentados', opcional: false },
      { nombre: 'Pruebas de aceptación + puesta en producción', desc: 'Matriz de pruebas, validación TI, soporte 14 días, garantía 30 días', opcional: false },
    ],
    noIncluye: [
      'Desarrollo o migración de CRM',
      'Monitor SEO 3 meses post-lanzamiento',
      'Capacitación TI 8 h + runbook operativo',
      'Soporte post-lanzamiento superior a 14 días',
      'Hosting, licencias Magento/SAP',
    ],
    hitos: jomaHitos('4.200'),
    semanas: jomaSemanasStd(),
    condiciones: jomaCondiciones,
    garantia: jomaPostGoLive(14, 30, ['Un ciclo de ajustes SEO top 20 dentro de 30 días tras la puesta en producción']),
    notas: jomaNotasPartner(10500),
    notasTitulo: 'Condiciones comerciales',
  }),

  base({
    ref: 'JOMA-EC-2026-STD-CLIENTE',
    clienteNombre: 'Por definir',
    clienteEmpresa: JOMA_CLIENTE_EMPRESA,
    proyectoNombre: 'Joma Ecuador — Implementación Magento',
    proyectoSubtitulo: 'Alcance completo · integraciones y SEO · 14–16 semanas',
    proyectoDesc: jomaProyectoDesc({
      intro:
        'Implementación de Joma Ecuador con experiencia alineada a joma.com.pe, catálogo completo, integraciones Venus revisadas y validadas, SEO top 20, pruebas de aceptación formal con TI, soporte post-lanzamiento 14 días y garantía 30 días. El escenario arquitectónico A, B o C se define en la reunión de arranque.',
      alcance: [
        ...JOMA_ALCANCE_COMUN,
        'Paridad visual alta vs referencia joma.com.pe (componentes acordados)',
        'Integraciones Venus auditadas y configuradas/replicadas para Joma (SAP, CRM*, pagos, envíos)',
        'SEO top 20 + dominio/redirects documentados',
        'Pruebas de aceptación formal + puesta en producción',
        'Soporte post-lanzamiento 14 días + garantía por defectos 30 días',
      ],
      inversionUsd: 14000,
      semanas: '14–16 semanas',
    }),
    precioCore: 14000,
    escenariosImplementacion: jomaEscenariosImplementacion(14000, 'STD'),
    entregablesCore: [
      { nombre: 'Tema alta fidelidad', desc: 'Home, categorías, PDP, checkout responsive', opcional: false },
      { nombre: 'Catálogo + integraciones', desc: '~740 SKUs + SAP/CRM*/pagos/envíos validados (*conector existente)', opcional: false },
      { nombre: 'SEO top 20', desc: 'Meta, schema, URLs prioritarias', opcional: false },
      { nombre: 'Plan dominio / redirects', desc: 'Dos escenarios con pasos DNS', opcional: false },
      { nombre: 'Pruebas de aceptación + puesta en producción', desc: 'Matriz de pruebas, despliegue, soporte 14 días, garantía 30 días', opcional: false },
    ],
    noIncluye: [
      'Desarrollo o migración de CRM',
      'Monitor SEO 3 meses post-lanzamiento',
      'Capacitación TI 8 h + runbook operativo',
      'Soporte post-lanzamiento superior a 14 días',
      'Hosting, licencias Magento/SAP',
    ],
    hitos: jomaHitos('5.600'),
    semanas: jomaSemanasStd(),
    condiciones: jomaCondiciones,
    garantia: jomaPostGoLive(14, 30, ['Un ciclo de ajustes SEO top 20 dentro de 30 días tras la puesta en producción']),
    notas: jomaNotasCliente(),
    notasTitulo: 'Condiciones comerciales',
  }),

  base({
    ref: 'JOMA-EC-2026-PREM-PARTNER',
    clienteNombre: 'Por definir',
    clienteEmpresa: 'Ingenio Web Total',
    proyectoNombre: 'Joma Ecuador — Plan Profesional',
    proyectoSubtitulo: 'Subcontrato · lanzamiento + soporte 4 sem · monitor SEO · 16–18 sem',
    proyectoDesc: jomaProyectoDesc({
      intro:
        'Implementación completa de Joma Ecuador: paridad joma.com.pe, catálogo, integraciones Venus validadas, SEO top 20, pruebas de aceptación formal, soporte post-lanzamiento 4 semanas, garantía 60 días, monitor SEO 3 meses, capacitación TI 8 h y runbook.',
      alcance: [
        ...JOMA_ALCANCE_COMUN,
        'Paridad visual alta home/PLP/PDP vs joma.com.pe',
        'Integraciones Venus configuradas/replicadas (SAP, CRM*, pagos, envíos) + regresión ampliada',
        'SEO top 20 + dominio/redirects',
        'Pruebas de aceptación formal + puesta en producción',
        'Soporte post-lanzamiento 28 días (4 semanas) + garantía por defectos 60 días',
        'Monitor SEO 3 meses (3 informes mensuales)',
        'Capacitación TI 8 h + runbook operación Joma',
        'Regresión integraciones con casos borde acordados con TI',
      ],
      inversionUsd: 13000,
      semanas: '16–18 semanas + monitor SEO 3 meses',
    }),
    precioCore: 13000,
    escenariosImplementacion: jomaEscenariosImplementacion(13000, 'PREM'),
    entregablesCore: [
      { nombre: 'Reunión de arranque, diseño y catálogo', desc: 'Workshop, paridad joma.com.pe, ~740 SKUs', opcional: false },
      { nombre: 'Integraciones + SEO', desc: 'SAP/CRM*/pagos/envíos + SEO top 20 (*conector existente)', opcional: false },
      { nombre: 'Pruebas de aceptación + puesta en producción', desc: 'Matriz de pruebas, despliegue, soporte 4 semanas, garantía 60 días', opcional: false },
      { nombre: 'Monitor SEO 3 meses', desc: 'Rankings, indexación, CWV — 3 informes', opcional: false },
      { nombre: 'Capacitación TI 8 h', desc: 'Admin Magento, catálogo Joma, cache, rollback', opcional: false },
      { nombre: 'Runbook operación', desc: 'Transferencia documentada al equipo TI del cliente', opcional: false },
    ],
    noIncluye: [
      'Desarrollo o migración de CRM',
      'Retainer mensual post-proyecto',
      'Marketing digital continuo',
      'Hosting, licencias Magento/SAP',
    ],
    hitos: jomaHitos('5.200'),
    semanas: [...jomaSemanasStd(), ...jomaSemanasPremExtra()],
    condiciones: [
      ...jomaCondiciones,
      'Monitor SEO requiere acceso Google Search Console y Analytics',
      'Capacitación remota; onsite Quito no incluido salvo acuerdo',
    ],
    garantia: jomaPostGoLive(28, 60, ['Tres informes de monitor SEO durante 90 días tras la puesta en producción']),
    notas: jomaNotasPartner(13000),
    notasTitulo: 'Condiciones comerciales',
  }),

  base({
    ref: 'JOMA-EC-2026-PREM-CLIENTE',
    clienteNombre: 'Por definir',
    clienteEmpresa: JOMA_CLIENTE_EMPRESA,
    proyectoNombre: 'Joma Ecuador — Implementación Magento',
    proyectoSubtitulo: 'Alcance completo + transferencia a TI · 16–18 semanas',
    proyectoDesc: jomaProyectoDesc({
      intro:
        'Implementación completa de Joma Ecuador: paridad joma.com.pe, catálogo, integraciones validadas, SEO top 20, pruebas de aceptación formal, soporte post-lanzamiento 4 semanas, garantía 60 días, monitor SEO 3 meses, capacitación TI y runbook. Regresión ampliada de integraciones para cutover seguro.',
      alcance: [
        ...JOMA_ALCANCE_COMUN,
        'Paridad visual alta vs joma.com.pe',
        'Integraciones Venus (SAP, CRM*, pagos, envíos) + regresión ampliada',
        'SEO top 20 + dominio/redirects',
        'Pruebas de aceptación formal + puesta en producción',
        'Soporte post-lanzamiento 28 días (4 semanas) + garantía por defectos 60 días',
        'Monitor SEO 3 meses + capacitación TI 8 h + runbook',
      ],
      inversionUsd: 17000,
      semanas: '16–18 semanas + monitor SEO 3 meses',
    }),
    precioCore: 17000,
    escenariosImplementacion: jomaEscenariosImplementacion(17000, 'PREM'),
    entregablesCore: [
      { nombre: 'Reunión de arranque, tema y catálogo', desc: 'Paridad joma.com.pe, ~740 SKUs, staging', opcional: false },
      { nombre: 'Integraciones + SEO', desc: 'SAP/CRM*/pagos/envíos + SEO top 20', opcional: false },
      { nombre: 'Pruebas de aceptación + puesta en producción', desc: 'Soporte post-lanzamiento 4 semanas + garantía 60 días', opcional: false },
      { nombre: 'Monitor SEO 3 meses', desc: 'Posiciones, indexación, salud técnica', opcional: false },
      { nombre: 'Capacitación TI + runbook', desc: '8 h remotas + procedimientos operación', opcional: false },
    ],
    noIncluye: [
      'Desarrollo o migración de CRM',
      'Retainer mensual continuo post-proyecto',
      'Hosting, licencias Magento/SAP',
    ],
    hitos: jomaHitos('6.800'),
    semanas: [...jomaSemanasStd(), ...jomaSemanasPremExtra()],
    condiciones: [
      ...jomaCondiciones,
      'Monitor SEO requiere acceso Search Console / Analytics',
    ],
    garantia: jomaPostGoLive(28, 60, ['Tres informes de monitor SEO durante 90 días tras la puesta en producción']),
    notas: jomaNotasCliente(),
    notasTitulo: 'Condiciones comerciales',
  }),
);

function applyJomaPlazo(c) {
  if (!c.ref?.startsWith('JOMA-EC-2026-')) return c;
  const planKey = c.ref.includes('-MVP-') ? 'MVP' : c.ref.includes('-STD-') ? 'STD' : 'PREM';
  const soporte = { MVP: 7, STD: 14, PREM: 28 }[planKey];
  const plazo = JOMA_SEMANAS_BY_PLAN[planKey].a;
  const plazoNota =
    planKey === 'PREM'
      ? 'Tras la puesta en producción: soporte post-lanzamiento 28 días (4 semanas), monitor SEO 3 meses (3 informes mensuales) y capacitación TI 8 h — adicionales al plazo de desarrollo indicado arriba.'
      : `Tras la puesta en producción: soporte post-lanzamiento ${soporte} días calendario — adicional al plazo de desarrollo indicado arriba.`;
  return {
    ...c,
    plazoEntrega: plazo,
    plazoTitulo: `Referencial · ${plazo}`,
    plazoNota,
  };
}

for (const c of cotizaciones.map(applyPricing).map(applyJomaPlazo)) {
  const file = path.join(OUT, `${c.ref}.json`);
  fs.writeFileSync(file, JSON.stringify(c, null, 2) + '\n', 'utf8');
  console.log('✓', c.ref + '.json');
}

console.log(`\n${cotizaciones.length} cotizaciones escritas en ${OUT}`);
