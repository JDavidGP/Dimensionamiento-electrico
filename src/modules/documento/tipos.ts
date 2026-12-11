// src/modules/documento/tipos.ts
//
// Formas mínimas que este módulo necesita LEER/CONSTRUIR — no es
// (todavía) el modelo canónico completo del proyecto, que sigue en
// hooks/useCircuitos.js (en JS hasta la etapa de componentes/hooks).
// Circuito/Equipo/Tablero/resultado de circuito se reusan de los
// módulos ya migrados (validacion/, tablero/, motor/) en vez de
// redefinirlos — este archivo solo agrega lo propio del informe:
// la forma de un alimentador YA AGREGADO (con simultaneidadREBT),
// que es un resultado EXTENDIDO que arma TableroMediator (todavía en
// JS) a partir del de motor/calcularAlimentador, no el mismo tipo.

import type { Circuito, Equipo } from "../validacion/tipos.ts";
import type { Tablero } from "../tablero/tipos.ts";
import type { ResultadoCircuito } from "../motor/tipos.ts";
import type { EsquemaColoresConductor } from "../normativa/tipos.ts";

export type { EsquemaColoresConductor };

export type { Circuito, Equipo, Tablero, ResultadoCircuito };

/**
 * Resultado de alimentador YA AGREGADO por tablero (TableroMediator.
 * calcularAlimentadorAgregado) — más amplio que ResultadoAlimentador
 * de motor/calcularAlimentador.ts: agrega simultaneidadREBT cuando
 * aplica, y sus variantes "no ok" pueden traer `motivo` o `error`.
 */
export interface AlimentadorResultado {
  ok: boolean;
  potenciaTotalW?: number;
  corrienteDiseno?: number;
  seccion?: string;
  unidadSeccion?: string;
  breaker?: number | null;
  caidaPct?: number;
  simultaneidadREBT?: unknown;
  motivo?: string;
  error?: string;
}

export interface EntradaIntegridad {
  estado: string;
  problemas?: string[];
  [clave: string]: unknown;
}

export interface NormativaResuelta {
  id: string;
  nombre: string;
}

export interface TipoInstalacionResuelto {
  id: string;
  label: string;
}

export interface DatosMemoriaTecnica {
  proyecto?: { nombre?: string; [clave: string]: unknown } | null;
  normativa: NormativaResuelta;
  tipoInstalacion?: TipoInstalacionResuelto | null;
  circuitos?: Circuito[];
  equipos?: Equipo[];
  resultados?: ResultadoCircuito[];
  tableros?: Tablero[];
  alimentadores?: Record<string, AlimentadorResultado>;
  origenPorTablero?: Record<string, string>;
  fuentesEnergia?: unknown[];
  transformadores?: unknown[];
  listaIntegridad?: EntradaIntegridad[];
  /** Esquema de color por conductor de la normativa activa, YA RESUELTO — ver Normativa.coloresConductor. undefined = normativa sin esquema verificado, resumenMaterialesPorColor devuelve []. */
  coloresConductor?: EsquemaColoresConductor;
}

export interface FilaCircuito {
  id?: string;
  nombre: string;
  tipo: string;
  fases: string;
  voltaje: number;
  material: string;
  cantidadEquipos: number;
  ok: boolean;
  potenciaW: number | null;
  corrienteA: number | null;
  seccion: string | null;
  unidadSeccion: string | null;
  breaker: number | null;
  caidaPct: number | null;
  /** Sección del conductor de protección (tierra) — null cuando la normativa activa todavía no la calcula (ver Normativa.seccionConductorProteccion). */
  seccionProteccion: string | null;
  /** Distancia (m) del circuito — el mismo campo que "Usar esta longitud" del Plano sincroniza (ya incluye el extra de cruce de pared, si se sincronizó). null = no cargada. Ver resumenMaterialesPorCalibre. */
  distanciaM: number | null;
  /** Conductores NEUTRO/TIERRA físicos de este circuito (ver Circuito.conductoresNeutro/Tierra) — null = circuito creado antes de este campo, se excluye de resumenMaterialesPorColor (no se inventa un valor). Ver resumenMaterialesPorColor. */
  conductoresNeutro: number | null;
  conductoresTierra: number | null;
  advertencias: string[];
  error: string | null;
}

export interface FilaTablero {
  id?: string;
  nombre: string;
  tensionAlimentacion: number;
  fases: string;
  origen: string;
  ok: boolean;
  potenciaW: number | null;
  corrienteA: number | null;
  seccion: string | null;
  unidadSeccion: string | null;
  breaker: number | null;
  caidaPct: number | null;
  /** Longitud del alimentador (m) — mismo criterio que FilaCircuito.distanciaM. */
  distanciaM: number | null;
  simultaneidadREBT: unknown;
  motivo: string | null;
}

export interface ResumenMaterialCalibre {
  seccion: string;
  unidadSeccion: string;
  metrosTotal: number;
}

export interface ResumenMaterialColor {
  rol: "fase" | "neutro" | "tierra";
  /** 1/2/3 — solo para rol "fase" (L1/L2/L3), undefined en neutro/tierra. */
  indiceFase?: number;
  color: string;
  /** true = color exigido por la normativa (cita verificable); false = convención habitual, nunca una cita normativa real. */
  exigidoPorNorma: boolean;
  seccion: string;
  unidadSeccion: string;
  metrosTotal: number;
}

export interface Totales {
  potenciaTotalW: number;
  corrienteTotalA: number;
  circuitosOk: number;
  circuitosTotal: number;
}

export interface MemoriaTecnica {
  proyecto: { nombre?: string; [clave: string]: unknown };
  fechaGeneracion: string;
  normativa: NormativaResuelta | { id: string; nombre: string };
  tipoInstalacion: TipoInstalacionResuelto | null;
  circuitos: FilaCircuito[];
  totales: Totales;
  tableros: FilaTablero[];
  fuentesEnergia: unknown[];
  transformadores: unknown[];
  integridad: {
    resumen: Record<string, number>;
    entradas: EntradaIntegridad[];
  };
  materiales: ResumenMaterialCalibre[];
  materialesColor: ResumenMaterialColor[];
  /** Nota citando la fuente del esquema de color (ver Normativa.coloresConductor.nota) — null si la normativa activa no tiene un esquema verificado. */
  coloresConductorNota: string | null;
}
