// src/modules/validacion/tipos.ts
//
// Formas mínimas que este módulo necesita LEER/CONSTRUIR — no es
// (todavía) el modelo canónico completo del proyecto, que sigue en
// hooks/useCircuitos.js (en JS hasta la etapa de componentes/hooks).
// Circuito/Equipo extienden las formas mínimas ya definidas en
// modules/motor/tipos.ts (mismos campos que el motor necesita calcular)
// y agregan lo propio de este módulo (id, etiqueta/función, tableroId,
// representación, etc.) — evita redefinir desde cero lo que ya se
// definió para el motor.

import type { Circuito as CircuitoMotor, Equipo as EquipoMotor } from "../motor/tipos.ts";

export interface Equipo extends EquipoMotor {
  id: string;
  circuitoId?: string | null;
  etiqueta?: string;
  funcion?: string;
  /** Altura real de instalación de la caja (tomacorriente, interruptor...), en metros — opcional, puramente física. null/undefined = no cargada, no se suma ningún extra de altura al trazar su conductor en el Plano (ver modules/plano/alturaInstalacion.ts). */
  alturaInstalacionM?: number | string | null;
  /** Desde dónde se mide esa altura: "techo" (default, el conductor baja desde el cielo/losa) o "piso" (sube desde el piso) — ver modules/plano/alturaInstalacion.ts para el porqué del default. */
  referenciaAltura?: "techo" | "piso" | null;
}

export interface Circuito extends CircuitoMotor {
  id: string;
  etiqueta?: string;
  funcion?: string;
  representacion?: string;
  tableroId?: string | null;
  /** REBT ITC-BT-25 — diferencial (ID) que agrupa este circuito, opcional. */
  diferencialId?: string | null;
  /**
   * Tipo de protección contra falla del breaker de ESTE circuito —
   * usuario, 2026-12-09, "pequeño formulario" al ingresar el circuito.
   * Gateado a NEC/CIEN en la UI (en REBT no se muestra: el equivalente
   * ahí es `curvaDisparo` + el tipo del Diferencial, ya implementados).
   * Consolida 2 campos sueltos que existían antes (eliminados en este
   * cambio): `Circuito.proteccionAFCI` (boolean) y
   * `Equipo.proteccionGFCI` (boolean, por equipo) — un solo dato por
   * circuito en vez de partido entre 2 niveles distintos. "" = sin
   * elegir, no se fuerza un valor. Ver modules/plano/proteccionGFCI.ts /
   * proteccionAFCI.ts para DÓNDE el NEC exige una u otra (eso no
   * cambia); este campo es solo lo que el instalador YA puso.
   */
  proteccionFalla?: "" | "GFCI" | "AFCI" | "DUAL";
  /**
   * Curva de disparo del PIA — B/C/D son IEC 60898-1 (B=resistivo/
   * iluminación 3-5×In, C=caso general/motores chicos 5-10×In,
   * D=motores grandes/transformadores 10-20×In); K/Z son IEC 60947-2,
   * agregados a pedido del usuario 2026-12-11 (K=motores/transformadores/
   * cargas muy inductivas, rango más citado 10-14×In aunque hay
   * fabricantes que dan 8-12/8-14×In; Z=electrónica sensible/circuitos
   * de control, 2-3×In según la mayoría, Schneider da 2,4-3,6×In citando
   * UNE-EN 60947-2 — sin un rango único verificado entre fabricantes,
   * a diferencia de B/C/D). Gateado a IEC en la UI (FormularioCircuito.tsx)
   * — un breaker NEC/CIEN normal (UL 489, incluidos GFCI/AFCI/Dual) no
   * lleva esta letra, publica su propia curva tiempo-corriente del
   * fabricante (verificado 2026-12-11, no es solo "distinto rango").
   * "" = sin elegir, no se fuerza un valor. Documental: no cambia el
   * amperaje ya calculado, solo advierte si no calza con el tipo de
   * carga (ver validarCircuito) — y solo B/C/D entran al ✓/✗ automático
   * de Icc mínima (ver MULTIPLICADOR_DISPARO_MAGNETICO en
   * modules/motor/cortocircuito.ts): K/Z no tienen un multiplicador
   * único verificado, así que no se inventa un número para esa
   * comparación — quedan documentales igual que "sin elegir".
   */
  curvaDisparo?: "B" | "C" | "D" | "K" | "Z" | "";
  /** Capacidad de interrupción (Icu, kA) del breaker de ESTE circuito — usuario, 2026-12-08, hueco de cortocircuito: la Icc del tablero ya se calculaba pero nunca se comparaba contra un dato real del breaker. "" = sin cargar, no se fuerza un valor (ficha técnica del breaker elegido). */
  capacidadInterrupcionKA?: number | string | "";
  /**
   * Conductores de NEUTRO/TIERRA físicos de ESTE circuito, para la
   * lista de materiales (metros reales por color/calibre) — usuario,
   * 2026-12-10/11, hueco encontrado en "Materiales — metros de
   * conductor por calibre" (esa sección suma la distancia UNA SOLA
   * VEZ, sin multiplicar por conductor real). Los de FASE NO se
   * guardan acá — son estructurales según `fases` (ver
   * cantidadFasesDe en modules/motor/cantidadConductores.ts), nunca
   * ambiguos. Neutro/tierra SÍ varían según la instalación real
   * (un 240V bifásico típico no suele llevar neutro, por ejemplo) —
   * por eso son EDITABLES, prellenados con una sugerencia al crear el
   * circuito (ver sugerirConductoresRol), nunca forzados. undefined =
   * circuito creado ANTES de este campo — se excluye del nuevo
   * desglose por color (no se inventa un valor para un circuito viejo
   * que nunca lo declaró).
   */
  conductoresNeutro?: number | string;
  conductoresTierra?: number | string;
  lineas?: unknown[];
  voltajeManual?: boolean;
  /** No se persiste en el modelo real (se calcula) — algunos llamadores igual lo pasan de largo como dato ya resuelto. */
  breaker?: number | string | null;
  /** Igual que breaker: no persistido, pero aceptado como fallback si algún llamador ya lo trae resuelto. */
  calibre?: string | null;
}

export interface EntidadConId {
  id: string;
  nombre?: string;
}

export interface Tablero extends EntidadConId {
  tableroPadreId?: string | null;
  conmutacion?: Conmutacion | null;
}

export interface Conmutacion {
  activa?: boolean;
  fuentePrincipalId?: string | null;
  fuenteSecundariaId?: string | null;
  fuenteAuxiliarId?: string | null;
}

export interface FuenteEnergia extends EntidadConId {
  tipo?: string;
}

export interface Transformador extends EntidadConId {
  fases?: string;
  tensionPrimariaV?: number | string;
  tensionSecundariaV?: number | string;
}

export interface Diferencial extends EntidadConId {
  sensibilidadMA?: number | string;
  tipo?: string;
}

export interface NodoDiagrama {
  entidadId?: string | null;
}

export interface MarcadorEquipoPlano {
  entidadId?: string | null;
}

export interface RutaConductorPlano {
  id?: string;
  nombre?: string;
  /** Uno por circuito/tablero vinculado — más de uno cuando comparten físicamente el mismo tramo de ducto (ver modules/plano/tipos.ts). */
  vinculos?: { entidadId: string; entidadTipo: "circuito" | "tablero" }[];
}

export interface Proyecto {
  id?: string;
  nombre?: string;
  tableros?: Tablero[];
}

/**
 * Resultado de calcularCircuito() tal como lo consume este módulo —
 * deliberadamente más LAXO que ResultadoCircuito (modules/motor/tipos.ts):
 * incluye un par de campos de fallback (`breakerSeleccionado`, `calibre`)
 * que ya no produce el motor actual pero que este validador sigue
 * aceptando por compatibilidad hacia atrás (ver validarCircuitoElectrico).
 */
export interface ResultadoCalculoLaxo {
  ok?: boolean;
  cargaDemandaNormativaW?: number;
  potenciaTotal?: number;
  corrienteDiseno?: number;
  corriente?: number;
  breaker?: number | null;
  breakerSeleccionado?: number | null;
  seccion?: string;
  calibre?: string | null;
  advertencias?: string[];
  error?: string;
}

export interface ResultadoVerificacionNormativa {
  ok: boolean;
  mensajes?: string[];
}

export interface NormativaEngine {
  verificarCircuito?: (
    circuito: Circuito,
    args: { corriente: number; breaker: number | string | null; calibre: string | null; equipos: Equipo[] }
  ) => ResultadoVerificacionNormativa | null | undefined;
}

export type Estado = "ok" | "advertencia" | "error";
