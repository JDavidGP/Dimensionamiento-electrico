// src/modules/persistencia/tipos.ts
//
// Formas del archivo de proyecto serializado (.json) — reusa
// Circuito/Equipo de modules/validacion/tipos.ts y Tablero/
// FuenteEnergia/Transformador de los módulos correspondientes donde
// hace sentido estructural. nodosDiagrama/conexionesDiagrama y los
// campos del plano quedan como `unknown[]`/`unknown` a propósito: esos
// dominios (diagrama/plano) todavía no están migrados a TypeScript, y
// este módulo nunca lee su contenido interno — solo lo empaqueta/
// desempaqueta tal cual, de ida y de vuelta.

import type { Circuito, Equipo, Tablero, FuenteEnergia, Transformador, Diferencial } from "../validacion/tipos.ts";

/**
 * Quién firma el Informe técnico — usuario, 2026-12-13: "que separe de
 * un apunte técnico a un documento profesional que puedo entregar".
 * Puramente documental (nunca alimenta ningún cálculo). `licencia` es
 * el número de licencia/colegiado — opcional a propósito, no todas las
 * jurisdicciones lo exigen ni todos los electricistas lo tienen. Sin
 * firma dibujada: el Informe técnico deja una línea en blanco para
 * firmar a mano sobre el PDF ya impreso (decisión del usuario vía
 * AskUserQuestion, 2026-12-13 — más simple que un canvas de firma
 * digital, y suficiente para el caso real).
 */
export interface ProfesionalResponsable {
  nombre: string;
  licencia: string;
}

export interface ProyectoMeta {
  id?: string;
  nombre: string;
  fechaCreacion: string;
  fechaModificacion: string;
  /** undefined = nunca se completó en ESTE proyecto (se precarga desde el
   * último usado, ver InformeTecnico.tsx) — distinto de {nombre:"",
   * licencia:""}, que es el usuario borrándolo a propósito (no se vuelve
   * a precargar solo encima de una limpieza explícita). */
  profesionalResponsable?: ProfesionalResponsable;
}

export interface PlanoProyecto {
  imagen: unknown | null;
  calibracion: unknown | null;
  alturaTechoM: number | null;
  nodos: unknown[];
  segmentos: unknown[];
  habitaciones: unknown[];
  rutasConductor: unknown[];
  marcadoresEquipo: unknown[];
}

/** Argumentos de serializarProyecto() — lo que el hook tiene en memoria mientras trabaja. */
export interface DatosSerializarProyecto {
  proyecto: Partial<ProyectoMeta>;
  normativaActiva: string;
  tipoInstalacion?: string;
  circuitos: Circuito[];
  equipos: Equipo[];
  tableros?: Tablero[];
  fuentesEnergia?: FuenteEnergia[];
  transformadores?: Transformador[];
  diferenciales?: Diferencial[];
  nodosDiagrama?: unknown[];
  conexionesDiagrama?: unknown[];
  plano?: Partial<PlanoProyecto> | null;
}

/** El archivo .json tal cual se guarda/abre — formatoVersion incluido por si cambia la estructura y hay que migrar archivos viejos. */
export interface ProyectoSerializado {
  formatoVersion: number;
  proyecto: ProyectoMeta;
  normativaActiva: string;
  tipoInstalacion: string;
  circuitos: Circuito[];
  equipos: Equipo[];
  tableros: Tablero[];
  fuentesEnergia: FuenteEnergia[];
  transformadores: Transformador[];
  diferenciales: Diferencial[];
  nodosDiagrama: unknown[];
  conexionesDiagrama: unknown[];
  plano: PlanoProyecto;
}
