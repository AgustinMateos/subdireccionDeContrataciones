// Cuentas del cotizador de Policía Adicional cuando el servicio combina una o
// más modalidades (por ejemplo, lunes a viernes hábiles con 2 oficiales y
// sábados, domingos y feriados con 1). Se puede importar desde el cliente.

// Módulos por mes de una modalidad que cuenta días: días × módulos por día ×
// oficiales. `meses`: [{ mes: "2027-03", etiqueta, dias }].
export function modulosPorDias(meses, modulosPorDia, oficiales) {
  return meses.map(m => ({ ...m, modulos: m.dias * modulosPorDia * oficiales }));
}

// Junta las modalidades en un solo desglose mensual y suma cada una.
// `modalidades`: [{ key, meses: [{ mes, etiqueta, dias, modulos }] }], con
// dias null en la discontinua. `valorDe(mes)`: valor del módulo en ese mes.
export function combinarModalidades(modalidades, valorDe) {
  const porMes = new Map();
  const totales = modalidades.map(mod => {
    let modulos = 0, monto = 0, dias = null;
    for (const m of mod.meses) {
      const valorModulo = valorDe(m.mes);
      if (!porMes.has(m.mes)) {
        porMes.set(m.mes, { mes: m.mes, etiqueta: m.etiqueta, modulos: 0, valorModulo, monto: 0, porModalidad: {} });
      }
      const fila = porMes.get(m.mes);
      fila.modulos += m.modulos;
      fila.monto += m.modulos * valorModulo;
      fila.porModalidad[mod.key] = { dias: m.dias, modulos: m.modulos };
      modulos += m.modulos;
      monto += m.modulos * valorModulo;
      if (m.dias != null) dias = (dias || 0) + m.dias;
    }
    return { ...mod, dias, modulos, monto };
  });
  return {
    modalidades: totales,
    desglose: [...porMes.values()].sort((a, b) => a.mes.localeCompare(b.mes)),
    totalModulos: totales.reduce((s, m) => s + m.modulos, 0),
    costoTotal: totales.reduce((s, m) => s + m.monto, 0),
  };
}
