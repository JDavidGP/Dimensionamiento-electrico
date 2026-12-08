/**
 * PlanoMediator
 * Responsabilidad: dominio Plano — calibración de escala, grafo de
 * nodos/segmentos (paredes) en metros reales, habitaciones derivadas,
 * y las transformaciones de vista (zoom/pan) puramente matemáticas.
 * Ver PLANO_INTELIGENTE_DISENO.md para el porqué completo de esta
 * separación (independencia de dispositivo/resolución/DPI).
 *
 * Cruza hacia modules/geometria/ (núcleo compartido) — permitido a
 * nivel mediador, mismo patrón que OrigenMediator → modules/motor/
 * transformador.js (ver ARCHITECTURE.md §11).
 *
 * NO muta el proyecto — solo fábricas/cálculos puros; la escritura
 * real la hace la capa de aplicación (hook), igual criterio que el
 * resto de los mediadores de dominio. NUNCA depende de `window`,
 * `devicePixelRatio` ni del DOM — eso es responsabilidad exclusiva del
 * componente de render (PlanoCanvas.jsx).
 */
import {
  crearNodo,
  nodoCercano,
  crearSegmento,
  editarSegmento,
  eliminarNodo,
  eliminarSegmento,
  crearHabitacion,
  crearHabitacionRectangular,
  habitacionQueContiene,
  moverNodos,
  crearRutaConductor,
  eliminarRutaConductor,
  vincularRutaConductor,
  desvincularRutaConductor,
  liberarRutasDeEntidad,
  migrarRutaConductor,
  conteoVinculosPorSegmento,
  crearMarcadorEquipo,
  editarMarcadorEquipo,
  eliminarMarcadorEquipo,
  liberarMarcadoresDeEntidad,
  migrarMarcadorEquipo,
  calcularEscala,
  calcularEscalaPorPerimetro,
  imagenAModelo,
  modeloAImagen,
  RADIO_SNAP_METROS,
  pixelBordeMasFuerte,
  RADIO_BUSQUEDA_BORDE_PX,
  UMBRAL_MAGNITUD_BORDE,
  calcularHomografia,
  aplicarHomografia,
  invertirMatriz3x3,
  generarDXF,
  codificarDXFComoBytes,
  detectarParedesCandidatas,
  calcularCrucesPared,
  ANGULO_MINIMO_CRUCE_GRADOS,
  cajaDeHabitacion,
  calcularDeltaConEnganche,
  detectarCaras,
  caminoMasCorto,
  calcularExtraAlturaInstalacion,
  calcularLongitudEsperadaRuta,
  OPCIONES_TIPO_AMBIENTE,
  requiereProteccionGFCI,
  requiereProteccionAFCI,
  ANCHO_VOLUMEN_2_M,
  ANCHO_VOLUMEN_3_M,
  RADIO_VOLUMEN1_DEFECTO_M,
  SENSIBILIDAD_MAXIMA_VOLUMEN3_MA,
  ALTURA_LIMITE_VOLUMEN_BASE_M,
  ALTURA_LIMITE_VOLUMEN_TECHO_MAX_M,
  limiteAlturaM,
  clasificarDistanciaBano,
  fuenteAguaMasCercana,
  evaluarZonaBano,
  OPCIONES_VARIANTE_CAJA_EMPALME,
  obtenerVarianteCajaEmpalme,
  etiquetaVarianteCajaEmpalme,
} from "../../modules/plano/index.ts";
import {
  distancia,
  areaPoligono,
  perimetroPoligono,
  puntoDentroDePoligono,
  interseccionCirculos,
  transformVistaInicial,
  aPantalla,
  aModelo,
  aplicarZoom,
  aplicarPan,
  ajustarAVentana,
  ZOOM_MIN,
  ZOOM_MAX,
  puntoConAnguloSnapeado,
  SNAP_ANGULO_TOLERANCIA_GRADOS,
} from "../../modules/geometria/index.ts";
import { CATALOGO_COMPONENTES, CATEGORIAS_COMPONENTE, obtenerComponente, componentesPorCategoria, componentesPorCategoriaPlano } from "../../shared/data/bibliotecaComponentes.ts";
import { OrigenMediator } from "./OrigenMediator.ts";
import type { NodoPlano, RutaConductorPlano, MarcadorEquipoPlano, Punto, EntidadVinculadaRuta } from "../../modules/plano/tipos.ts";
import type { Circuito, Equipo } from "../../modules/validacion/tipos.ts";
import type { Tablero, FuenteEnergia, Transformador } from "../services/DataProvider.ts";
import type { Diferencial } from "../../modules/diferencial/tipos.ts";
import type { NodoDiagrama, ConexionDiagrama } from "../../modules/diagrama/tipos.ts";

export const PlanoMediator = {
  RADIO_SNAP_METROS,
  ZOOM_MIN,
  ZOOM_MAX,
  RADIO_BUSQUEDA_BORDE_PX,
  UMBRAL_MAGNITUD_BORDE,
  pixelBordeMasFuerte,
  detectarParedesCandidatas,
  puntoConAnguloSnapeado,
  SNAP_ANGULO_TOLERANCIA_GRADOS,

  crearNodo,
  nodoCercano,
  crearSegmento,
  editarSegmento,
  eliminarNodo,
  eliminarSegmento,
  crearHabitacion,
  crearHabitacionRectangular,
  habitacionQueContiene,
  moverNodos,
  crearRutaConductor,
  eliminarRutaConductor,
  vincularRutaConductor,
  desvincularRutaConductor,
  liberarRutasDeEntidad,
  migrarRutaConductor,
  conteoVinculosPorSegmento,
  calcularCrucesPared,
  ANGULO_MINIMO_CRUCE_GRADOS,
  cajaDeHabitacion,
  calcularDeltaConEnganche,
  detectarCaras,
  caminoMasCorto,
  calcularExtraAlturaInstalacion,
  calcularLongitudEsperadaRuta,
  OPCIONES_TIPO_AMBIENTE,
  requiereProteccionGFCI,
  requiereProteccionAFCI,
  ANCHO_VOLUMEN_2_M,
  ANCHO_VOLUMEN_3_M,
  RADIO_VOLUMEN1_DEFECTO_M,
  SENSIBILIDAD_MAXIMA_VOLUMEN3_MA,
  ALTURA_LIMITE_VOLUMEN_BASE_M,
  ALTURA_LIMITE_VOLUMEN_TECHO_MAX_M,
  limiteAlturaM,
  clasificarDistanciaBano,
  fuenteAguaMasCercana,
  evaluarZonaBano,
  OPCIONES_VARIANTE_CAJA_EMPALME,
  obtenerVarianteCajaEmpalme,
  etiquetaVarianteCajaEmpalme,

  /**
   * Circuitos/tableros candidatos para vincular a una ruta de
   * conductor (autocompletar distancia/alimentador) — usuario,
   * 2026-11-22. Generalizado a varios vínculos por ruta (usuario,
   * 2026-12-08, BACKLOG.md item 6 Parte A): el criterio de exclusión ya
   * no es global (antes: "vinculado a UNA ruta ya no aparece en
   * ninguna otra") — ahora es el mismo que controlaMarcadorIds
   * (interruptor→luminaria): solo se excluye lo que YA está vinculado
   * a ESTA MISMA ruta, para no listarlo 2 veces. El mismo circuito
   * puede estar vinculado a varias rutas distintas a la vez (tramos
   * consecutivos de su propio recorrido: un tramo compartido con otros
   * circuitos + su propio tramo final en solitario).
   */
  candidatosEntidadRuta({ circuitos = [], tableros = [], rutas = [], rutaId = null }: { circuitos?: Circuito[]; tableros?: Tablero[]; rutas?: RutaConductorPlano[]; rutaId?: string | null } = {}) {
    const rutaActual = rutas.find((r) => r.id === rutaId);
    const vinculados = new Set((rutaActual?.vinculos ?? []).map((v) => v.entidadId));
    return {
      circuitos: circuitos.filter((c) => !vinculados.has(c.id)),
      tableros: tableros.filter((t) => !vinculados.has(t.id)),
    };
  },

  /** Las entidades reales (circuitos/tableros) vinculadas a esta ruta — [] si no tiene vínculos; un vínculo a una entidad ya eliminada se omite en silencio (no revienta, no la "resucita"). */
  resolverEntidadesRuta(ruta: RutaConductorPlano | null | undefined, { circuitos = [], tableros = [] }: { circuitos?: Circuito[]; tableros?: Tablero[] } = {}) {
    if (!ruta?.vinculos?.length) return [];
    return ruta.vinculos
      .map((v) => (v.entidadTipo === "circuito" ? circuitos.find((c) => c.id === v.entidadId) : tableros.find((t) => t.id === v.entidadId)))
      .filter((e): e is Circuito | Tablero => Boolean(e));
  },

  /**
   * Para cada marcador "caja_empalme", qué circuitos/tableros tienen
   * una ruta YA VINCULADA cuyo camino pasa por el nodo más cercano a
   * esa caja — usuario, 2026-11-26, retomando el punto dejado
   * pendiente a propósito el 2026-11-24 ("la opción 1 me sirve por el
   * momento"): "que la caja de empalme sepa qué circuito(s) pasan por
   * ella". Puramente derivado — la caja sigue sin vincularse a nada
   * (entidadVinculada: null, ver bibliotecaComponentes.js), esto solo
   * LEE las rutas que ya existen. Una ruta generada por "Sugerir ruta
   * automática" pero todavía SIN vincular no cuenta — mismo criterio
   * que desincronizacionRutas/candidatosEntidadRuta: solo lo que el
   * usuario ya confirmó como la ruta real de ese circuito/tablero.
   */
  entidadesPorCajaEmpalme({ marcadores = [], nodos = [], rutas = [], circuitos = [], tableros = [] }: { marcadores?: MarcadorEquipoPlano[]; nodos?: NodoPlano[]; rutas?: RutaConductorPlano[]; circuitos?: Circuito[]; tableros?: Tablero[] } = {}) {
    const resultado: Record<string, { tipo: EntidadVinculadaRuta | null; id: string; nombre?: string }[]> = {};
    for (const marcador of marcadores) {
      if (marcador.tipo !== "caja_empalme") continue;
      const nodo = nodoCercano(marcador.punto, nodos);
      if (!nodo) {
        resultado[marcador.id] = [];
        continue;
      }
      const vistas = new Set<string>();
      const entidades: { tipo: EntidadVinculadaRuta | null; id: string; nombre?: string }[] = [];
      for (const ruta of rutas) {
        if (!ruta.nodoIds.includes(nodo.id)) continue;
        for (const vinculo of ruta.vinculos) {
          const clave = `${vinculo.entidadTipo}:${vinculo.entidadId}`;
          if (vistas.has(clave)) continue;
          vistas.add(clave);
          const entidad = vinculo.entidadTipo === "circuito" ? circuitos.find((c) => c.id === vinculo.entidadId) : tableros.find((t) => t.id === vinculo.entidadId);
          if (entidad) entidades.push({ tipo: vinculo.entidadTipo, id: entidad.id, nombre: entidad.nombre });
        }
      }
      resultado[marcador.id] = entidades;
    }
    return resultado;
  },

  /**
   * Detalle de una caja de empalme agrupado POR DUCTO (ruta) — a
   * diferencia de entidadesPorCajaEmpalme (lista plana y deduplicada,
   * sin importar por cuál ducto llega cada entidad), esto expone qué
   * trae CADA ducto por separado, incluyendo un ducto ya trazado pero
   * TODAVÍA sin ningún vínculo (el instalador ve que ahí converge un
   * tubo físico, aunque no haya confirmado qué circuito lleva) — Parte
   * B simplificada de BACKLOG.md item 6 (usuario, 2026-12-08: "lo
   * primero" — un resumen de solo lectura al abrir el detalle de la
   * caja, en vez de un editor de conexión interna). Puramente
   * derivado, mismo criterio de solo-lectura que entidadesPorCajaEmpalme.
   */
  detallePorCajaEmpalme({ marcadores = [], nodos = [], rutas = [], circuitos = [], tableros = [] }: { marcadores?: MarcadorEquipoPlano[]; nodos?: NodoPlano[]; rutas?: RutaConductorPlano[]; circuitos?: Circuito[]; tableros?: Tablero[] } = {}) {
    const resultado: Record<string, { rutaId: string; rutaNombre: string; vinculos: { tipo: EntidadVinculadaRuta; id: string; nombre?: string }[] }[]> = {};
    for (const marcador of marcadores) {
      if (marcador.tipo !== "caja_empalme") continue;
      const nodo = nodoCercano(marcador.punto, nodos);
      if (!nodo) {
        resultado[marcador.id] = [];
        continue;
      }
      const detalle: { rutaId: string; rutaNombre: string; vinculos: { tipo: EntidadVinculadaRuta; id: string; nombre?: string }[] }[] = [];
      for (const ruta of rutas) {
        if (!ruta.nodoIds.includes(nodo.id)) continue;
        const vinculosResueltos: { tipo: EntidadVinculadaRuta; id: string; nombre?: string }[] = [];
        for (const v of ruta.vinculos) {
          const entidad = v.entidadTipo === "circuito" ? circuitos.find((c) => c.id === v.entidadId) : tableros.find((t) => t.id === v.entidadId);
          if (entidad) vinculosResueltos.push({ tipo: v.entidadTipo, id: entidad.id, nombre: entidad.nombre });
        }
        detalle.push({ rutaId: ruta.id, rutaNombre: ruta.nombre, vinculos: vinculosResueltos });
      }
      resultado[marcador.id] = detalle;
    }
    return resultado;
  },

  calcularEscala,
  calcularEscalaPorPerimetro,
  imagenAModelo,
  modeloAImagen,

  transformVistaInicial,
  aPantalla,
  aModelo,
  aplicarZoom,
  aplicarPan,
  ajustarAVentana,

  distancia,
  areaPoligono,
  perimetroPoligono,
  puntoDentroDePoligono,
  interseccionCirculos,

  calcularHomografia,
  aplicarHomografia,
  invertirMatriz3x3,

  generarDXF,
  codificarDXFComoBytes,

  // Catálogo de tipos de equipo — EL MISMO que usa el diagrama unifilar
  // (shared/data/bibliotecaComponentes.ts), nunca un segundo catálogo
  // paralelo para los marcadores del plano.
  CATALOGO_COMPONENTES,
  CATEGORIAS_COMPONENTE,
  obtenerComponente,
  componentesPorCategoria,
  componentesPorCategoriaPlano,

  crearMarcadorEquipo,
  editarMarcadorEquipo,
  eliminarMarcadorEquipo,
  liberarMarcadoresDeEntidad,
  migrarMarcadorEquipo,

  /**
   * Entidades candidatas para vincular a un marcador de este `tipo`, en
   * el plano — EXCLUSIÓN PROPIA del plano, NO cruza con los vínculos
   * que ya tenga el diagrama unifilar (ver nota de arquitectura en
   * modules/plano/index.js): la misma entidad puede estar vinculada a
   * un nodo del diagrama Y a un marcador del plano a la vez, son
   * aspectos distintos (topología eléctrica vs. ubicación física).
   */
  candidatosEntidadEquipo(
    tipoEquipo: string,
    { tableros = [], equipos = [], circuitos = [], fuentesEnergia = [], transformadores = [], diferenciales = [], marcadores = [], marcadorId = null }: {
      tableros?: Tablero[]; equipos?: Equipo[]; circuitos?: Circuito[]; fuentesEnergia?: FuenteEnergia[]; transformadores?: Transformador[]; diferenciales?: Diferencial[]; marcadores?: MarcadorEquipoPlano[]; marcadorId?: string | null;
    } = {}
  ) {
    const comp = obtenerComponente(tipoEquipo);
    if (!comp?.entidadVinculada) return [];
    const vinculados = new Set(marcadores.filter((m) => m.id !== marcadorId && m.entidadId).map((m) => m.entidadId));

    if (comp.entidadVinculada === "tablero") {
      return tableros.filter((t) => !vinculados.has(t.id));
    }
    if (comp.entidadVinculada === "equipo") {
      return equipos.filter((e) => !vinculados.has(e.id));
    }
    if (comp.entidadVinculada === "circuito") {
      return circuitos.filter((c) => !vinculados.has(c.id));
    }
    if (comp.entidadVinculada === "fuenteEnergia") {
      const { GENERADOR, BATERIA } = OrigenMediator.TIPOS_FUENTE_ENERGIA;
      const tipoFuente = tipoEquipo === "generador" ? GENERADOR : tipoEquipo === "banco_baterias" ? BATERIA : null;
      return fuentesEnergia.filter((f) => (!tipoFuente || f.tipo === tipoFuente) && !vinculados.has(f.id));
    }
    if (comp.entidadVinculada === "transformador") {
      return transformadores.filter((t) => !vinculados.has(t.id));
    }
    if (comp.entidadVinculada === "diferencial") {
      return diferenciales.filter((d) => !vinculados.has(d.id));
    }
    return [];
  },

  /** La entidad real que representa este marcador, o null si no tiene vínculo o ya no existe. */
  resolverEntidadEquipo(
    marcador: MarcadorEquipoPlano | null | undefined,
    { tableros = [], equipos = [], circuitos = [], fuentesEnergia = [], transformadores = [], diferenciales = [] }: {
      tableros?: Tablero[]; equipos?: Equipo[]; circuitos?: Circuito[]; fuentesEnergia?: FuenteEnergia[]; transformadores?: Transformador[]; diferenciales?: Diferencial[];
    } = {}
  ) {
    if (!marcador?.entidadId) return null;
    const comp = obtenerComponente(marcador.tipo);
    if (comp?.entidadVinculada === "tablero") return tableros.find((t) => t.id === marcador.entidadId) ?? null;
    if (comp?.entidadVinculada === "equipo") return equipos.find((e) => e.id === marcador.entidadId) ?? null;
    if (comp?.entidadVinculada === "circuito") return circuitos.find((c) => c.id === marcador.entidadId) ?? null;
    if (comp?.entidadVinculada === "fuenteEnergia") return fuentesEnergia.find((f) => f.id === marcador.entidadId) ?? null;
    if (comp?.entidadVinculada === "transformador") return transformadores.find((t) => t.id === marcador.entidadId) ?? null;
    if (comp?.entidadVinculada === "diferencial") return diferenciales.find((d) => d.id === marcador.entidadId) ?? null;
    return null;
  },

  /**
   * Vista combinada "diagrama sobre plano" — usuario, 2026-11-22,
   * "continuemos con diagrama unifilar y planos como dos lienzos
   * separados" + elección explícita "Superponer el diagrama SOBRE el
   * plano". Los modelos de datos NO se fusionan: esto solo resuelve,
   * para cada ConexionDiagrama, el punto físico (en espacio del plano)
   * de sus dos extremos, buscando un MarcadorEquipoPlano que comparta
   * el mismo entidadId que el NodoDiagrama — el mismo mecanismo de
   * vínculo ya usado por candidatosEntidadEquipo/resolverEntidadEquipo,
   * solo que aquí cruza nodos del diagrama con marcadores del plano en
   * vez de marcadores con entidades reales.
   */
  conexionesDiagramaEnPlano({ nodosDiagrama = [], conexionesDiagrama = [], marcadoresEquipoPlano = [] }: { nodosDiagrama?: NodoDiagrama[]; conexionesDiagrama?: ConexionDiagrama[]; marcadoresEquipoPlano?: MarcadorEquipoPlano[] } = {}) {
    const puntoPorNodoId = new Map<string, Punto>();
    for (const nodo of nodosDiagrama) {
      if (!nodo.entidadId || !nodo.id) continue;
      const marcador = marcadoresEquipoPlano.find((m) => m.entidadId === nodo.entidadId);
      if (marcador) puntoPorNodoId.set(nodo.id, marcador.punto);
    }

    const conexiones: { id?: string; puntoOrigen: Punto; puntoDestino: Punto }[] = [];
    let sinResolver = 0;
    for (const conexion of conexionesDiagrama) {
      const puntoOrigen = puntoPorNodoId.get(conexion.nodoOrigenId);
      const puntoDestino = puntoPorNodoId.get(conexion.nodoDestinoId);
      if (puntoOrigen && puntoDestino) {
        conexiones.push({ id: conexion.id, puntoOrigen, puntoDestino });
      } else {
        sinResolver += 1;
      }
    }

    return { conexiones, sinResolver, totalConexiones: conexionesDiagrama.length };
  },
};
