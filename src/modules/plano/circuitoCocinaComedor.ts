// src/modules/plano/circuitoCocinaComedor.ts
//
// Circuitos dedicados de tomacorrientes de cocina/comedor — usuario,
// 2026-12-11, proyecto real: un circuito "cocina" mezclaba iluminación
// (4 luminarias) con tomacorrientes (cafetera + uso general) en un solo
// circuito de 15A. Verificado con fuentes reales (NEC es texto de pago,
// no accesible — citas confirmadas contra ecmag.com/IAEI/Mike Holt/un
// PDF de un departamento estatal de EE.UU., cruzadas entre sí, no el
// texto primario):
//   - NEC 210.11(C)(1): mínimo DOS circuitos ramales de 20A dedicados a
//     tomacorrientes de cocina/comedor/desayunador/despensa.
//   - NEC 210.52(B): esos circuitos NO pueden llevar salidas de
//     iluminación ni tomacorrientes de otras áreas (excepciones menores
//     — reloj, encendedor de estufa a gas — no modeladas acá).
// Mismo mecanismo que proteccionGFCI.ts/proteccionAFCI.ts: depende de
// ubicar los equipos en el Plano con ambiente "Cocina"/"Comedor" — sin
// esa ubicación no hay forma de saber qué tomacorriente es "de cocina"
// sin inventarlo (ningún campo de Circuito/Equipo dice "esto es de
// cocina" hoy). Igual que GFCI/AFCI: si el proyecto no usa el Plano,
// esta advertencia simplemente no dispara, misma limitación ya aceptada
// para esas 2.

import { type TipoAmbiente } from "./tipoAmbiente.ts";

/** Ambientes que NEC 210.11(C)(1)/210.52(B) trata como "cocina/comedor" a efectos de esta regla. */
export const AMBIENTES_PEQUENOS_ELECTRODOMESTICOS = new Set<TipoAmbiente>(["cocina", "comedor"]);

export function esAmbienteCocinaComedor(tipoAmbiente: TipoAmbiente | null | undefined): boolean {
  return !!tipoAmbiente && AMBIENTES_PEQUENOS_ELECTRODOMESTICOS.has(tipoAmbiente);
}

export interface InfoCircuitoCocina {
  circuitoId: string;
  tieneTomaCocinaComedor: boolean;
  tieneLuminaria: boolean;
}

export interface ResultadoCircuitosCocina {
  /** Circuitos que mezclan un tomacorriente de cocina/comedor con alguna luminaria — NEC 210.52(B). */
  mezclados: { circuitoId: string }[];
  /** Circuitos "limpios" (sin luminaria) de 20A+ que sí sirven tomacorrientes de cocina/comedor — candidatos reales a contar como los 2 exigidos. */
  circuitosDedicados: { circuitoId: string }[];
  /** true si hay al menos un tomacorriente de cocina/comedor en el proyecto pero menos de 2 circuitos "limpios" de 20A+ que los sirvan — NEC 210.11(C)(1). */
  faltanCircuitos: boolean;
}

/**
 * Evalúa, a partir de la info YA agrupada por circuito (ver
 * useCircuitos.ts para cómo se arma `porCircuito`), cuáles mezclan
 * iluminación con tomacorrientes de cocina/comedor (210.52(B)) y si
 * faltan los 2 circuitos dedicados de 20A que exige 210.11(C)(1).
 * `breakerDeCircuito` resuelve el breaker YA calculado de un circuito
 * (o null/undefined si no dimensiona) y `tipoDeCircuito` si es
 * "dedicado" o "mixto" — nunca se recalcula nada eléctrico acá, esto es
 * puramente de clasificación.
 */
export function evaluarCircuitosCocinaComedor(
  porCircuito: InfoCircuitoCocina[],
  breakerDeCircuito: (circuitoId: string) => number | null | undefined,
  tipoDeCircuito: (circuitoId: string) => string | null | undefined
): ResultadoCircuitosCocina {
  const mezclados: { circuitoId: string }[] = [];
  const circuitosDedicados: { circuitoId: string }[] = [];
  let hayTomaCocinaComedor = false;

  for (const info of porCircuito) {
    if (!info.tieneTomaCocinaComedor) continue;
    hayTomaCocinaComedor = true;
    if (info.tieneLuminaria) {
      mezclados.push({ circuitoId: info.circuitoId });
      continue; // mezclado nunca cuenta como uno de los 2 circuitos dedicados exigidos
    }
    const breaker = breakerDeCircuito(info.circuitoId);
    const tipo = tipoDeCircuito(info.circuitoId);
    if (tipo === "mixto" && typeof breaker === "number" && breaker >= 20) {
      circuitosDedicados.push({ circuitoId: info.circuitoId });
    }
  }

  return {
    mezclados,
    circuitosDedicados,
    faltanCircuitos: hayTomaCocinaComedor && circuitosDedicados.length < 2,
  };
}
