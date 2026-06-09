const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function validateCotizacion(data) {
  const errors = [];

  if (!data || typeof data !== 'object') {
    return { valid: false, errors: ['data debe ser un objeto JSON'] };
  }

  if (!data.ref || typeof data.ref !== 'string') {
    errors.push('ref es obligatorio');
  } else if (!/^[A-Za-z0-9._-]+$/.test(data.ref)) {
    errors.push('ref solo permite letras, números, punto, guion y guion bajo');
  }

  for (const field of ['fecha', 'validez']) {
    if (!data[field]) {
      errors.push(`${field} es obligatorio`);
    } else if (!ISO_DATE.test(data[field])) {
      errors.push(`${field} debe ser YYYY-MM-DD`);
    }
  }

  if (!data.moneda) errors.push('moneda es obligatorio');
  else if (!['USD', 'EUR'].includes(data.moneda)) {
    errors.push('moneda debe ser USD o EUR');
  }

  if (!data.proyectoNombre || !String(data.proyectoNombre).trim()) {
    errors.push('proyectoNombre es obligatorio');
  }

  if (data.precioCore == null && data.precioMensual == null) {
    errors.push('precioCore o precioMensual es obligatorio');
  }

  if (!Array.isArray(data.entregablesCore) || data.entregablesCore.length === 0) {
    errors.push('entregablesCore debe tener al menos un ítem');
  } else {
    data.entregablesCore.forEach((e, i) => {
      if (!e?.nombre) errors.push(`entregablesCore[${i}].nombre es obligatorio`);
      if (!e?.desc) errors.push(`entregablesCore[${i}].desc es obligatorio`);
    });
  }

  if (Array.isArray(data.hitos)) {
    let pct = 0;
    for (const h of data.hitos) {
      if (h.porcentaje != null) pct += Number(h.porcentaje);
    }
    if (data.hitos.length && Math.abs(pct - 100) > 0.01) {
      errors.push(`hitos deben sumar 100% (actual: ${pct}%)`);
    }
  }

  return { valid: errors.length === 0, errors };
}

module.exports = { validateCotizacion };
