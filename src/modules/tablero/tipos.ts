// src/modules/tablero/tipos.ts
//
// Forma de Tablero que ESTE módulo normaliza/crea — el modelo canónico
// completo del proyecto sigue viviendo en hooks/useCircuitos.js (en JS
// hasta la etapa de componentes/hooks de la migración). Las funciones
// que solo LEEN/PASAN campos de Circuito (no los normalizan) usan
// genéricos en vez de una interfaz Circuito completa — preservan
// cualquier campo extra del objeto real sin tener que conocerlo acá
// (ver asignarCircuitoATablero/asignarLineasACircuito más abajo).

export interface Tablero {
  id?: string;
  nombre: string;
  etiqueta: string;
  funcion: string;
  tensionAlimentacion: number;
  fases: string;
  capacidadKW: number | "";
  tableroPadreId: string | null;
  longitudAlimentador: number;
  materialAlimentador: string;
  lineasAlimentador: string[];
  conmutacion: Record<string, unknown> | null;
  simultaneidadREBT: Record<string, unknown> | null;
  gradoElectrificacion: "basica" | "elevada" | null;
  notas: string;
  // ¿Lleva protector contra sobretensiones (DPS/SPD)? — usuario,
  // 2026-11-28, REBT ITC-BT-23. Puramente documental (como
  // conmutacion/simultaneidadREBT): no alimenta ningún cálculo, solo
  // decide si sincronizarCadenaProteccionREBT (hooks/useCircuitos.ts)
  // agrega el nodo de DPS al diagrama unifilar de este tablero. REBT no
  // lo exige en TODA instalación (depende del nivel de riesgo/densidad
  // de impactos de rayos de la zona, ITC-BT-23 §3) — por eso es un
  // dato que el instalador declara, no un default forzado.
  llevaDPS: boolean;
}

export interface DatosTablero extends Partial<Omit<Tablero, "id">> {}

export interface ConTableroId {
  tableroId?: string | null;
}
