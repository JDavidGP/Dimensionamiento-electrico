// src/modules/normativa/iec/es.ts
//
// Variante regional: España — deriva de iec/_base.js y aporta lo que la
// capa internacional no cubre: identidad, breakers comerciales locales,
// límite de caída de tensión y (a futuro) diversidad de carga vía
// REBT/ITC-BT-10.
//
// ⚠ Diversidad IEC NO existe a NIVEL DE CIRCUITO: la propia IEC
// 60364-5-52 NO define factores de diversidad por circuito — esa lógica
// vive en anexos nacionales (en España, REBT ITC-BT-10), por eso acá
// reglasDemanda queda vacío (todo cae en demandaPorDefecto): no hay
// nada que ponerle a ESTE nivel.
//
// CONECTADO (usuario, 2026-11-19) a nivel TABLERO, que es donde
// ITC-BT-10 realmente calcula simultaneidad (acometida compartida por
// varias viviendas) — ver modules/motor/simultaneidadREBT.js (Tabla 1,
// verificada contra el texto oficial) y
// TableroMediator.calcularAlimentadorAgregado (tablero.simultaneidadREBT).
// No vive acá porque un circuito individual no tiene "número de
// viviendas" que simultanear — ese dato es de la relación padre↔hijos
// entre tableros, no de la normativa de un circuito suelto.

import { IEC_BASE } from "./_base.ts";
import type { Normativa, ReglaDemanda, ContextoCaidaTensionREBT } from "../tipos.ts";
import { TIPOS_INSTALACION } from "../../../shared/constants/constantes.ts";

// Breakers estándar IEC 60898 (tamaños típicos disponibles comercialmente)
const BREAKERS_IEC_ES = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125];

/** Sin diversidad implementada todavía: 100% de la suma. */
const demanda100: ReglaDemanda = (potenciasW) => {
  return potenciasW.reduce((s, p) => s + p, 0);
};

// Caída de tensión REBT — ITC-BT-19 §2.2.2 (RD 842/2002), cita exacta
// confirmada por el usuario (2026-11-21), texto literal:
//   "...menor del 3% de la tensión nominal para cualquier circuito
//   interior de viviendas, y para otras instalaciones interiores o
//   receptoras, del 3% para alumbrado y del 5% para los demás usos."
//   "Para instalaciones industriales que se alimenten directamente en
//   alta tensión mediante un transformador de distribución propio, se
//   considerará que la instalación interior de baja tensión tiene su
//   origen en la salida del transformador. En este caso las caídas de
//   tensión máximas admisibles serán del 4,5% para alumbrado y del
//   6,5% para los demás usos."
//
// Tabla completa (vivienda / otras instalaciones / transformador
// propio), confirmada por el usuario:
//   Viviendas                              → 3% alumbrado, 3% otros usos
//   Otras instalaciones (sin transformador) → 3% alumbrado, 5% otros usos
//   Industrial con transformador propio AT/BT → 4,5% alumbrado, 6,5% otros usos
//
// Clasificación de un circuito MIXTO (alumbrado + fuerza): confirmada
// por el usuario con una segunda cita — REBT no prohíbe mezclar, pero
// a efectos de cálculo un circuito con AL MENOS un equipo de
// iluminación se trata como "alumbrado" (el límite más restrictivo),
// nunca una categoría intermedia — ver claseCircuitoREBT en
// modules/motor/claseCircuitoREBT.ts.
//
// NOTA DE ALCANCE: el texto de ITC-BT-19 §2.2.2 describe la caída
// ORIGEN→PUNTO DE UTILIZACIÓN (lo que esta app llama "acumulada" —
// ver evaluarCaidaAcumulada). No hay, en las citas confirmadas, un
// número DISTINTO para "la caída de este tramo en particular" — por
// eso acá se usa la MISMA tabla para limiteCaidaTensionTramoPct y
// limiteCaidaTensionAcumuladaPct: en una cadena de un solo tablero son
// literalmente el mismo número (el tramo ES toda la instalación); en
// una cadena más larga, el chequeo por tramo queda como una
// verificación extra conservadora (cada segmento individual tampoco
// puede exceder el total permitido), mientras el chequeo acumulado
// sigue siendo el que de verdad hace valer el límite real de la norma.
// Conductor de protección (tierra) — ITC-BT-19 §2.3 (RD 842/2002),
// Tabla 2, texto oficial leído directo del BOE (edición consolidada,
// última modificación 3-sep-2025) — usuario, 2026-12-08, auditoría de
// "puesta a tierra": el Circuito nunca calculaba este dato. Cita
// literal: "para los conductores de protección que estén constituidos
// por el mismo metal que los conductores de fase o polares, tendrán
// una sección mínima igual a la fijada en la tabla 2, en función de la
// sección de los conductores de fase o polares de la instalación".
//   S ≤ 16          → S (misma sección que la fase)
//   16 < S ≤ 35     → 16 mm²
//   S > 35          → S/2
// NOTA DE ALCANCE: el (*) de la tabla real exige un mínimo de 2,5mm²
// (con protección mecánica) o 4mm² (sin ella) SOLO cuando el conductor
// de protección NO forma parte de la misma canalización que los
// conductores de fase — caso que esta app no modela (siempre asume
// que corre junto con la fase, en el mismo cable/tubo, el caso típico
// residencial/comercial) — no se inventa esa distinción sin que el
// usuario confirme que aplica. El catálogo IEC_ES hoy no pasa de
// 35mm² (ver ORDEN_MM2_IEC en _base.ts), así que la rama ">35" queda
// documentada para cuando el catálogo crezca, pero no es alcanzable
// todavía con los calibres reales disponibles.
function seccionConductorProteccionREBT({ seccionFaseMm2 }: { seccionFaseMm2: number }): { seccion: string; areaMm2: number } {
  const resultadoMm2 = seccionFaseMm2 <= 16 ? seccionFaseMm2 : seccionFaseMm2 <= 35 ? 16 : seccionFaseMm2 / 2;
  return { seccion: String(resultadoMm2), areaMm2: resultadoMm2 };
}

function limiteCaidaTensionREBT({ tipoInstalacion, claseCircuito, tieneTransformadorPropio }: ContextoCaidaTensionREBT): number {
  if (tipoInstalacion !== TIPOS_INSTALACION.COMERCIAL_INDUSTRIAL) {
    return 3.0; // viviendas (residencial básico/avanzado): 3% para cualquier circuito, sin distinción
  }
  if (tieneTransformadorPropio) {
    return claseCircuito === "alumbrado" ? 4.5 : 6.5;
  }
  return claseCircuito === "alumbrado" ? 3.0 : 5.0;
}

export const IEC_ES: Normativa = {
  ...(IEC_BASE as Normativa),
  id: "IEC_ES",
  nombre: "IEC 60364-5-52 (España — REBT)",
  familia: "IEC",
  region: "España (REBT ITC-BT-10)",
  breakersComerciales: BREAKERS_IEC_ES,
  limiteCaidaTensionPct: 3.0,
  voltajesPorFase: { mono: [230], bi: [230], tri: [400] },
  // No se ofrece "Bi" en la UI para una instalación NUEVA bajo REBT —
  // confirmado por el usuario (electricista, 2026-11-24): España no
  // tiene hoy una red bifásica de distribución estándar; lo que a
  // veces se llama así es o un vestigio de redes antiguas 127/220V en
  // desuso, o un "monofásico compuesto" (2 fases+neutro de una
  // acometida trifásica) que es funcionalmente monofásico de 230V
  // para el equipo — ninguno es una categoría nueva a dimensionar. Se
  // deja voltajesPorFase.bi arriba sin tocar (no se borra el dato) por
  // si algún día hace falta representar uno de esos casos existentes.
  fasesDisponibles: ["mono", "tri"],
  reglasDemanda: {}, // sin reglas propias todavía — todo cae en demandaPorDefecto
  demandaPorDefecto: demanda100,
  limiteCaidaTensionTramoPct: limiteCaidaTensionREBT,
  limiteCaidaTensionAcumuladaPct: limiteCaidaTensionREBT,
  seccionConductorProteccion: seccionConductorProteccionREBT,
  validado: true, // la ampacidad heredada de IEC_BASE ya está validada
  // notaValidacion desactualizada hasta 2026-11-24: decía "pendiente de
  // implementar" sobre la simultaneidad REBT (ITC-BT-10), pero eso se
  // conectó el 2026-11-19 a nivel Tablero (ver comentario arriba,
  // TableroMediator.calcularAlimentadorAgregado + PanelTableros.jsx,
  // "Edificio de viviendas") — texto corregido para que no contradiga
  // lo que el programa ya hace.
  notaValidacion: IEC_BASE.notaValidacion as string,
  // Ver EsquemaColoresConductor en tipos.ts — a diferencia de NEC, el
  // color SÍ está codificado por norma (IEC 60445, la base armonizada
  // que REBT sigue): L1 marrón, L2 negro, L3 gris, neutro azul, tierra
  // verde-amarillo. Verificado 2026-12-11 contra la ficha de IEC 60445
  // (fusionó IEC 60446 en 2010) — exigidoPorNorma: true en todo.
  coloresConductor: {
    fases: [
      { color: "Marrón (L1)", exigidoPorNorma: true },
      { color: "Negro (L2)", exigidoPorNorma: true },
      { color: "Gris (L3)", exigidoPorNorma: true },
    ],
    neutro: { color: "Azul", exigidoPorNorma: true },
    tierra: [{ color: "Verde con franja amarilla", exigidoPorNorma: true }],
    nota: "Esquema armonizado IEC 60445 (código de colores IEC/REBT) — todo exigido por norma, ninguno es convención.",
  },
};
