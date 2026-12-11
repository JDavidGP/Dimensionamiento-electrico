/**
 * TableroMediator
 * Responsabilidad: dominio Tablero — dato relacional puro (Fase 3) +
 * alimentador (Fase 4: longitud, material, fases, tableroPadreId).
 * CERO gráfico: eso es DiagramaMediator (Fase 6), que consumirá este
 * dato más adelante pero es un dominio distinto.
 *
 * caidaAcumuladaDesdeCircuito() encadena tableroPadreId hacia arriba
 * (hijo → padre, un solo camino: caída de tensión acumulada).
 * calcularAlimentadorAgregado() recorre hacia ABAJO (padre → hijos,
 * puede ramificarse): agrega la demanda de TODO el subárbol antes de
 * dimensionar el alimentador de un tablero. Son dos recorridos
 * distintos, cada uno con su propia detección de ciclos — no
 * confundir ni reusar la guarda del otro.
 *
 * Lo que sigue sin existir es la jerarquía VISUAL (lista de subpaneles
 * en la UI) — eso es un paso aparte, no esta sesión.
 *
 * Dependencias permitidas: DataProvider (lectura), funciones internas
 * del módulo tablero, y — desde Fase 4 (alimentador) — la función pura
 * calcularAlimentador de modules/motor + NormativaMediator para
 * resolver la normativa activa. Mismo precedente que ya usan
 * MotorCalculoMediator y ValidacionMediator con NormativaMediator: el
 * mediador SÍ puede cruzar dominios, es lo que lo distingue de un
 * módulo puro. Lo que sigue prohibido: UI, Documento, Diagrama.
 *
 * Igual que Motor/Normativa: NO muta el proyecto. Devuelve datos ya
 * calculados/transformados; la escritura real (setCircuitos/setTableros)
 * la hace la capa de aplicación (hook), como con Circuito y Equipo.
 */
import {
  crearTablero,
  editarTablero,
  circuitosDeTablero,
  circuitosSinTablero,
  asignarCircuitoATablero,
  asignarLineasACircuito,
  liberarCircuitosDeTablero,
  obtenerCadenaAscendente,
  hijosDeTablero,
  obtenerArbolDescendentePostOrden,
} from "../../modules/tablero/index.ts";
import {
  calcularAlimentador,
  evaluarCaidaAcumulada,
  balanceFases,
  calcularCargaSimultaneaViviendas,
  potenciaMinimaGrado,
  GRADOS_ELECTRIFICACION,
  claseCircuitoREBT,
  resistenciaOhmKm,
  calcularImpedanciaTransformadorOhm,
  obtenerXRTransformador,
  calcularCortocircuitoTrifasico,
  calcularCortocircuitoMonofasico,
  verificarDisparoMinimo,
  limiteCaidaTensionDI_REBT,
} from "../../modules/motor/index.ts";
import type { ResultadoAlimentador } from "../../modules/motor/calcularAlimentador.ts";
import type { CaidaAcumulada } from "../../modules/motor/caidaTensionAcumulada.ts";
import type { BalanceFases as ResultadoBalanceFases } from "../../modules/motor/balanceFases.ts";
import type { ResultadoCargaSimultaneaViviendas, SimultaneidadREBT } from "../../modules/motor/simultaneidadREBT.ts";
import { DataProvider } from "../services/DataProvider.ts";
import type { Tablero, FuenteEnergia, Transformador } from "../services/DataProvider.ts";
import type { Circuito, Equipo } from "../../modules/validacion/tipos.ts";
import type { ResultadoCircuito } from "../../modules/motor/tipos.ts";
import type { DatosTablero } from "../../modules/tablero/tipos.ts";
import type { Fases } from "../../modules/normativa/tipos.ts";
import { NormativaMediator } from "./NormativaMediator.ts";
import { OrigenMediator } from "./OrigenMediator.ts";
import { Logger } from "../services/Logger.ts";
import { lineasDisponiblesDeTablero } from "../../shared/utils/lineasFases.ts";
import { Config } from "../services/Config.ts";

/**
 * Si el tablero no declaró su propia distancia de alimentador, y su
 * origen directo es una fuente de energía (Red local/Batería/Generador,
 * ver modules/origen/fuentesEnergia.js) que SÍ tiene distancia/material
 * propios, los usa como respaldo — evita pedir el mismo dato dos veces
 * en el caso común (un tablero cuelga directo de una fuente ya
 * caracterizada). Si el tablero declaró los suyos, esos mandan siempre
 * (hace falta cuando varios tableros cuelgan de la misma fuente con
 * tramos reales distintos — calibres distintos, pedido explícito del
 * usuario 2026-11-20). NO muta `tablero`.
 */
function conRespaldoDeFuente<T extends { longitudAlimentador?: number | string; tableroPadreId?: string | null; materialAlimentador?: string }>(
  tablero: T,
  tableros: Tablero[],
  fuentesEnergia: FuenteEnergia[]
): T {
  if (Number(tablero.longitudAlimentador) > 0) return tablero;
  const origen = OrigenMediator.resolver(tablero.tableroPadreId, tableros, fuentesEnergia, []);
  const fuente = origen && "fuente" in origen ? origen.fuente : null;
  if (!fuente || !(Number(fuente.distanciaM) > 0)) return tablero;
  return { ...tablero, longitudAlimentador: fuente.distanciaM, materialAlimentador: fuente.materialConductor || tablero.materialAlimentador };
}

/**
 * `Tablero.simultaneidadREBT` (modules/tablero/tipos.ts) queda tipado
 * como `Record<string, unknown> | null` a propósito — ese módulo no
 * conoce la forma real (ITC-BT-10), que vive en modules/motor/
 * simultaneidadREBT.ts. Este mediador SÍ cruza ambos dominios (ver
 * cabecera del archivo), así que este es el punto de unión correcto.
 */
function simultaneidadDe(tablero: { simultaneidadREBT?: Record<string, unknown> | null }): SimultaneidadREBT | null {
  return (tablero.simultaneidadREBT as SimultaneidadREBT | null) ?? null;
}

// Contratos de retorno documentados en el comentario de cada método —
// ver ahí el detalle completo de cada rama. Viven acá (no en un
// módulo puro) porque combinan formas de varios módulos (motor +
// tablero) específicamente para lo que ESTE mediador agrega.

// El "ok:false" acá es deliberadamente MÁS LAXO que ResultadoAlimentador
// (que sí es un union disjunto estricto) — el código real chequea
// .ciclo / .pendiente / .motivo / .error por PRESENCIA (duck typing: cada
// campo falta en las ramas a las que no aplica), nunca los 3 a la vez.
// Forzar un union disjunto estricto acá rompería ese patrón en cada punto
// de lectura sin ganar nada real (el contrato de arriba ya documenta
// exactamente qué combinación de campos trae cada caso real).
type ResultadoAlimentadorAgregado =
  | {
      ok: false;
      ciclo?: boolean;
      error?: string;
      pendiente?: boolean;
      sinCircuitos?: boolean;
      motivo?: string;
      potenciaTotalW?: number;
      cosPhiCombinado?: number;
      corrienteDiseno?: number;
      simultaneidadREBT?: ResultadoCargaSimultaneaViviendas;
      cantidadCircuitos?: number;
    }
  | (Extract<ResultadoAlimentador, { ok: true }> & { simultaneidadREBT?: ResultadoCargaSimultaneaViviendas });

type ResultadoCaidaAcumuladaDesdeCircuito =
  | { aplica: false }
  | { aplica: true; ok: false; ciclo: true; error: string }
  | { aplica: true; ok: false; noDeterminado: true; motivo: string }
  | { aplica: true; ok: false; tramoFallido: true; motivo: string }
  | (CaidaAcumulada & { ok: true; cantidadTableros: number });

type ResultadoCortocircuitoTablero =
  | { aplica: false }
  | { aplica: true; ok: false; pendiente?: true; motivo: string }
  | { aplica: true; ok: true; iccA: number; rTotalOhm: number; xTotalOhm: number; xrDisponible: boolean; xrInterpolado: boolean | null; cantidadTramos: number };

type ResultadoIccMinimaCircuito =
  | { aplica: false }
  | { aplica: true; ok: false; pendiente?: true; motivo: string }
  | {
      aplica: true;
      ok: true;
      iccMinA: number;
      breakerA: number | null;
      curvaDisparo: "B" | "C" | "D" | "K" | "Z" | "";
      corrienteDisparoRequeridaA: number | null;
      cumple: boolean | null;
      cantidadTramos: number;
    };

interface ContribuyenteLinea {
  tipo: "circuito" | "subtablero";
  id: string;
  nombre?: string;
  corrienteA: number;
}

type ResultadoBalanceTablero =
  | { aplica: false }
  | { aplica: true; ok: false; noDeterminado: true; motivo: string }
  | (Extract<ResultadoBalanceFases, { aplica: true }> & { ok: true; contribuyentesPorLinea: Record<string, ContribuyenteLinea[]> });

export const TableroMediator = {
  /** Grados de electrificación REBT ITC-BT-10 (§2.1), expuestos para la UI — mismo patrón que OrigenMediator.MODOS_CONMUTACION. */
  GRADOS_ELECTRIFICACION,

  /** Fábrica de un tablero nuevo (no lo guarda — eso lo hace el hook). */
  crear(datos: DatosTablero) {
    return crearTablero(datos);
  },

  /**
   * Devuelve el tablero editado; el hook decide cómo guardarlo. Un
   * tableroPadreId que apunta al propio tablero se ignora (no tiene
   * sentido físico) — la validación de padre inexistente la hace
   * ValidacionMediator sobre el modelo guardado.
   */
  editar(tablero: Tablero, cambios: DatosTablero) {
    let cambiosFinal = cambios;
    if (cambios.tableroPadreId && cambios.tableroPadreId === tablero.id) {
      Logger.warn("TableroMediator.editar: tableroPadreId no puede ser el propio tablero, se ignora", {
        id: tablero.id,
      });
      cambiosFinal = { ...cambios, tableroPadreId: tablero.tableroPadreId };
    }
    return editarTablero(tablero, cambiosFinal);
  },

  listar() {
    return DataProvider.getTableros();
  },

  obtener(id: string) {
    return DataProvider.getTablero(id);
  },

  /** Circuitos que pertenecen a un tablero (lectura calculada, no una segunda copia). */
  circuitosDe(tableroId: string, circuitos?: Circuito[]) {
    return circuitosDeTablero(tableroId, circuitos ?? DataProvider.getCircuitos());
  },

  sinAsignar(circuitos?: Circuito[]) {
    return circuitosSinTablero(circuitos ?? DataProvider.getCircuitos());
  },

  /** Devuelve el circuito actualizado; el hook decide cómo guardarlo. */
  asignar<C extends Parameters<typeof asignarCircuitoATablero>[0]>(circuito: C, tableroId: string | null) {
    if (tableroId && !DataProvider.getTablero(tableroId)) {
      Logger.warn("TableroMediator.asignar: tableroId no existe", { tableroId });
    }
    return asignarCircuitoATablero(circuito, tableroId);
  },

  /** Devuelve el circuito con sus líneas (L1/L2/L3) actualizadas; el hook decide cómo guardarlo. */
  asignarLineas<C extends object>(circuito: C, lineas: unknown) {
    return asignarLineasACircuito(circuito, lineas);
  },

  /** Al borrar un tablero, libera (no borra) los circuitos que le pertenecían. */
  liberarCircuitos(tableroId: string, circuitos?: Circuito[]) {
    return liberarCircuitosDeTablero(tableroId, circuitos ?? DataProvider.getCircuitos());
  },

  /**
   * Usuario, 2026-11-21 (REBT ITC-BT-19 §2.2.2): "instalación industrial
   * que se alimenta directamente en alta tensión mediante un
   * transformador de distribución propio" — ¿la cadena ascendente de
   * `tableroId` termina en un transformador propio? Resuelve toda la
   * cadena (tablero → padre → ...) y mira de qué es origen el ÚLTIMO
   * tablero de esa cadena (el que ya no tiene padre-tablero): la
   * cadena YA termina ahí sola, porque los transformadores viven en su
   * propio array (`transformadores`), no en `tableros` —
   * obtenerCadenaAscendente nunca los atraviesa, no hace falta ninguna
   * lógica nueva de recorrido.
   *
   * Ciclo o cadena vacía (tableroId roto) -> false (el dato más
   * conservador: usa el límite SIN transformador propio, más estricto,
   * nunca el más permisivo por falta de información).
   */
  tieneTransformadorPropio(
    tableroId: string | null | undefined,
    { tableros, fuentesEnergia, transformadores }: { tableros?: Tablero[]; fuentesEnergia?: FuenteEnergia[]; transformadores?: Transformador[] } = {}
  ): boolean {
    const listaTableros = tableros ?? DataProvider.getTableros();
    const { cadena, ciclo } = obtenerCadenaAscendente(tableroId, listaTableros);
    if (ciclo || cadena.length === 0) return false;

    const ultimo = cadena[cadena.length - 1];
    const origen = OrigenMediator.resolver(
      ultimo.tableroPadreId,
      listaTableros,
      fuentesEnergia ?? DataProvider.getFuentesEnergia(),
      transformadores ?? DataProvider.getTransformadores()
    );
    return origen?.tipo === "transformador";
  },

  /**
   * Caída de tensión ACUMULADA de un circuito, recorriendo la cadena de
   * tableros hacia arriba (su propio tablero → tableroPadreId → el
   * padre del padre → ... hasta la acometida). Suma VOLTIOS (no
   * porcentajes — cada tramo puede tener su propia tensión nominal) y
   * calcula el % final UNA sola vez, contra circuito.voltaje (la
   * tensión del punto de utilización). Límite 5% CONFIRMADO con fuente
   * (NEC 210.19(A) Nota informativa N.° 4 + 215.2(A)(1) Nota informativa
   * N.° 2) — ver el comentario completo en
   * modules/motor/caidaTensionAcumulada.js y en
   * LIMITE_CAIDA_TENSION_ACUMULADA_PROVISIONAL_PCT.
   *
   * Contrato de retorno (el hook decide qué mostrar con cada caso):
   *   { aplica: false }                                    — nada que evaluar
   *   { aplica: true, ok: false, ciclo: true, error }       — jerarquía con ciclo
   *   { aplica: true, ok: false, noDeterminado: true, motivo } — falta un tramo
   *   { aplica: true, ok: false, tramoFallido: true, motivo }  — un tramo ya no cumple por sí solo
   *   { aplica: true, ok: true, deltaVTotal, totalPct, limitePct,
   *     excede, cantidadTramos, cantidadTableros }           — resultado completo
   *
   * FUERA DE ALCANCE (a propósito): transformadores / cambio de nivel
   * de tensión entre tramos, frecuencias distintas, subpanel con
   * alimentación mixta 120V/240V simultánea (depende de balance de
   * fases). Esta función asume una sola tensión de referencia válida
   * para toda la cadena.
   */
  caidaAcumuladaDesdeCircuito(
    circuito: Circuito,
    { tableros, circuitos, resultados, normativaId, resultadoCircuito, equipos, fuentesEnergia, transformadores, tipoInstalacion }: {
      tableros?: Tablero[]; circuitos?: Circuito[]; resultados?: ResultadoCircuito[]; normativaId?: string | null;
      resultadoCircuito?: ResultadoCircuito | null; equipos?: Equipo[]; fuentesEnergia?: FuenteEnergia[]; transformadores?: Transformador[]; tipoInstalacion?: string | null;
    } = {}
  ): ResultadoCaidaAcumuladaDesdeCircuito {
    if (!circuito?.tableroId) {
      return { aplica: false };
    }
    if (!resultadoCircuito?.ok) {
      return { aplica: false };
    }

    const listaTableros = tableros ?? DataProvider.getTableros();
    const { cadena, ciclo } = obtenerCadenaAscendente(circuito.tableroId, listaTableros);

    if (ciclo) {
      const nombreInicio = listaTableros.find((t) => t.id === circuito.tableroId)?.nombre ?? circuito.tableroId;
      return {
        aplica: true,
        ok: false,
        ciclo: true,
        error: `Ciclo detectado en la jerarquía de tableros a partir de "${nombreInicio}" — revisá el tablero padre de esos tableros, nunca debería volver sobre sí mismo.`,
      };
    }

    if (cadena.length === 0) {
      // circuito.tableroId apunta a un tablero que no existe — dato
      // roto que ya reporta ValidacionMediator aparte; acá no hay
      // cadena real que recorrer, no se inventa un resultado.
      return { aplica: false };
    }

    const deltaVPorTramo = [Number(circuito.voltaje) * (resultadoCircuito.caidaPct / 100)];

    for (const tablero of cadena) {
      // AGREGADO, no solo circuitos directos: la corriente que pasa por
      // el alimentador de este tablero es la de TODO su subárbol (sus
      // propios circuitos + cualquier subpanel que cuelgue de él), no
      // solo la porción que le corresponde a este circuito en particular
      // — la caída de tensión del conductor depende de la corriente
      // real que lo atraviesa, no de a quién "le toca" cada amperio.
      // tablero.id!: viene de obtenerCadenaAscendente (modules/tablero),
      // tipado con id opcional porque esa misma forma también describe un
      // tablero ANTES de crearse — en una cadena ya armada siempre viene
      // de un tablero real ya guardado (con id).
      const alim = this.calcularAlimentadorAgregado(tablero.id!, { tableros: listaTableros, circuitos, resultados, normativaId });

      if (!alim.ok) {
        if (alim.ciclo) {
          // Ciclo en el SUBÁRBOL de este tablero (padre→hijos) — distinto
          // del ciclo hijo→padre que ya se descartó arriba con
          // obtenerCadenaAscendente. Puede pasar en una rama hermana sin
          // afectar el camino ascendente en sí.
          return { aplica: true, ok: false, ciclo: true, error: alim.error ?? "Error desconocido." };
        }
        if (alim.pendiente) {
          return {
            aplica: true,
            ok: false,
            noDeterminado: true,
            motivo: `Tablero "${tablero.nombre}": ${alim.motivo}`,
          };
        }
        return {
          aplica: true,
          ok: false,
          tramoFallido: true,
          motivo: `Tablero "${tablero.nombre}" ya no cumple su propio límite de tramo (3%) por separado: ${alim.error}`,
        };
      }

      deltaVPorTramo.push(Number(tablero.tensionAlimentacion) * (alim.caidaPct / 100));
    }

    // Usuario, 2026-11-21 (REBT ITC-BT-19 §2.2.2): límite ACUMULADO
    // propio por normativa (ver Normativa.limiteCaidaTensionAcumuladaPct
    // en iec/es.ts) — si la normativa activa no define ese override
    // (NEC/CIEN), se sigue usando el 5% provisional de siempre, CERO
    // cambio. La clase (alumbrado/otros usos) del circuito ORIGEN de la
    // cadena es la que manda para el % acumulado total, igual que para
    // su propio tramo.
    const normativa = NormativaMediator.obtener(normativaId ?? DataProvider.getNormativaActivaId());
    let limitePctOverride;
    if (normativa?.limiteCaidaTensionAcumuladaPct) {
      const equiposDelCircuito = (equipos ?? DataProvider.getEquipos()).filter((e) => e.circuitoId === circuito.id);
      limitePctOverride = normativa.limiteCaidaTensionAcumuladaPct({
        tipoInstalacion: tipoInstalacion ?? DataProvider.getTipoInstalacion() ?? "",
        claseCircuito: claseCircuitoREBT(equiposDelCircuito),
        tieneTransformadorPropio: this.tieneTransformadorPropio(circuito.tableroId, {
          tableros: listaTableros,
          fuentesEnergia,
          transformadores,
        }),
      });
    }

    // Usuario, 2026-11-21 (ITC-BT-19 §2.2.2, cita exacta: "El valor de
    // la caída de tensión podrá compensarse entre la de la instalación
    // interior y la de las derivaciones individuales, de forma que la
    // caída de tensión total sea inferior a la suma de los valores
    // límites especificados para ambas" + ITC-BT-15 apdo.3.b para el
    // límite propio de la DI) — decisión de modelado confirmada por el
    // usuario: la derivación individual ES el alimentador del tablero
    // "vivienda" (hijo directo de un tablero "edificio" con
    // simultaneidadREBT.activa) hacia ese edificio — reusa el modelo de
    // ITC-BT-10 ya existente, sin inventar un concepto nuevo.
    //
    // Si el edificio tiene SU PROPIO alimentador hacia arriba (hacia la
    // acometida), ese tramo es la LGA (ITC-BT-14) — un límite propio
    // DISTINTO (0,5%/1%, ver la relación "LGA+DI=1,5%" del documento
    // del usuario), que esta función NO modela ni valida: cada tramo
    // de la cadena YA pasó su propio chequeo individual en el loop de
    // arriba (seleccionarSeccion contra el 3% fijo), así que no queda
    // sin verificar — solo se EXCLUYE de ESTE total en particular,
    // para no mezclar un tercer segmento en una suma que ITC-BT-19
    // define para solo dos (DI + interior).
    let deltaVParaEvaluar = deltaVPorTramo;
    let limitePctFinal = limitePctOverride;
    let cantidadTablerosIncluidos = cadena.length;

    const indiceViviendaEnCadena = cadena.findIndex((t) => {
      const padreDeT = listaTableros.find((p) => p.id === t.tableroPadreId);
      return (padreDeT && simultaneidadDe(padreDeT)?.activa) === true;
    });
    if (indiceViviendaEnCadena >= 0 && limitePctOverride != null) {
      const edificio = listaTableros.find((p) => p.id === cadena[indiceViviendaEnCadena].tableroPadreId);
      const limiteDI = limiteCaidaTensionDI_REBT(edificio ? simultaneidadDe(edificio)?.esquemaContadores : undefined);
      if (limiteDI != null) {
        const indiceTramoDI = 1 + indiceViviendaEnCadena; // índice 0 de deltaVPorTramo es el circuito propio
        deltaVParaEvaluar = deltaVPorTramo.slice(0, indiceTramoDI + 1); // circuito + tramos hasta la DI inclusive, nunca lo que esté arriba (LGA)
        limitePctFinal = limitePctOverride + limiteDI;
        cantidadTablerosIncluidos = indiceTramoDI;
      }
    }

    const evaluacion = evaluarCaidaAcumulada(deltaVParaEvaluar, Number(circuito.voltaje), limitePctFinal);

    return {
      ...evaluacion,
      ok: true,
      cantidadTableros: cantidadTablerosIncluidos,
    };
  },

  /**
   * Cortocircuito (trifásico o monofásico, según el transformador) EN
   * LOS BORNES de `tableroId`, recorriendo la misma cadena ascendente
   * que caidaAcumuladaDesdeCircuito hasta encontrar un transformador
   * propio — acumula la impedancia (R+jX) de CADA alimentador de la
   * cadena (incluido el del propio tableroId) sumada a la del
   * transformador mismo (%Z + X/R si está disponible, ver
   * cortocircuito.ts), y calcula la Icc resultante.
   *
   * Usuario, 2026-11-21 ("necesito la tabla de X/R para seguir el
   * cortocircuito más allá de los bornes del transformador" + tabla
   * citada aportada): cierra parcialmente el "FUERA DE ALCANCE" de
   * calcularAlimentadorAgregado/caidaTensionAcumulada.js — SOLO para
   * el caso donde la cadena ascendente termina en un transformador
   * propio (el único origen con impedancia de fuente conocida hoy).
   * Acometida o fuente (batería/generador) siguen `aplica:false`, sin
   * dato real de impedancia — mismo criterio que siempre, no se
   * inventa una.
   *
   * Si el transformador no tiene %Z y/o X/R cargados, igual intenta:
   * calcularImpedanciaTransformadorOhm cae a su reparto degenerado
   * (r=0, x=Z) sin X/R — válido en los bornes, pero YA NO exacto en
   * cuanto se suma la impedancia de un conductor (que es justo lo que
   * hace esta función) — por eso el resultado trae `xrDisponible` para
   * que el llamador avise de esa limitación en vez de mostrar un
   * número con falsa precisión.
   *
   * Contrato de retorno:
   *   { aplica: false }                                   — tableroId no existe,
   *                                                           ciclo, o la cadena NO
   *                                                           termina en un
   *                                                           transformador propio
   *   { aplica: true, ok: false, pendiente: true, motivo } — falta un tramo de la cadena
   *   { aplica: true, ok: false, motivo }                  — falta dato de placa del
   *                                                           transformador (capacidad,
   *                                                           %Z, tensión)
   *   { aplica: true, ok: true, iccA, rTotalOhm, xTotalOhm,
   *     xrDisponible, xrInterpolado, cantidadTramos }
   *
   * `factorC` (IEC 60909, default 1.0 = caso MÁXIMO, el que siempre usó
   * esta función) — usuario, 2026-12-09, continuación de la auditoría
   * de cortocircuito (hallazgo 2, Icc MÍNIMA, item 13 de BACKLOG.md):
   * `iccMinimaCircuito` de más abajo pasa 0.95 para obtener la Icc en
   * los bornes en el caso MÍNIMO, y encadena la impedancia propia de UN
   * circuito en particular hasta su extremo más lejano — por eso acá
   * también se exponen `rTotalOhm`/`xTotalOhm` (antes solo internos):
   * son la impedancia acumulada hasta la barra de este tablero, lista
   * para que el llamador la trate como "fuente" de un tramo más abajo,
   * mismo patrón que ya usa esta función para encadenar varios tableros
   * entre sí.
   */
  cortocircuitoDesdeTablero(
    tableroId: string,
    { tableros, circuitos, resultados, normativaId, fuentesEnergia, transformadores, factorC = 1.0 }: {
      tableros?: Tablero[]; circuitos?: Circuito[]; resultados?: ResultadoCircuito[]; normativaId?: string | null; fuentesEnergia?: FuenteEnergia[]; transformadores?: Transformador[]; factorC?: number;
    } = {}
  ): ResultadoCortocircuitoTablero {
    const listaTableros = tableros ?? DataProvider.getTableros();
    const listaFuentesEnergia = fuentesEnergia ?? DataProvider.getFuentesEnergia();
    const listaTransformadores = transformadores ?? DataProvider.getTransformadores();

    const { cadena, ciclo } = obtenerCadenaAscendente(tableroId, listaTableros);
    if (ciclo || cadena.length === 0) {
      return { aplica: false };
    }

    const ultimo = cadena[cadena.length - 1];
    const origen = OrigenMediator.resolver(ultimo.tableroPadreId, listaTableros, listaFuentesEnergia, listaTransformadores);
    if (origen?.tipo !== "transformador") {
      return { aplica: false };
    }
    const transformador = origen.transformador;

    const xrResultado = obtenerXRTransformador({ capacidadKVA: transformador.capacidadKVA, tipoRefrigeracion: transformador.tipoRefrigeracion });
    const impedanciaTrafo = calcularImpedanciaTransformadorOhm({
      capacidadKVA: transformador.capacidadKVA,
      tensionSecundariaV: transformador.tensionSecundariaV,
      impedanciaPct: transformador.impedanciaPct,
      xr: xrResultado.disponible ? xrResultado.xr : null,
    });
    if (!impedanciaTrafo.disponible) {
      return { aplica: true, ok: false, motivo: impedanciaTrafo.motivo };
    }

    const normativa = NormativaMediator.obtener(normativaId ?? DataProvider.getNormativaActivaId());
    if (!normativa) {
      return { aplica: true, ok: false, motivo: "Normativa activa no resuelta." };
    }

    let rConductor = 0;
    let xConductor = 0;
    for (const tablero of cadena) {
      const alim = this.calcularAlimentadorAgregado(tablero.id!, { tableros: listaTableros, circuitos, resultados, normativaId });
      if (!alim.ok) {
        if (alim.pendiente) {
          return { aplica: true, ok: false, pendiente: true, motivo: `Tablero "${tablero.nombre}": ${alim.motivo}` };
        }
        return { aplica: true, ok: false, motivo: `Tablero "${tablero.nombre}" ya no cumple su propio límite de tramo: ${alim.error}` };
      }
      const longitudM = Number(tablero.longitudAlimentador);
      const material = (tablero.materialAlimentador || "cobre").toLowerCase();
      rConductor += resistenciaOhmKm(material, alim.areaMm2) * (longitudM / 1000);
      xConductor += (normativa.reactanciaOhmKm[alim.seccion] ?? 0) * (longitudM / 1000);
    }

    const vSecundaria = Number(transformador.tensionSecundariaV);
    const resultado =
      transformador.fases === "tri"
        ? calcularCortocircuitoTrifasico(vSecundaria, impedanciaTrafo.impedancia, rConductor, xConductor, factorC)
        : calcularCortocircuitoMonofasico(vSecundaria, impedanciaTrafo.impedancia, rConductor, xConductor, factorC);
    const rTotalOhm = "rTotalOhm" in resultado ? resultado.rTotalOhm : resultado.rLazoOhm;
    const xTotalOhm = "xTotalOhm" in resultado ? resultado.xTotalOhm : resultado.xLazoOhm;

    return {
      aplica: true,
      ok: true,
      iccA: resultado.iccA,
      rTotalOhm,
      xTotalOhm,
      xrDisponible: xrResultado.disponible,
      xrInterpolado: xrResultado.disponible ? xrResultado.interpolado : null,
      cantidadTramos: cadena.length,
    };
  },

  /**
   * Icc MÍNIMA en el extremo MÁS LEJANO de UN circuito en particular
   * (factor c≈0,95, IEC 60909) — BACKLOG item 13, hallazgo 2 (antes
   * pospuesto por decisión del usuario, resuelto 2026-12-09). A
   * diferencia de `cortocircuitoDesdeTablero` (Icc en la BARRA del
   * tablero, caso MÁXIMO c=1.0, para verificar la Icu del breaker), acá
   * se encadena ADEMÁS la impedancia propia de `circuitoId` (su propia
   * distancia/material/sección ya dimensionada) hasta su punto más
   * lejano — es la Icc que de verdad "ve" una falla al final de ESE
   * circuito, no en la barra.
   *
   * Reusa `cortocircuitoDesdeTablero(..., {factorC:0.95})` para la
   * impedancia aguas arriba hasta la barra (mismo "aplica" — solo
   * cuando la cadena termina en un transformador propio) y trata su
   * `rTotalOhm`/`xTotalOhm` como la "fuente" de un tramo más, igual
   * patrón que esa función ya usa para encadenar varios tableros entre
   * sí (ver su comentario). Usa las FASES/TENSIÓN del CIRCUITO, no las
   * del transformador — un circuito mono colgado de un origen trifásico
   * falla línea-neutro en SU propio extremo, no línea-línea.
   *
   * Decisión del usuario (`AskUserQuestion`, 2026-12-09): el ✓/✗ compara
   * contra el disparo magnético garantizado de la curva declarada
   * (`Circuito.curvaDisparo`, B/C/D — IEC 60898-1, ver
   * verificarDisparoMinimo en cortocircuito.ts) × el breaker ya
   * calculado de ese circuito. Si el circuito no declaró curva, se
   * expone igual la Icc mínima (dato nuevo, útil de por sí) pero
   * `cumple`/`corrienteDisparoRequeridaA` quedan en null — no se inventa
   * una curva que el usuario no eligió.
   *
   * CORRECCIÓN (mismo día, duda del usuario): esa comparación queda
   * gateada a `normativa.familia === "IEC"` — los breakers NEC/CIEN
   * típicos no usan curva B/C/D (eso es un concepto de MCB tipo IEC
   * 60898), y los pocos UL 489/1077 "dual-listados" que sí la llevan
   * usan rangos distintos, no verificados. `iccMinA` sigue siendo física
   * pura y se calcula para cualquier normativa.
   *
   * Contrato de retorno:
   *   { aplica: false }                                   — circuito/tablero no existe,
   *                                                           o la cadena NO termina en
   *                                                           un transformador propio
   *   { aplica: true, ok: false, pendiente: true, motivo } — falta un tramo de la cadena
   *   { aplica: true, ok: false, motivo }                  — el circuito en sí no
   *                                                           dimensiona (sin equipos,
   *                                                           etc.) o falta dato de
   *                                                           placa del transformador
   *   { aplica: true, ok: true, iccMinA, breakerA,
   *     curvaDisparo, corrienteDisparoRequeridaA, cumple,
   *     cantidadTramos }
   */
  iccMinimaCircuito(
    circuitoId: string,
    { tableros, circuitos, resultados, normativaId, fuentesEnergia, transformadores }: {
      tableros?: Tablero[]; circuitos?: Circuito[]; resultados?: ResultadoCircuito[]; normativaId?: string | null; fuentesEnergia?: FuenteEnergia[]; transformadores?: Transformador[];
    } = {}
  ): ResultadoIccMinimaCircuito {
    const listaCircuitos = circuitos ?? DataProvider.getCircuitos();
    const listaResultados = resultados ?? DataProvider.getResultados();

    const circuito = listaCircuitos.find((c) => c.id === circuitoId);
    if (!circuito || !circuito.tableroId) {
      return { aplica: false };
    }

    const busbar = this.cortocircuitoDesdeTablero(circuito.tableroId, { tableros, circuitos: listaCircuitos, resultados: listaResultados, normativaId, fuentesEnergia, transformadores, factorC: 0.95 });
    if (!busbar.aplica) {
      return { aplica: false };
    }
    if (!busbar.ok) {
      return busbar.pendiente ? { aplica: true, ok: false, pendiente: true, motivo: busbar.motivo } : { aplica: true, ok: false, motivo: busbar.motivo };
    }

    const resultadoPropio = listaResultados.find((r) => r.id === circuitoId);
    if (!resultadoPropio || !resultadoPropio.ok) {
      return { aplica: true, ok: false, motivo: `Circuito "${circuito.nombre}" todavía no dimensiona correctamente — no se puede calcular su Icc mínima.` };
    }

    const normativa = NormativaMediator.obtener(normativaId ?? DataProvider.getNormativaActivaId());
    if (!normativa) {
      return { aplica: true, ok: false, motivo: "Normativa activa no resuelta." };
    }

    const distanciaM = Number(circuito.distancia);
    const material = (circuito.material || "cobre").toLowerCase();
    const rCircuitoPropio = resistenciaOhmKm(material, resultadoPropio.areaMm2) * (distanciaM / 1000);
    const xCircuitoPropio = (normativa.reactanciaOhmKm[resultadoPropio.seccion] ?? 0) * (distanciaM / 1000);

    const fases = circuito.fases.toLowerCase();
    const tensionV = Number(circuito.voltaje);
    const resultadoFinal =
      fases === "tri"
        ? calcularCortocircuitoTrifasico(tensionV, { r: busbar.rTotalOhm, x: busbar.xTotalOhm }, rCircuitoPropio, xCircuitoPropio, 0.95)
        : calcularCortocircuitoMonofasico(tensionV, { r: busbar.rTotalOhm, x: busbar.xTotalOhm }, rCircuitoPropio, xCircuitoPropio, 0.95);

    const breakerA = resultadoPropio.breaker;
    const curvaDisparo = circuito.curvaDisparo || "";
    // Gateado a IEC (REBT) — usuario, 2026-12-09, duda planteada al armar
    // el selector de protección NEC/CIEN: los multiplicadores B=5/C=10/
    // D=20×In son IEC 60898. Los breakers NEC/CIEN típicos (Square D QO,
    // Eaton BR/CH) NI SIQUIERA llevan curva — y los pocos UL 489/1077
    // "dual-listados" que sí la llevan usan rangos distintos a los IEC
    // (ej. C arranca en 7× según fabricante, no 5×) — no verificado, no
    // se inventa. La Icc mínima en sí (iccMinA) sigue calculándose para
    // cualquier normativa (es física pura); solo el ✓/✗ contra la curva
    // queda sin comparar fuera de IEC.
    // K/Z (agregadas 2026-12-11) tampoco entran acá: no hay un
    // multiplicador único verificado entre fabricantes para esas 2 —
    // ver la nota junto a MULTIPLICADOR_DISPARO_MAGNETICO en cortocircuito.ts.
    const curvaConMultiplicadorVerificado = curvaDisparo === "B" || curvaDisparo === "C" || curvaDisparo === "D" ? curvaDisparo : null;
    const chequeo = normativa.familia === "IEC" && curvaConMultiplicadorVerificado && breakerA != null ? verificarDisparoMinimo(resultadoFinal.iccA, curvaConMultiplicadorVerificado, breakerA) : null;

    return {
      aplica: true,
      ok: true,
      iccMinA: resultadoFinal.iccA,
      breakerA,
      curvaDisparo,
      corrienteDisparoRequeridaA: chequeo?.corrienteDisparoRequeridaA ?? null,
      cumple: chequeo?.cumple ?? null,
      cantidadTramos: busbar.cantidadTramos,
    };
  },

  /**
   * Dimensiona el alimentador de `tableroId` agregando la demanda de
   * TODO su subárbol: sus circuitos propios + la demanda YA CALCULADA
   * de cada uno de sus tableros hijos (que a su vez agregan la de los
   * suyos, recursivamente — puede haber varias ramas, no un solo
   * camino, ver obtenerArbolDescendentePostOrden).
   *
   * Un tablero solo se puede calcular cuando TODOS sus hijos ya se
   * calcularon — por eso se resuelve el subárbol completo en orden
   * post-orden (hijos antes que el padre) y se memoiza en `agregados`,
   * nunca se recalcula un tablero dos veces.
   *
   * Reusa la función pura calcularAlimentador SIN tocarla: la demanda
   * de cada hijo ya calculado se adapta a la forma que espera
   * combinarResultadosCircuitos (cargaDemandaNormativaW, cosPhiEfectivo)
   * y se mezcla con los resultados reales de los circuitos propios —
   * el motor no distingue si una demanda vino de un circuito o de un
   * tablero hijo, es la misma física agregada.
   *
   * Contrato de retorno (mismo criterio que calcularAlimentador):
   *   { ok: false, ciclo: true, error }            — ciclo padre→hijos
   *   { ok: false, pendiente: true, motivo }        — falta un tramo del
   *                                                    subárbol por calcular
   *   { ok: false, error }                          — un tramo del
   *                                                    subárbol ya no cumple, o tableroId no existe
   *   { ok: true, potenciaTotalW, cosPhiCombinado,
   *     seccion, breaker, caidaPct, ... }           — igual forma que
   *                                                    calcularAlimentador,
   *                                                    + `simultaneidadREBT`
   *                                                    (detalle n/coeficiente/
   *                                                    mediaW/cargaW) cuando
   *                                                    t.simultaneidadREBT.activa
   *
   * FUERA DE ALCANCE a propósito (ver módulo origen y
   * caidaTensionAcumulada.js): transformadores, cambio de nivel de
   * tensión, balance de fases, subtablero con alimentación mixta
   * 120V/240V simultánea.
   */
  calcularAlimentadorAgregado(
    tableroId: string,
    { tableros, circuitos, resultados, normativaId, fuentesEnergia }: {
      tableros?: Tablero[]; circuitos?: Circuito[]; resultados?: ResultadoCircuito[]; normativaId?: string | null; fuentesEnergia?: FuenteEnergia[];
    } = {}
  ): ResultadoAlimentadorAgregado {
    const listaTableros = tableros ?? DataProvider.getTableros();
    const listaFuentesEnergia = fuentesEnergia ?? DataProvider.getFuentesEnergia();
    const { orden, ciclo, tableroCiclo } = obtenerArbolDescendentePostOrden(tableroId, listaTableros);

    if (ciclo) {
      return {
        ok: false,
        ciclo: true,
        error: `Ciclo detectado en la jerarquía de tableros al bajar por los hijos de "${tableroCiclo?.nombre ?? tableroId}" — revisá el tablero padre de esos tableros, nunca debería volver sobre sí mismo.`,
      };
    }

    if (orden.length === 0) {
      return { ok: false, error: `Tablero ${tableroId} no existe.` };
    }

    const normativa = NormativaMediator.obtener(normativaId ?? DataProvider.getNormativaActivaId());
    if (!normativa) {
      return { ok: false, error: "Normativa activa no resuelta." };
    }

    const listaCircuitos = circuitos ?? DataProvider.getCircuitos();
    const listaResultados = resultados ?? DataProvider.getResultados();
    const agregados: Record<string, ResultadoAlimentadorAgregado> = {}; // tableroId -> resultado ya calculado (memo, se llena en post-orden)

    for (const t of orden) {
      const tId = t.id!; // ver nota de tablero.id! más arriba — siempre viene de un tablero real ya guardado
      const hijos = hijosDeTablero(tId, listaTableros);
      // Edificio de viviendas REBT ITC-BT-10 (usuario, 2026-11-19): este
      // tablero es la "gestión de la conexión del edificio" — sus hijos
      // DIRECTOS son las "viviendas" (cada una gestiona sus propios
      // circuitos igual que siempre, nada cambia ahí). Ver
      // modules/motor/simultaneidadREBT.js.
      const simultaneidadActiva = simultaneidadDe(t)?.activa === true;

      // Un hijo "sin circuitos todavía" bloquea normalmente — salvo que
      // el padre tenga activo el modo de viviendas, en cuyo caso
      // ITC-BT-10 §2.2 YA da un respaldo normativo para ese caso exacto
      // (demanda desconocida → grado de electrificación mínimo). Fuera
      // de ese caso puntual (alimentador sin longitud, un nieto
      // pendiente, un tramo que no cumple) sigue bloqueando igual que
      // antes — el respaldo de ITC-BT-10 no cubre datos rotos.
      const hijoIncompleto = hijos.find((h) => {
        const r = agregados[h.id!];
        if (r?.ok) return false;
        if (simultaneidadActiva && r?.sinCircuitos) return false;
        return true;
      });

      if (hijoIncompleto) {
        // Nunca se suma 0 y se sigue como si el hijo no existiera: este
        // tablero hereda la misma falta de dato que su hijo, con el
        // motivo puntual de cuál hijo es.
        // Narrowed a "ok:false" porque es justo lo que hijoIncompleto.find()
        // arriba acaba de verificar para este hijo (nunca ok:true).
        const rHijo = agregados[hijoIncompleto.id!] as Extract<ResultadoAlimentadorAgregado, { ok: false }>;
        agregados[tId] = {
          ok: false,
          pendiente: !!rHijo.pendiente,
          motivo: `Tablero hijo "${hijoIncompleto.nombre}" ${
            rHijo.pendiente ? "todavía no tiene su alimentador calculado" : "no cumple su propio límite de tramo"
          }: ${rHijo.motivo || rHijo.error}`,
        };
        continue;
      }

      const circuitosPropios = circuitosDeTablero(tId, listaCircuitos);
      // Bug real encontrado en auditoría (usuario, 2026-12-08, "sigamos
      // con tablero/subtablero/alimentadores"): antes, un circuito
      // PROPIO (no un hijo) que todavía no calcula OK (sin equipos,
      // distancia rota, ningún calibre cumple, etc.) simplemente se
      // perdía acá — combinarResultadosCircuitos lo filtra por su
      // cuenta más abajo, así que el alimentador se dimensionaba
      // IGNORANDO esa carga en silencio, sin avisar que el total ya no
      // representa a todos los circuitos asignados. Mismo criterio
      // "nunca se suma 0 y se sigue como si no existiera" que ya se
      // aplica para un hijo incompleto (ver hijoIncompleto arriba) —
      // ahora también se aplica a los circuitos propios.
      const circuitoPropioIncompleto = circuitosPropios.find((c) => !listaResultados.find((r) => r.id === c.id)?.ok);
      if (circuitoPropioIncompleto) {
        const rCircuito = listaResultados.find((r) => r.id === circuitoPropioIncompleto.id);
        agregados[tId] = {
          ok: false,
          pendiente: true,
          motivo: `Circuito "${circuitoPropioIncompleto.nombre}" ${rCircuito ? "no calcula OK" : "todavía no se calculó"}: ${
            rCircuito && !rCircuito.ok ? rCircuito.error : "sin resultado todavía."
          }`,
        };
        continue;
      }

      const resultadosPropios = circuitosPropios
        .map((c) => listaResultados.find((r) => r.id === c.id))
        .filter(Boolean);

      // Disfrazadas de "resultado de circuito" para reusar
      // combinarResultadosCircuitos (vía calcularAlimentador) sin
      // tocarlo — ESE código, verificado, solo lee `.cargaDemandaNormativaW`
      // y `.cosPhiEfectivo` de cada entrada `ok:true`, nunca el resto del
      // contrato de ResultadoCircuito (normativa, tipo, etc., que estas
      // entidades no tienen por no ser circuitos reales) — el cast es
      // honesto sobre esa forma reducida, no un `any` de relleno.
      let pseudoResultadosHijos: ResultadoCircuito[];
      let cargaViviendas: ResultadoCargaSimultaneaViviendas | null = null;

      if (simultaneidadActiva && hijos.length > 0) {
        // ITC-BT-10 §3.1: potencia prevista de cada vivienda = su
        // demanda YA calculada si ya tiene circuitos propios, o el
        // mínimo de su grado de electrificación (el suyo propio si lo
        // eligió, si no el gradoPorDefecto del padre) cuando todavía no
        // tiene ninguno — mismo criterio del ejemplo oficial de la
        // Guía-BT-10 ("ya que no se conoce la previsión exacta de
        // demanda eléctrica").
        const potenciasViviendas = hijos.map((h) => {
          const r = agregados[h.id!];
          if (r?.ok) return r.potenciaTotalW;
          return potenciaMinimaGrado(h.gradoElectrificacion ?? simultaneidadDe(t)?.gradoPorDefecto ?? "");
        });
        cargaViviendas = calcularCargaSimultaneaViviendas(potenciasViviendas);
        // cosPhiEfectivo=1: ITC-BT-10 da potencias PREVISTAS a prever,
        // no cargas reales con un factor de potencia propio — mismo
        // criterio que demanda100() en IEC_ES (modules/normativa/iec/es.js).
        pseudoResultadosHijos = (cargaViviendas.ok
          ? [{ ok: true, cargaDemandaNormativaW: cargaViviendas.cargaW, cosPhiEfectivo: 1 }]
          : []) as ResultadoCircuito[]; // n inválido no debería pasar nunca (hijos.length ya es >0) — si pasa, no se inventa una carga.
      } else {
        // Demanda de cada hijo, YA agregada de su propio subárbol,
        // disfrazada de "resultado de circuito" para reusar
        // combinarResultadosCircuitos sin tocarlo.
        pseudoResultadosHijos = hijos.map((h) => ({
          ok: true,
          cargaDemandaNormativaW: agregados[h.id!].potenciaTotalW,
          cosPhiEfectivo: agregados[h.id!].cosPhiCombinado,
        })) as ResultadoCircuito[];
      }

      const tEfectivo = conRespaldoDeFuente(t, listaTableros, listaFuentesEnergia);
      const resultado = calcularAlimentador(tEfectivo, [...resultadosPropios, ...pseudoResultadosHijos], t.fases, normativa);
      // Detalle del cálculo REBT adjunto para que la UI lo muestre sin
      // recalcularlo (mismo criterio que contribuyentesPorLinea en
      // balanceFasesDeTablero) — campo opcional, no cambia el contrato
      // existente para quien no usa este modo.
      agregados[tId] = cargaViviendas ? { ...resultado, simultaneidadREBT: cargaViviendas } : resultado;
    }

    return agregados[tableroId];
  },

  /**
   * Balance de fases de UN tablero: % de desbalance de corriente entre
   * sus líneas (L1/L2/L3), agregando sus circuitos propios (según
   * circuito.lineas) + sus subtableros hijos DIRECTOS (según
   * hijo.lineasAlimentador, con la corriente YA agregada de todo el
   * subárbol de ese hijo vía calcularAlimentadorAgregado — NO hace
   * falta un recorrido recursivo propio para esto, ya lo resuelve esa
   * función; acá solo se reparte ese total entre las líneas del padre
   * que ese hijo declara usar).
   *
   * Por qué CORRIENTE, no potencia: un circuito/alimentador bifásico no
   * "reparte" su corriente entre sus dos líneas, la misma corriente
   * atraviesa ambas — ver la nota completa en modules/motor/balanceFases.js.
   *
   * Mismo criterio "nunca sumar 0 y seguir" que caidaAcumuladaDesdeCircuito:
   * si CUALQUIER circuito propio o hijo directo no tiene línea(s)
   * asignada(s) todavía, o no calcula OK, el resultado es
   * `noDeterminado`, no un % parcial que omite esa carga en silencio.
   *
   * Contrato de retorno:
   *   { aplica: false }                             — tablero mono (nada
   *                                                     que balancear),
   *                                                     o sin circuitos/hijos
   *   { aplica: true, ok: false, noDeterminado: true, motivo }
   *   { aplica: true, ok: true, porLinea, porcentajeDesbalance,
   *     limitePct, excede, contribuyentesPorLinea }
   *
   * `contribuyentesPorLinea`: { L1: [{tipo:"circuito"|"subtablero", id,
   * nombre, corrienteA}], ... } — mismos totales que `porLinea`,
   * desglosados por quién aporta cuánto. Lo usa PanelTableros.jsx para
   * sugerir qué mover cuando `excede` es true, sin tener que repetir
   * este recorrido en la UI.
   *
   * UMBRAL: 10% recomendado (CONFIRMADO, ver UMBRAL_DESBALANCE_FASES_PCT
   * en shared/constants/constantes.ts), MODIFICABLE vía
   * Config.limites.desbalanceFasesPct o pasando `umbralPct` explícito
   * acá (Ajustes, en la UI) — si el umbral efectivo supera el
   * recomendado, el resultado trae una advertencia seria (ver
   * modules/motor/balanceFases.js), no lo permite en silencio.
   * CONECTADO a la UI (PanelTableros.jsx + TablaResultados.jsx, líneas
   * y balance visibles). FUERA DE ALCANCE todavía: subtablero con
   * alimentación mixta 120V/240V simultánea.
   */
  balanceFasesDeTablero(
    tableroId: string,
    { tableros, circuitos, resultados, normativaId, umbralPct }: {
      tableros?: Tablero[]; circuitos?: Circuito[]; resultados?: ResultadoCircuito[]; normativaId?: string | null; umbralPct?: number;
    } = {}
  ): ResultadoBalanceTablero {
    const listaTableros = tableros ?? DataProvider.getTableros();
    const tablero = listaTableros.find((t) => t.id === tableroId);
    if (!tablero) {
      return { aplica: false };
    }
    if (tablero.fases === "mono") {
      return { aplica: false }; // una sola línea -- no hay nada que balancear
    }

    const listaCircuitos = circuitos ?? DataProvider.getCircuitos();
    const listaResultados = resultados ?? DataProvider.getResultados();
    const circuitosPropios = circuitosDeTablero(tableroId, listaCircuitos);
    const hijos = hijosDeTablero(tableroId, listaTableros);

    if (circuitosPropios.length === 0 && hijos.length === 0) {
      return { aplica: false }; // nada que balancear todavía
    }

    // Bug real encontrado en auditoría (usuario, 2026-12-08, "sigamos
    // con tablero/subtablero/alimentadores"): arrancar `aportes` vacío
    // significa que una línea SIN ningún circuito/subtablero asignado
    // todavía (ej. un tablero trifásico donde, por error, todo quedó
    // en L1/L2 y nada en L3) ni siquiera aparece en la comparación —
    // balanceFases() solo ve las líneas con al menos 1 aporte, así que
    // el caso de desbalance MÁS SEVERO posible (una fase entera a 0A)
    // quedaba invisible en vez de disparar la advertencia. Se arranca
    // con TODAS las líneas que el tablero realmente tiene (según sus
    // fases), en 0A, para que una línea sin carga SÍ entre al cálculo.
    const aportes: Record<string, number> = Object.fromEntries(lineasDisponiblesDeTablero(tablero.fases as Fases).map((l) => [l, 0]));
    // Quién aporta cuánto a cada línea — mismos totales que `aportes`,
    // desglosados por origen. No alimenta el cálculo (eso es `aportes`
    // solo); existe para que la UI pueda sugerir qué mover sin tener
    // que recorrer todo esto de nuevo por su cuenta.
    const contribuyentesPorLinea: Record<string, ContribuyenteLinea[]> = {};
    function registrarContribuyente(linea: string, item: ContribuyenteLinea): void {
      (contribuyentesPorLinea[linea] ??= []).push(item);
    }

    for (const c of circuitosPropios) {
      if (!c.lineas || c.lineas.length === 0) {
        return {
          aplica: true,
          ok: false,
          noDeterminado: true,
          motivo: `Circuito "${c.nombre}" todavía no tiene línea(s) asignada(s).`,
        };
      }
      const r = listaResultados.find((res) => res.id === c.id);
      if (!r?.ok) {
        return {
          aplica: true,
          ok: false,
          noDeterminado: true,
          motivo: `Circuito "${c.nombre}" todavía no calcula OK.`,
        };
      }
      for (const linea of c.lineas as string[]) {
        aportes[linea] = (aportes[linea] ?? 0) + r.corrienteDiseno;
        registrarContribuyente(linea, { tipo: "circuito", id: c.id, nombre: c.nombre, corrienteA: r.corrienteDiseno });
      }
    }

    for (const hijo of hijos) {
      if (!hijo.lineasAlimentador || hijo.lineasAlimentador.length === 0) {
        return {
          aplica: true,
          ok: false,
          noDeterminado: true,
          motivo: `Subtablero "${hijo.nombre}" todavía no tiene línea(s) de alimentador asignada(s).`,
        };
      }
      const alimHijo = this.calcularAlimentadorAgregado(hijo.id!, {
        tableros: listaTableros,
        circuitos: listaCircuitos,
        resultados: listaResultados,
        normativaId,
      });
      if (!alimHijo.ok) {
        return {
          aplica: true,
          ok: false,
          noDeterminado: true,
          motivo: `Subtablero "${hijo.nombre}": ${alimHijo.motivo || alimHijo.error}`,
        };
      }
      for (const linea of hijo.lineasAlimentador) {
        aportes[linea] = (aportes[linea] ?? 0) + alimHijo.corrienteDiseno;
        registrarContribuyente(linea, { tipo: "subtablero", id: hijo.id!, nombre: hijo.nombre, corrienteA: alimHijo.corrienteDiseno });
      }
    }

    const resultado = balanceFases(aportes, umbralPct ?? Config.limites.desbalanceFasesPct);
    if (!resultado.aplica) {
      return { aplica: false };
    }

    return { ...resultado, ok: true, contribuyentesPorLinea };
  },
};
