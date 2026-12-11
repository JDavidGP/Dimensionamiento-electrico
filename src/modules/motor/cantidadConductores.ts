// src/modules/motor/cantidadConductores.ts
//
// Cantidad de conductores FÍSICOS reales de un circuito, por rol —
// usuario, 2026-12-10/11 (hueco encontrado en "Materiales — metros de
// conductor por calibre", 2026-11-26: esa sección suma la distancia
// UNA SOLA VEZ por circuito, sin multiplicar por fase/neutro/tierra
// reales, lo que subestima el material real a comprar).
//
// La cantidad de conductores de FASE es un hecho estructural de
// `fases` (mono=1, bi=2, tri=3) — nunca ambiguo, no hace falta
// preguntarle nada a nadie. La AMBIGÜEDAD real está en si el circuito
// lleva NEUTRO físico y/o conductor de TIERRA separado — eso varía
// según el circuito real (un 240V bifásico típico NEC/CIEN no suele
// llevar neutro; un trifásico REBT normalmente SÍ, para derivar cargas
// monofásicas de 230V) y DEC no tiene forma de saberlo con certeza sin
// preguntar. Por eso `sugerirConductoresRol` da una SUGERENCIA
// editable (mismo criterio que toda sugerencia de esta app — nunca se
// fuerza), y el instalador la corrige si su instalación real es
// distinta.
/** Conductores de FASE de un circuito — estructural, no una suposición (mono=1, bi=2, tri=3). */
export function cantidadFasesDe(fases: string): number {
  if (fases === "tri") return 3;
  if (fases === "bi") return 2;
  return 1;
}

export interface ConductoresRolSugeridos {
  neutro: number;
  tierra: number;
}

/**
 * Sugerencia de conductores de NEUTRO y TIERRA de un circuito —
 * EDITABLE, nunca forzada (ver Circuito.conductoresPorRol). Criterio:
 *   - mono: siempre lleva neutro (1 fase + neutro, el caso típico).
 *   - bi: NO se asume neutro por defecto — DEC modela "bi" como un
 *     circuito de 240V puro (ver voltajesPorFase: bi=[240] en NEC/CIEN,
 *     sin opción 120V), el caso típico de un circuito bifásico real
 *     (ducha eléctrica, A/C, secadora) no necesita neutro.
 *   - tri: bajo IEC/REBT, SÍ se sugiere neutro por defecto (instalación
 *     trifásica europea típica 400V/230V, deriva cargas monofásicas
 *     del neutro). Bajo NEC/CIEN, se sugiere según el MISMO criterio ya
 *     verificado que usa conductoresPortadoresCorriente (NEC 310.15(E):
 *     el neutro de un trifásico de 4 hilos solo es obligatorio contar
 *     cuando la carga no lineal es mayoritaria) — una base razonable,
 *     editable si el circuito real es distinto.
 *   - tierra: 1 siempre que la normativa calculó una sección de
 *     protección para este circuito (`tieneSeccionProteccion`) — 0 si
 *     no (normativa sin esa tabla verificada todavía, ver
 *     seccionConductorProteccion en normativa/tipos.ts).
 */
export function sugerirConductoresRol(
  fases: string,
  familiaNormativa: string,
  cargaNoLinealMayoritaria: boolean = false,
  tieneSeccionProteccion: boolean = true
): ConductoresRolSugeridos {
  let neutro = 0;
  if (fases === "mono") neutro = 1;
  else if (fases === "tri") neutro = familiaNormativa === "IEC" ? 1 : cargaNoLinealMayoritaria ? 1 : 0;
  return { neutro, tierra: tieneSeccionProteccion ? 1 : 0 };
}
