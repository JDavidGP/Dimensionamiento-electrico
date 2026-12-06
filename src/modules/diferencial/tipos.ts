// src/modules/diferencial/tipos.ts
//
// Diferencial (ID, interruptor diferencial) — REBT ITC-BT-25, cita
// exacta: "garantizando un máximo de cinco circuitos por cada
// diferencial". Agrupa hasta 5 circuitos (PIA); cada circuito guarda
// `diferencialId` (FK opcional, mismo patrón que `tableroId` — ver
// modules/tablero/index.ts). El diferencial NO guarda una lista de
// circuitoIds, mismo anti-patrón de doble escritura ya evitado ahí.

/** AC (ondas senoidales puras, el caso "normal") | A (con componente de corriente continua pulsante — electrónica monofásica común) | F (variadores de frecuencia monofásicos) | B (variadores de frecuencia trifásicos / corriente continua pura) — IEC 61008/61009. Un diferencial tipo AC NO detecta de forma confiable la fuga de un motor/variador de frecuencia. */
export type TipoDiferencial = "AC" | "A" | "F" | "B";

export interface Diferencial {
  id: string;
  nombre: string;
  /** Sensibilidad en mA — 30 es lo típico para protección contra contactos directos (el dato que dio pie a esta entidad), pero el campo queda editable por si hace falta otro valor normalizado. */
  sensibilidadMA: number;
  /** Usuario, 2026-12-06: dato que faltaba para dimensionar bien la protección — ver TipoDiferencial arriba. "AC" si no se declara (el tipo más común/económico, correcto para cargas puramente resistivas/lineales). */
  tipo?: TipoDiferencial;
  notas: string;
}

export interface DatosDiferencial {
  nombre?: string;
  sensibilidadMA?: number | string;
  tipo?: TipoDiferencial | string;
  notas?: string;
}

export interface ConDiferencialId {
  id: string;
  diferencialId?: string | null;
}
