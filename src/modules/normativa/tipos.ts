// src/modules/normativa/tipos.ts
//
// Forma de una "normativa resuelta" (NEC/CIEN/IEC_ES ya armadas, el
// objeto que de verdad circula por el motor de cálculo) — contrato
// completo, igual a CAMPOS_OBLIGATORIOS de index.js más los campos
// opcionales que alguna variante sí trae (canalizaciones, region,
// fasesDisponibles). Vive acá (no en modules/motor/) porque la
// normativa es quien la DEFINE; motor/ y otros consumidores la
// importan como tipo, nunca al revés.

export type Material = "cobre" | "aluminio";
export type Fases = "mono" | "bi" | "tri";

/** Regla de demanda de un grupo de equipos del mismo tipoEquipoNEC — recibe las potencias (W) YA ajustadas por continuidad, devuelve la demanda del grupo en W. */
export type ReglaDemanda = (potenciasW: number[]) => number;

export interface TablaCanalizaciones {
  tiposDisponibles: string[];
  areaConductorAisladoIn2: Record<string, number>;
  areaInternaConductoIn2: Record<string, Record<string, number>>;
  ordenTamanos: string[];
  porcentajeLlenadoMaximo: (cantidadConductores: number) => number;
  notaValidacion: string;
}

/** "alumbrado" si el circuito tiene AL MENOS un equipo de iluminación (REBT lo clasifica así incluso en un circuito mixto — el límite más restrictivo), "otros_usos" solo si NINGÚN equipo es de iluminación. Ver claseCircuitoREBT en modules/motor/. */
export type ClaseCircuitoREBT = "alumbrado" | "otros_usos";

/**
 * Contexto que una normativa puede necesitar para decidir el límite de
 * caída de tensión de ESTE circuito en particular — usuario, 2026-11-21,
 * citas ITC-BT-19 §2.2.2 (RD 842/2002): el límite de REBT depende del
 * tipo de instalación (vivienda vs. otras), de si el circuito es
 * alumbrado u otros usos, y de si la instalación tiene un transformador
 * de distribución propio AT/BT (el origen de referencia se corre a la
 * salida del transformador, con un límite más laxo). NEC/CIEN no
 * necesitan este contexto — su `limiteCaidaTensionPct` sigue siendo un
 * número fijo, sin esta complejidad.
 */
export interface ContextoCaidaTensionREBT {
  tipoInstalacion: string;
  claseCircuito: ClaseCircuitoREBT;
  tieneTransformadorPropio: boolean;
}

export interface Normativa {
  id: string;
  nombre: string;
  familia: string;
  region?: string;
  unidadSeccion: string;
  ordenSecciones: Record<Material, string[]>;
  areaMm2PorSeccion: Record<string, number> | null;
  ampacidad: Record<Material, Record<string, number>>;
  reactanciaOhmKm: Record<string, number>;
  breakersComerciales: number[];
  limiteCaidaTensionPct: number;
  voltajesPorFase: Record<Fases, number[]>;
  factorTemperatura: (tempC: number) => number;
  reglasDemanda: Record<string, ReglaDemanda>;
  demandaPorDefecto: ReglaDemanda;
  /** Llenado de conducto (NEC Cap. 9) — dato opcional del contrato, no todas las normativas lo tienen todavía. */
  canalizaciones?: TablaCanalizaciones;
  /**
   * Override de `limiteCaidaTensionPct` para ESTE circuito en particular
   * (ITC-BT-19 §2.2.2) — si la normativa no lo define (NEC/CIEN), el
   * llamador sigue usando el `limiteCaidaTensionPct` fijo de siempre.
   * Representa la caída del tramo PROPIO del circuito — igual criterio
   * conservador que ya tenían NEC/CIEN (un chequeo por segmento,
   * adicional al acumulado de abajo).
   */
  limiteCaidaTensionTramoPct?: (contexto: ContextoCaidaTensionREBT) => number;
  /**
   * Override del límite ACUMULADO (origen→punto de utilización) para
   * este circuito — en REBT, este es el número que describe
   * literalmente el texto de ITC-BT-19 (3/5% sin transformador propio,
   * 4,5/6,5% con uno). Si la normativa no lo define (NEC/CIEN), el
   * llamador sigue usando LIMITE_CAIDA_TENSION_ACUMULADA_PROVISIONAL_PCT.
   */
  limiteCaidaTensionAcumuladaPct?: (contexto: ContextoCaidaTensionREBT) => number;
  /**
   * Carga unitaria de alumbrado general por área (VA/m²) — NEC Tabla
   * 220.12, "Dwelling Unit": 33 VA/m² (equivalente a 3 VA/pie², mismo
   * valor publicado en la tabla, no una conversión propia). Usuario,
   * 2026-11-23: quería saber para qué sirve el área construida de un
   * plano — esto es lo que la conecta a un cálculo real. REBT (IEC_ES)
   * no define este campo — ahí el área es solo UN criterio (junto con
   * A/C central, calefacción eléctrica, carga de VE) para elegir el
   * grado de electrificación a mano (ver GRADOS_ELECTRIFICACION), no
   * alimenta una fórmula de VA directa.
   */
  cargaIluminacionGeneralVaPorM2?: number;
  /**
   * Fases que esta normativa ofrece como opción real en la UI (pill de
   * Mono/Bi/Tri). Si no se define, se asumen las 3 (comportamiento
   * histórico). Usuario, 2026-11-24, consulta de campo sobre REBT: en
   * España no existe hoy una red "bifásica" de distribución estándar —
   * una instalación nueva bajo REBT es monofásica (230V) o trifásica
   * (400V/230V); lo que a veces se llama "bifásico" es o bien un
   * vestigio de redes antiguas de 127/220V en desuso, o un "monofásico
   * compuesto" (2 fases + neutro de una acometida trifásica) que para
   * el equipo es funcionalmente monofásico de 230V — ninguno de los
   * dos es una categoría nueva que DEC deba ofrecer para dimensionar
   * una instalación nueva. "Bi" sigue teniendo sentido real para
   * NEC/CIEN (240V bifásico típico de EE.UU./Centroamérica), por eso
   * esto es opt-OUT por normativa, no un cambio global.
   */
  fasesDisponibles?: Fases[];
  /**
   * Sección mínima del conductor de protección (tierra) dada la sección
   * de fase ya elegida — usuario, 2026-12-08, hueco encontrado en la
   * auditoría de "puesta a tierra": el Circuito nunca calculaba ni
   * mostraba este dato. Campo OPCIONAL del contrato a propósito (mismo
   * criterio que `canalizaciones`): IEC_ES lo resuelve por sección de
   * fase (ITC-BT-19 §2.3, Tabla 2 — verificada contra el texto oficial
   * del BOE); NEC/CIEN lo resuelven por amperaje del breaker (Tabla
   * 250.122 — verificada 2026-12-09 contra búsquedas web independientes
   * cruzadas, ver nec.ts), de ahí los parámetros opcionales `breakerA` y
   * `material` (ignorados por REBT, que no los necesita). Si la
   * normativa no define esta función, el llamador simplemente no
   * muestra el dato (no se fuerza ni se oculta el hueco con un valor
   * adivinado).
   */
  seccionConductorProteccion?: (datos: {
    seccionFaseMm2: number;
    breakerA?: number;
    material?: Material | string;
  }) => { seccion: string; areaMm2: number } | null;
  validado: boolean;
  notaValidacion: string;
}
