// src/modules/motor/ajusteAgrupamientoNEC.ts
//
// Factor de ajuste por agrupamiento de conductores portadores de
// corriente (CCC) en un mismo conducto — NEC 310.15(B)(2)(a). Geométrico
// puro, igual criterio que canalizacion.ts: no sabe de Tablero/topología,
// solo recibe la cantidad de CCC ya contada por quien llama (ver
// conductoresPortadoresCorriente abajo, y BloqueLlenadoConducto en
// PanelTableros.jsx, que es quien suma los CCC de los circuitos
// elegidos). Distinto del llenado físico (Cap. 9 Tabla 1): ESTE factor
// reduce la AMPACIDAD del conductor, no el tamaño de tubo necesario.
export interface RangoFactorAjusteCCC {
  maxConductores: number;
  factor: number;
}

/** NEC 310.15(B)(2)(a). ≤3 CCC: la regla no aplica (factor 1, sin reducción). */
export const TABLA_FACTOR_AJUSTE_CCC_NEC: RangoFactorAjusteCCC[] = [
  { maxConductores: 3, factor: 1 },
  { maxConductores: 6, factor: 0.8 },
  { maxConductores: 9, factor: 0.7 },
  { maxConductores: 20, factor: 0.5 },
  { maxConductores: 40, factor: 0.4 },
  { maxConductores: Infinity, factor: 0.25 },
];

export function factorAjusteConductoresPortadoresNEC(cantidadCCC: number): number {
  for (const rango of TABLA_FACTOR_AJUSTE_CCC_NEC) {
    if (cantidadCCC <= rango.maxConductores) return rango.factor;
  }
  return 0.25;
}

/**
 * Conductores portadores de corriente (CCC) de UN circuito, según sus
 * fases — NEC 310.15(E) y nota al pie de la Tabla 310.15(B)(2)(a).
 * Texto confirmado por el usuario (NEC 2026, 310.15(E)):
 *
 *   (1) Current-Carrying: (1) un circuito de 2 hilos (1 vivo + 1
 *   neutro); (2) un circuito de 3 hilos con 2 vivos + el neutro DE UN
 *   SISTEMA TRIFÁSICO WYE de 4 hilos (no aplica a DEC — "bi" acá es
 *   monofásico partido 120/240V tipo EE.UU./Centroamérica, no un tap
 *   de 2 de 3 fases de un wye, ver fasesDisponibles en
 *   modules/normativa/tipos.ts); (3) un circuito trifásico de 4 hilos
 *   donde la MAYOR PARTE de la carga es no lineal.
 *   (2) Non-Current-Carrying: cualquier otro caso (el neutro que solo
 *   lleva la corriente desbalanceada de los otros conductores del
 *   mismo circuito NO cuenta).
 *
 * Aplicado al modelo de DEC: el neutro de un circuito monofásico/
 * bifásico SIEMPRE cuenta ((1)/(2) de arriba); el de un trifásico de 4
 * hilos cuenta SOLO si `cargaNoLinealMayoritaria` es true (ver
 * mayoriaCargaNoLineal en cargaCombinada.ts — "mayor parte" es más de
 * la mitad de la carga por potencia real, no por presencia). La
 * tierra (EGC) nunca cuenta, en ningún caso.
 */
export function conductoresPortadoresCorriente(fases: string, cargaNoLinealMayoritaria: boolean = false): number {
  if (fases !== "tri") return 2;
  return cargaNoLinealMayoritaria ? 4 : 3;
}
