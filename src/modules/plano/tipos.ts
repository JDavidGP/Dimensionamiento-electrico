// src/modules/plano/tipos.ts
//
// Tipos del dominio Plano — grafo de nodos/segmentos (paredes/
// conductores) en espacio MODELO (metros reales), habitaciones y rutas
// derivadas, marcadores de equipo, y la calibración de escala que los
// conecta con el espacio IMAGEN (píxeles del archivo cargado). Ver
// PLANO_INTELIGENTE_DISENO.md para el porqué completo de la separación
// de espacios de coordenadas.
//
// Reusa Punto de modules/geometria/ (ya migrado) — un punto acá puede
// estar en espacio modelo (metros) o espacio imagen (píxeles) según el
// campo, el tipo en sí es el mismo, solo cambia la unidad según el uso.

import type { Punto } from "../geometria/tipos.ts";
import type { TipoAmbiente } from "./tipoAmbiente.ts";

export type { Punto };

export interface NodoPlano {
  id: string;
  punto: Punto;
}

export type TipoSegmento = "pared" | "conductor";

export interface SegmentoPlano {
  id: string;
  nodoAId: string;
  nodoBId: string;
  tipo: TipoSegmento;
  /** Espesor medido de la pared, en metros — "" = no medido todavía. Solo tiene sentido para tipo "pared". */
  espesorM: number | "";
}

export interface HabitacionPlano {
  id: string;
  nodoIds: string[];
  nombre: string;
  areaM2: number;
  perimetroM: number;
  /** Altura de techo propia de este ambiente (piso a viga corona), en metros. null = usa la altura general del plano. */
  alturaM: number | null;
  /** Instalación de interiores o de exteriores (usuario, 2026-11-25) — false = interior (default). Un cobertizo, un cuarto de bomba separado, una zona de patio/jardín: cada uno es OTRO ambiente marcado exterior=true, no una jerarquía nueva de terreno/edificación. */
  exterior: boolean;
  /** Función del ambiente (baño/cocina/garaje/...) — usuario, 2026-11-25/26, para saber dónde exige GFCI el NEC (ver modules/plano/proteccionGFCI.ts). "otro" = default, sin requerimiento propio. */
  tipoAmbiente: TipoAmbiente;
}

export type EntidadVinculadaRuta = "circuito" | "tablero";

export interface VinculoRutaConductor {
  entidadId: string;
  /** "circuito" (distancia del circuito) o "tablero" (longitudAlimentador) — qué campo autocompletar. */
  entidadTipo: EntidadVinculadaRuta;
}

export interface RutaConductorPlano {
  id: string;
  nodoIds: string[];
  nombre: string;
  longitudM: number;
  /**
   * Circuitos y/o tableros cuya distancia/alimentador se puede
   * autocompletar desde esta ruta (ver vincularRutaConductor,
   * PlanoMediator.candidatosEntidadRuta). Más de uno cuando varios
   * comparten FÍSICAMENTE el mismo tramo de ducto (usuario, 2026-12-08,
   * BACKLOG.md item 6, Parte A) — antes de esto, ese caso se trazaba
   * como N rutas superpuestas, cada una con su propio vínculo único,
   * lo que impedía sumar correctamente cuántos conductores pasan por
   * ahí. [] = sin vincular.
   */
  vinculos: VinculoRutaConductor[];
  /**
   * Longitud del tramo COMERCIAL de tubo que el instalador va a
   * comprar para este ducto, en metros — usuario, 2026-12-10 ("lista
   * de materiales", material de obra). El tramo real varía según el
   * tipo de tubo (PVC liviano/EMT ≈3.05m, PVC pesado ≈6.1m, u otro
   * verificado en la ferretería local) — DEC NUNCA asume ni inventa
   * cuál es, el instalador la ingresa a mano. "" = todavía sin
   * ingresar, se omite del cálculo de tramos a comprar (ver
   * tramosNecesarios/materialesDuctos). Un proyecto guardado ANTES de
   * este campo simplemente no lo trae — se lee como "" (sin ingresar),
   * no hace falta una migración real, es puramente aditivo.
   */
  tramoComercialM: number | string;
}

export interface MarcadorEquipoPlano {
  id: string;
  punto: Punto;
  tipo: string;
  entidadId: string | null;
  nombre: string;
  /**
   * Vínculo(s) marcador-a-marcador (usuario, 2026-11-25, generalizado
   * 2026-12-02): para CUALQUIER tipo de interruptor (sencillo, doble,
   * conmutado, conmutado transitorio), los ids de los marcadores de
   * luminaria que controla — [] si no aplica o todavía no se vinculó
   * ninguno. Lista (no un solo id) por DOS motivos distintos a la vez:
   *   - Varios interruptores pueden apuntar a la MISMA luminaria
   *     (escalera de 3/4 vías) — eso ya era así desde el principio.
   *   - Un "interruptor doble" (una sola placa, 2 interruptores
   *     INDEPENDIENTES, cada uno con su propia carga — ej. luz de
   *     pasillo + luz de baño) necesita poder controlar DOS luminarias
   *     DISTINTAS desde el mismo marcador — usuario, 2026-12-02: "un
   *     marcador doble con 2 vínculos".
   * Sencillo/conmutado/conmutado-transitorio en la práctica usan 1 solo
   * elemento, pero la lista queda genérica para cualquier tipo — no hay
   * una regla de "máximo N" codificada, el instalador decide.
   * Distinto de `entidadId` (que vincula a una entidad REAL del sistema
   * — circuito/tablero/equipo/etc.), este vínculo es puramente
   * geográfico/de plano.
   */
  controlaMarcadorIds: string[];
  /** Solo tiene sentido para tipo "fuente_agua" — radio del Volumen 1 de ITC-BT-27 (huella de la bañera/ducha), en metros. null/undefined = usa RADIO_VOLUMEN1_DEFECTO_M (ver modules/plano/volumenesBano.ts). */
  radioVolumen1M?: number | string | null;
  /**
   * Solo tiene sentido para tipo "caja_empalme" — id de la variante
   * real elegida (ver modules/plano/variantesCajaEmpalme.ts: dimensión
   * + cantidad de entradas + Ø de tubo + fabricante). Puramente
   * documental para el instalador — null/undefined = sin especificar.
   * NO valida todavía contra cuántos conductores pasan de verdad por
   * acá (ver BACKLOG.md item 6, Parte A).
   */
  modeloCajaEmpalme?: string | null;
}

export interface CalibracionDosPuntos {
  metodo: "dos_puntos";
  puntoA: Punto;
  puntoB: Punto;
  distanciaRealM: number;
  escalaMetrosPorPixel: number;
}

export interface CalibracionPorPerimetro {
  metodo: "perimetro";
  puntosContorno: Punto[];
  perimetroRealM: number;
  escalaMetrosPorPixel: number;
}

export type CalibracionPlano = CalibracionDosPuntos | CalibracionPorPerimetro;

export type ResultadoCalibracion = { ok: true; calibracion: CalibracionPlano } | { ok: false; motivo: string };

export type OrientacionLinea = "horizontal" | "vertical";

export interface LineaCandidata {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  orientacion: OrientacionLinea;
}

export interface ResultadoDeteccionParedes {
  paredes: LineaCandidata[];
  puertas: LineaCandidata[];
}

export interface DatosExportarDXF {
  nodos?: NodoPlano[];
  segmentos?: SegmentoPlano[];
  habitaciones?: HabitacionPlano[];
}

export interface RangoIndice {
  inicio: number;
  fin: number;
}
