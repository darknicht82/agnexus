const fs = require('fs');
const path = require('path');
const { getDirs, outputHtmlPath, ensureDirs } = require('./paths');
const { validateCotizacion } = require('./validate');

const esc = (s) =>
  (s || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
const fmt = (n) =>
  Number(n).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });

function formatProyectoDesc(text) {
  if (!text) return '';
  const stripMd = (s) => String(s).replace(/\*\*(.+?)\*\*/g, '$1');
  const normalized = stripMd(String(text)).replace(/\\n/g, '\n').trim();
  const blocks = normalized.split(/\n\n+/);

  return blocks
    .map((block) => {
      const lines = block
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      if (!lines.length) return '';

      const allBullets = lines.every((l) => /^[-•*]\s+/.test(l));
      if (allBullets) {
        const items = lines
          .map((l) => `<li>${esc(l.replace(/^[-•*]\s+/, ''))}</li>`)
          .join('');
        return `<ul class="pf-desc-list">${items}</ul>`;
      }

      if (lines.length === 1) {
        const line = lines[0];
        if (line.endsWith(':') && line.length < 80) {
          return `<p class="pf-desc-heading">${esc(line)}</p>`;
        }
        return `<p class="pf-desc">${esc(line)}</p>`;
      }

      let html = '';
      let bulletBuf = [];
      const flushBullets = () => {
        if (!bulletBuf.length) return;
        html += `<ul class="pf-desc-list">${bulletBuf.map((l) => `<li>${esc(l.replace(/^[-•*]\s+/, ''))}</li>`).join('')}</ul>`;
        bulletBuf = [];
      };

      for (const line of lines) {
        if (/^[-•*]\s+/.test(line)) {
          bulletBuf.push(line);
          continue;
        }
        flushBullets();
        if (line.endsWith(':') && line.length < 80) {
          html += `<p class="pf-desc-heading">${esc(line)}</p>`;
        } else {
          html += `<p class="pf-desc">${esc(line)}</p>`;
        }
      }
      flushBullets();
      return html;
    })
    .join('');
}

function fmtFecha(iso) {
  if (!iso) return '—';
  const d = new Date(iso + 'T12:00:00');
  return d.toLocaleDateString('es-EC', { day: 'numeric', month: 'long', year: 'numeric' });
}

function buildEscenariosTable(s) {
  const rows = s.escenariosImplementacion || [];
  if (!rows.length) return '';

  const body = rows
    .map((r) => {
      const nota = r.nota ? `<div style="font-size:11px;color:#64748b;margin-top:4px;">${esc(r.nota)}</div>` : '';
      return `<tr>
      <td style="font-weight:600;white-space:nowrap;">Esc. ${esc(r.id)}</td>
      <td><strong>${esc(r.nombre)}</strong><div style="font-size:12px;color:#475569;margin-top:4px;">${esc(r.resumen)}</div>${nota}</td>
      <td style="white-space:nowrap;text-align:right;font-weight:600;">USD ${fmt(r.precioUsd)}</td>
      <td style="white-space:nowrap;">${esc(r.semanas)}</td>
    </tr>`;
    })
    .join('');

  return `
    <table style="margin-top:12px;">
      <thead><tr><th>Esc.</th><th>Arquitectura</th><th>Inversión</th><th>Plazo</th></tr></thead>
      <tbody>${body}</tbody>
    </table>
    <p style="font-size:11px;color:#64748b;margin-top:8px;">Precio base de la proforma = Escenario A. Esc. B/C se confirman en la reunión de arranque con TI; el total y los hitos se ajustan antes de firmar.</p>`;
}

function buildDesgloseTable(s) {
  const rows = s.desglosePrecio || [];
  if (!rows.length) return '';

  const hideSubtotals = !!s.desgloseHideSubtotals;
  const hideTotales = !!s.desgloseHideTotales;

  const body = rows
    .map((d) => {
      const cant = d.cantidad != null ? d.cantidad : 1;
      const detalle = [
        d.detalle,
        d.unidad === 'mes' && cant > 1 ? `durante ${cant} meses` : '',
        d.unidad === 'único' ? 'pago único' : '',
      ]
        .filter(Boolean)
        .join(' · ');

      const tarifa = `$${fmt(d.monto)}${d.unidad === 'mes' ? ' <span style="color:#64748b;font-size:10px">/mes</span>' : ''}`;

      if (hideSubtotals) {
        return `<tr>
      <td><strong>${esc(d.partida)}</strong></td>
      <td>${esc(detalle)}</td>
      <td style="text-align:right;white-space:nowrap;">${tarifa}</td>
    </tr>`;
      }

      const sub =
        d.subtotal != null ? d.subtotal : d.unidad === 'mes' ? d.monto * cant : d.monto;

      return `<tr>
      <td><strong>${esc(d.partida)}</strong></td>
      <td>${esc(detalle)}</td>
      <td style="text-align:right;white-space:nowrap;">${tarifa}</td>
      <td style="text-align:right;font-weight:600;">$${fmt(sub)}</td>
    </tr>`;
    })
    .join('');

  const headerCols = hideSubtotals
    ? `<th style="background:#1e293b;color:#94a3b8;padding:8px 12px;text-align:left;">Partida</th>
      <th style="background:#1e293b;color:#94a3b8;padding:8px 12px;text-align:left;">Detalle</th>
      <th style="background:#1e293b;color:#94a3b8;padding:8px 12px;text-align:right;">Tarifa</th>`
    : `<th style="background:#1e293b;color:#94a3b8;padding:8px 12px;text-align:left;">Partida</th>
      <th style="background:#1e293b;color:#94a3b8;padding:8px 12px;text-align:left;">Detalle</th>
      <th style="background:#1e293b;color:#94a3b8;padding:8px 12px;text-align:right;">Tarifa</th>
      <th style="background:#1e293b;color:#94a3b8;padding:8px 12px;text-align:right;">Subtotal</th>`;

  const footer = hideTotales
    ? ''
    : (() => {
        const totalLabel = esc(s.desgloseTotalLabel || 'Total');
        return `<tfoot><tr style="background:#f0f9ff;">
      <td colspan="${hideSubtotals ? 2 : 3}" style="padding:10px 12px;text-align:right;font-weight:600;color:#1e3a5f;">${totalLabel}</td>
      <td style="padding:10px 12px;text-align:right;font-weight:700;color:#0f172a;">$${fmt(s.precioCore)} ${s.moneda}</td>
    </tr></tfoot>`;
      })();

  return `
  <table class="pf-desglose-table" style="margin-top:14px;width:100%;border-collapse:collapse;font-size:12px;">
    <thead><tr>
      ${headerCols}
    </tr></thead>
    <tbody>${body}</tbody>
    ${footer}
  </table>`;
}

function buildPagosMensualesTable(s) {
  const rows = s.pagosMensuales || [];
  if (!rows.length) return '';

  const body = rows
    .map(
      (p) => `<tr>
      <td style="font-weight:600;color:#0f172a;">${esc(p.periodo)}</td>
      <td style="text-align:right;color:#16a34a;font-weight:700;white-space:nowrap;">$${fmt(p.monto)} ${s.moneda}</td>
      <td>${esc(p.condicion || '')}</td>
    </tr>`
    )
    .join('');

  return `
  <table class="pf-payment-table" style="margin-top:16px;">
    <thead><tr><th>Pago</th><th style="text-align:right;">Monto</th><th>Condición</th></tr></thead>
    <tbody>${body}</tbody>
  </table>`;
}

function buildPrecioHeadline(s) {
  const modelo = s.precioModelo || 'total';
  if (modelo === 'mensual' && s.precioMensual != null) {
    return `
  <div class="pf-price-box">
    <div>
      <div class="pf-price-label">${esc(s.precioEtiqueta || 'Inversión mensual')}</div>
      <div class="pf-price-concept">${esc(s.precioMensualConcepto || s.proyectoSubtitulo)}</div>
    </div>
    <div class="pf-price-amount">
      <span class="pf-currency">${s.moneda}</span>
      <span class="pf-amount">${fmt(s.precioMensual)}</span>
      <div style="font-size:13px;color:#7dd3fc;font-weight:600;margin-top:6px;letter-spacing:0;">/ mes</div>
    </div>
  </div>`;
  }
  if (modelo === 'total' && s.precioCore != null) {
    return `
  <div class="pf-price-box">
    <div>
      <div class="pf-price-label">${esc(s.precioEtiqueta || 'Inversión total del proyecto')}</div>
      <div class="pf-price-concept">${esc(s.precioMensualConcepto || s.proyectoSubtitulo)}</div>
    </div>
    <div class="pf-price-amount">
      <span class="pf-currency">${s.moneda}</span>
      <span class="pf-amount">${fmt(s.precioCore)}</span>
    </div>
  </div>`;
  }
  if (modelo === 'unico') {
    return `
  <div class="pf-price-box">
    <div>
      <div class="pf-price-label">${esc(s.precioEtiqueta || 'Inversión — pago único')}</div>
      <div class="pf-price-concept">${esc(s.precioMensualConcepto || s.proyectoSubtitulo)}</div>
    </div>
    <div class="pf-price-amount">
      <span class="pf-currency">${s.moneda}</span>
      <span class="pf-amount">${fmt(s.precioCore)}</span>
    </div>
  </div>`;
  }
  if (modelo === 'proyecto_mensual' && s.precioMensual != null) {
    const meses = s.duracionMeses || s.precioMeses || 1;
    return `
  <div class="pf-price-box">
    <div>
      <div class="pf-price-label">${esc(s.precioEtiqueta || 'Cuota mensual durante ejecución')}</div>
      <div class="pf-price-concept">${esc(s.precioMensualConcepto || s.proyectoSubtitulo)} · ${meses} meses</div>
    </div>
    <div class="pf-price-amount">
      <span class="pf-currency">${s.moneda}</span>
      <span class="pf-amount">${fmt(s.precioMensual)}</span>
      <div style="font-size:13px;color:#7dd3fc;font-weight:600;margin-top:6px;">/ mes</div>
    </div>
  </div>`;
  }
  return `
  <div class="pf-price-box">
    <div>
      <div class="pf-price-label">Servicio completo</div>
      <div class="pf-price-concept">${esc(s.proyectoNombre)}</div>
    </div>
    <div class="pf-price-amount">
      <span class="pf-currency">${s.moneda}</span>
      <span class="pf-amount">${fmt(s.precioCore)}</span>
    </div>
  </div>`;
}

function buildPrecioBoxes(s) {
  let html = buildPrecioHeadline(s) + buildDesgloseTable(s);
  if (s.adicionalActivo) {
    const adicModelo = s.adicionalPrecioModelo || 'proyecto_mensual';
    const adicMensual = s.adicionalPrecioMensual;
    const adicLabel =
      adicModelo === 'proyecto_mensual' && adicMensual
        ? `${s.moneda} ${fmt(adicMensual)} / mes (módulo opcional)`
        : `${s.moneda} ${fmt(s.adicionalPrecio)}`;
    html += `
  <div class="pf-price-box" style="margin-top:10px;background:linear-gradient(135deg,#1e293b,#334155);">
    <div>
      <div class="pf-price-label">${esc(s.adicionalNombre)} — opcional</div>
      <div class="pf-price-concept">Contrato aparte · no incluido en cuota Venus</div>
    </div>
    <div class="pf-price-amount">
      <span style="font-size:14px;color:#e2e8f0;font-weight:600;">${adicLabel}</span>
    </div>
  </div>`;
  }
  return html;
}

function renderHtml(data, imgsRelPath) {
  const s = data;
  const precioTotalConAdicional = (s.precioCore || 0) + (s.adicionalPrecio || 0);

  const coreRows = (s.entregablesCore || [])
    .map(
      (e, i) => `
  <tr>
    <td>${i + 1}</td>
    <td><strong>${esc(e.nombre)}</strong>${e.opcional ? '<span class="tag-opt">opcional</span>' : ''}</td>
    <td>${esc(e.desc)}</td>
  </tr>`
    )
    .join('');

  const adicionalRows = (s.entregablesAdicional || [])
    .map(
      (e, i) => `
  <tr>
    <td>A${i + 1}</td>
    <td><strong>${esc(e.nombre)}</strong></td>
    <td>${esc(e.desc)}</td>
  </tr>`
    )
    .join('');

  const noIncluyeHTML = (s.noIncluye || [])
    .filter((x) => x.trim())
    .map((x) => `<li>${esc(x)}</li>`)
    .join('');
  const condicionesHTML = (s.condiciones || [])
    .filter((x) => x.trim())
    .map((x) => `<li>${esc(x)}</li>`)
    .join('');
  const garantiaHTML = (s.garantia || [])
    .filter((x) => x.trim())
    .map((x) => `<li>${esc(x)}</li>`)
    .join('');
  const notasHTML = (s.notas || [])
    .filter((x) => x.trim())
    .map((x) => `<li>${esc(x)}</li>`)
    .join('');

  function hitoRows(precio) {
    return (s.hitos || [])
      .map((h) => {
        const monto = (precio * h.porcentaje) / 100;
        return `<tr>
      <td>${esc(h.nombre)}</td>
      <td style="text-align:center;">${h.porcentaje}%</td>
      <td style="text-align:right;color:#16a34a;font-weight:600;">$${fmt(monto)} ${s.moneda}</td>
      <td>${esc(h.condicion)}</td>
    </tr>`;
      })
      .join('');
  }

  const semanasHTML = (s.semanas || [])
    .map(
      (sw, i) => `
  <div class="pf-timeline-item" data-week="${i + 1}">
    <div class="pf-week">Semana ${i + 1}</div>
    <div class="pf-week-desc">${esc(sw.desc)}</div>
  </div>`
    )
    .join('');

  const adicionalSection = s.adicionalActivo
    ? `
  <div style="margin-top:18px;">
    <div style="font-weight:700;font-size:12px;color:#1e3a5f;margin-bottom:8px;">
      ${esc(s.adicionalNombre)} — Adicional opcional
      <span class="tag-opt">+${s.moneda} ${fmt(s.adicionalPrecio)}</span>
    </div>
    <table>
      <thead><tr><th>#</th><th>Entregable</th><th>Descripción</th></tr></thead>
      <tbody>${adicionalRows}</tbody>
    </table>
  </div>`
    : '';

  const precioBoxes = buildPrecioBoxes(s);

  const hitoIntro = s.hitosIntro
    ? `<tr style="background:#f8fafc;"><td colspan="4" style="font-size:11px;color:#475569;padding:8px 12px;">${esc(s.hitosIntro)}</td></tr>`
    : '';

  const pagosMensualesSection = buildPagosMensualesTable(s);

  const hitoSection = pagosMensualesSection
    ? pagosMensualesSection
    : s.adicionalActivo
      ? `
  <table class="pf-payment-table" style="margin-top:16px;">
    <thead><tr><th>Hito de pago</th><th style="text-align:center;">%</th><th style="text-align:right;">Monto</th><th>Condición</th></tr></thead>
    <tbody>
      ${hitoIntro}
      ${hitoRows(s.precioCore)}
      ${hitoRows(precioTotalConAdicional)}
    </tbody>
  </table>`
      : `
  <table class="pf-payment-table" style="margin-top:16px;">
    <thead><tr><th>Hito de pago</th><th style="text-align:center;">%</th><th style="text-align:right;">Monto</th><th>Condición</th></tr></thead>
    <tbody>${hitoIntro}${hitoRows(s.precioCore)}</tbody>
  </table>`;

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<title>Proforma ${esc(s.ref)} — Christian Aguirre</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:'Inter',sans-serif;font-size:13px;color:#1a1a2e;background:#f0f2f5;padding:40px 20px}
.proforma{max-width:820px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 4px 32px rgba(0,0,0,.10)}
.pf-header{background:linear-gradient(135deg,#0f172a 0%,#1e3a5f 100%);color:#fff;padding:36px 48px 28px;position:relative;overflow:hidden}
.pf-header::after{content:'';position:absolute;top:-60px;right:-60px;width:220px;height:220px;background:rgba(255,255,255,.04);border-radius:50%}
.pf-header-top{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:24px}
.pf-logo-img{height:44px;filter:brightness(0) invert(1);opacity:.92}
.pf-ref-badge{background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.15);border-radius:8px;padding:10px 18px;text-align:right}
.pf-ref-label{font-size:10px;color:#64748b;text-transform:uppercase;letter-spacing:1px;margin-bottom:2px}
.pf-ref-num{font-size:13px;font-weight:600;color:#e2e8f0;letter-spacing:.5px}
.pf-title{font-size:28px;font-weight:700;color:#fff;letter-spacing:-1px;margin-bottom:4px}
.pf-subtitle{font-size:13px;color:#7dd3fc}
.pf-parties{display:grid;grid-template-columns:1fr 1fr;gap:1px;background:#e2e8f0;border-bottom:1px solid #e2e8f0}
.pf-party{background:#f8fafc;padding:22px 32px}
.pf-party:first-child{border-right:1px solid #e2e8f0}
.pf-party-label{font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:1.2px;color:#94a3b8;margin-bottom:8px}
.pf-party-name{font-size:15px;font-weight:700;color:#0f172a;margin-bottom:2px}
.pf-party-company{font-size:12px;color:#475569;margin-bottom:6px}
.pf-party-contact{font-size:11px;color:#64748b;line-height:1.8}
.pf-party-contact a{color:#3b82f6;text-decoration:none}
.pf-meta{display:flex;background:#0f172a;border-bottom:1px solid #1e293b}
.pf-meta-item{flex:1;padding:13px 20px;border-right:1px solid #1e293b;text-align:center}
.pf-meta-item:last-child{border-right:none}
.pf-meta-label{font-size:9px;text-transform:uppercase;letter-spacing:1.2px;color:#fff;margin-bottom:3px}
.pf-meta-value{font-size:12px;font-weight:600;color:#e2e8f0}
.pf-meta-value.valid{color:#34d399}
.pf-body{padding:36px 48px}
.pf-section{margin-bottom:32px}
.pf-section-title{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1.5px;color:#3b82f6;margin-bottom:12px;padding-bottom:7px;border-bottom:2px solid #eff6ff;display:flex;align-items:center;gap:8px}
.pf-section-title::before{content:'';display:inline-block;width:3px;height:14px;background:#3b82f6;border-radius:2px}
.pf-desc{font-size:13px;color:#334155;line-height:1.7;margin:0 0 8px}
.pf-desc-heading{font-size:13px;font-weight:600;color:#1e293b;margin:14px 0 6px}
.pf-desc-list{margin:6px 0 12px 20px;padding:0;font-size:13px;color:#334155;line-height:1.65}
.pf-desc-list li{margin-bottom:5px}
table{width:100%;border-collapse:collapse;font-size:12px}
thead th{background:#0f172a;color:#94a3b8;font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.8px;padding:10px 14px;text-align:left}
thead th:first-child{border-radius:6px 0 0 0}
thead th:last-child{border-radius:0 6px 0 0}
tbody tr{border-bottom:1px solid #f1f5f9}
tbody tr:last-child{border-bottom:none}
tbody td{padding:10px 14px;color:#334155;vertical-align:top;line-height:1.5}
tbody td:first-child{font-weight:500;color:#0f172a;width:32px;text-align:center}
.tag-opt{display:inline-block;font-size:9px;padding:1px 6px;border-radius:20px;background:#dbeafe;color:#1d4ed8;font-weight:600;margin-left:6px;vertical-align:middle;text-transform:uppercase;letter-spacing:.5px}
.pf-warning{background:#fffbeb;border:1px solid #fde68a;border-left:4px solid #f59e0b;border-radius:8px;padding:14px 18px;margin-bottom:16px}
.pf-warning-title{font-size:11px;font-weight:700;color:#92400e;text-transform:uppercase;letter-spacing:.8px;margin-bottom:5px}
.pf-warning p{font-size:12px;color:#78350f;line-height:1.6}
.pf-warning ul{margin:5px 0 0 14px;color:#78350f;font-size:12px;line-height:1.8}
.pf-no-incluye-title{font-size:11px;font-weight:600;color:#64748b;text-transform:uppercase;letter-spacing:.8px;margin-bottom:6px}
.pf-no-incluye ul{margin:0 0 0 14px;color:#475569;font-size:12px;line-height:1.8}
.pf-price-box{background:linear-gradient(135deg,#0f172a,#1e3a5f);border-radius:12px;padding:24px 28px;display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}
.pf-price-label{font-size:12px;color:#94a3b8;text-transform:uppercase;letter-spacing:1px;margin-bottom:3px}
.pf-price-concept{font-size:13px;font-weight:500;color:#e2e8f0}
.pf-price-amount{text-align:right}
.pf-amount{font-size:36px;font-weight:800;color:#fff;letter-spacing:-2px;line-height:1}
.pf-currency{font-size:13px;font-weight:400;color:#7dd3fc;margin-right:3px;vertical-align:super}
.pf-payment-table tbody td:first-child{font-weight:500;color:#334155;width:auto;text-align:left}
.pf-timeline{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
.pf-timeline-item{background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px;position:relative}
.pf-week{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.8px;color:#3b82f6;margin-bottom:5px}
.pf-week-desc{font-size:11px;color:#475569;line-height:1.5}
.pf-timeline-item::before{content:attr(data-week);position:absolute;top:-1px;right:10px;font-size:26px;font-weight:800;color:#f1f5f9;line-height:1}
.pf-guarantee{background:#f0fdf4;border:1px solid #bbf7d0;border-left:4px solid #22c55e;border-radius:8px;padding:14px 18px}
.pf-guarantee ul{margin:0 0 0 14px;color:#166534;font-size:12px;line-height:1.8}
.pf-notes{background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:14px 18px}
.pf-notes ul{margin:0 0 0 14px;color:#475569;font-size:12px;line-height:1.8}
.pf-footer{background:#f8fafc;border-top:1px solid #e2e8f0;padding:22px 48px;display:flex;justify-content:space-between;align-items:center}
.pf-footer-note{font-size:11px;color:#94a3b8;font-style:italic;max-width:460px;line-height:1.5}
.pf-sig{text-align:right}
.pf-sig-name{font-size:13px;font-weight:700;color:#0f172a}
.pf-sig-title{font-size:11px;color:#64748b;margin-bottom:3px}
.pf-sig-contact{font-size:11px;color:#3b82f6;line-height:1.8}
@media print{
  body{background:white;padding:0}
  .proforma{box-shadow:none;border-radius:0;max-width:100%}
  .pf-header,.pf-meta,.pf-price-box,thead th{-webkit-print-color-adjust:exact;print-color-adjust:exact}
}
</style>
</head>
<body>
<div class="proforma">

  <div class="pf-header">
    <div class="pf-header-top">
      <img src="${imgsRelPath}/logosag.png" alt="Christian Aguirre" class="pf-logo-img">
      <div class="pf-ref-badge">
        <div class="pf-ref-label">N° Referencia</div>
        <div class="pf-ref-num">${esc(s.ref)}</div>
      </div>
    </div>
    <div class="pf-title">Proforma de Servicios</div>
    <div class="pf-subtitle">${esc(s.proyectoNombre)}${s.proyectoSubtitulo ? ' — ' + esc(s.proyectoSubtitulo) : ''}</div>
  </div>

  <div class="pf-parties">
    <div class="pf-party">
      <div class="pf-party-label">Proveedor</div>
      <div class="pf-party-name">Christian Aguirre</div>
      <div class="pf-party-company">A&amp;G Develop — Web Developer &amp; Webmaster</div>
      <div class="pf-party-contact">
        📧 <a href="mailto:christian.david.aguire@gmail.com">christian.david.aguire@gmail.com</a><br>
        📱 0984761825
      </div>
    </div>
    <div class="pf-party">
      <div class="pf-party-label">Cliente</div>
      <div class="pf-party-name">${esc(s.clienteNombre) || '—'}</div>
      <div class="pf-party-company">${esc(s.clienteEmpresa)}</div>
      ${s.clienteEmail ? `<div class="pf-party-contact">📧 <a href="mailto:${esc(s.clienteEmail)}">${esc(s.clienteEmail)}</a></div>` : ''}
    </div>
  </div>

  <div class="pf-meta">
    <div class="pf-meta-item">
      <div class="pf-meta-label">Fecha de emisión</div>
      <div class="pf-meta-value">${fmtFecha(s.fecha)}</div>
    </div>
    <div class="pf-meta-item">
      <div class="pf-meta-label">Válida hasta</div>
      <div class="pf-meta-value valid">${fmtFecha(s.validez)}</div>
    </div>
    <div class="pf-meta-item">
      <div class="pf-meta-label">Plazo de entrega</div>
      <div class="pf-meta-value">${esc(s.plazoEntrega || `${(s.semanas || []).length} semanas`)}</div>
    </div>
    <div class="pf-meta-item">
      <div class="pf-meta-label">Moneda</div>
      <div class="pf-meta-value">${s.moneda}</div>
    </div>
  </div>

  <div class="pf-body">

    ${
      s.proyectoDesc
        ? `
    <div class="pf-section">
      <div class="pf-section-title">Descripción del Proyecto</div>
      ${formatProyectoDesc(s.proyectoDesc)}
    </div>`
        : ''
    }

    ${
      (s.escenariosImplementacion || []).length
        ? `
    <div class="pf-section">
      <div class="pf-section-title">Escenarios de implementación (A / B / C)</div>
      <p class="pf-desc" style="margin-bottom:8px;">Tres formas de implementar Joma Ecuador según definición con TI en la reunión de arranque. El alcance de esta proforma aplica a los tres escenarios; cambia dónde se ejecuta el trabajo y el plazo.</p>
      ${buildEscenariosTable(s)}
    </div>`
        : ''
    }

    <div class="pf-section">
      <div class="pf-section-title">Alcance y Entregables</div>
      <table>
        <thead><tr><th>#</th><th>Entregable</th><th>Descripción</th></tr></thead>
        <tbody>${coreRows}</tbody>
      </table>
      ${adicionalSection}
      ${
        noIncluyeHTML
          ? `
      <div class="pf-no-incluye" style="margin-top:16px;">
        <div class="pf-no-incluye-title">No incluye</div>
        <ul>${noIncluyeHTML}</ul>
      </div>`
          : ''
      }
    </div>

    ${
      condicionesHTML
        ? `
    <div class="pf-section">
      <div class="pf-section-title">Condición de Inicio</div>
      <div class="pf-warning">
        <div class="pf-warning-title">⚠ Requisito previo obligatorio</div>
        <p>Para iniciar el desarrollo y respetar el plazo acordado, se requiere:</p>
        <ul>${condicionesHTML}</ul>
      </div>
    </div>`
        : ''
    }

    <div class="pf-section">
      <div class="pf-section-title">Inversión</div>
      ${precioBoxes}
      ${hitoSection}
    </div>

    ${
      semanasHTML
        ? `
    <div class="pf-section">
      <div class="pf-section-title">Cronograma — ${esc(s.plazoTitulo || `${(s.semanas || []).length} semanas`)}</div>
      <div class="pf-timeline">${semanasHTML}</div>
      ${s.plazoNota ? `<p style="font-size:11px;color:#64748b;margin-top:10px;line-height:1.5;">${esc(s.plazoNota)}</p>` : ''}
    </div>`
        : ''
    }

    ${
      garantiaHTML
        ? `
    <div class="pf-section">
      <div class="pf-section-title">Garantía y Soporte Post-Entrega</div>
      <div class="pf-guarantee"><ul>${garantiaHTML}</ul></div>
    </div>`
        : ''
    }

    ${
      notasHTML
        ? `
    <div class="pf-section">
      <div class="pf-section-title">${esc(s.notasTitulo || 'Notas')}</div>
      <div class="pf-notes"><ul>${notasHTML}</ul></div>
    </div>`
        : ''
    }

  </div>

  <div class="pf-footer">
    <div class="pf-footer-note">
      Esta proforma tiene carácter informativo. Para proceder, confirmar por escrito la aceptación del alcance, precio y condiciones de pago.
    </div>
    <div class="pf-sig">
      <div class="pf-sig-title">A&amp;G Develop</div>
      <div class="pf-sig-name">Christian Aguirre</div>
      <div class="pf-sig-contact">
        christian.david.aguire@gmail.com<br>
        0984761825
      </div>
    </div>
  </div>

</div>
</body>
</html>`;
}

/**
 * @param {object} data - Cotización JSON
 * @param {{ rootDir?: string, outDir?: string, skipValidation?: boolean }} [opts]
 * @returns {{ ref: string, htmlPath: string, jsonPath?: string }}
 */
function generateProforma(data, opts = {}) {
  const root = opts.rootDir || require('./paths').getRoot();
  const dirs = ensureDirs(root);
  const outDirAbs = opts.outDir
    ? path.isAbsolute(opts.outDir)
      ? opts.outDir
      : path.join(root, opts.outDir)
    : dirs.outputs;

  if (!opts.skipValidation) {
    const v = validateCotizacion(data);
    if (!v.valid) {
      const err = new Error(`Validación fallida: ${v.errors.join('; ')}`);
      err.validationErrors = v.errors;
      throw err;
    }
  }

  fs.mkdirSync(outDirAbs, { recursive: true });
  const imgsRelPath = path.relative(outDirAbs, dirs.imgs).replace(/\\/g, '/');
  const html = renderHtml(data, imgsRelPath);
  const htmlPath = path.join(outDirAbs, `PROFORMA-${data.ref || 'nueva'}.html`);
  fs.writeFileSync(htmlPath, html, 'utf8');

  return { ref: data.ref, htmlPath, html };
}

module.exports = { generateProforma, renderHtml, validateCotizacion };
