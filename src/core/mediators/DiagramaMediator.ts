/**
 * DiagramaMediator
 * Responsabilidad: dominio Diagrama — modelo de nodos/conexiones del
 * diagrama unifilar. Fase 1 ("Motor de datos" + cardinalidad) y Fase 2
 * (motor de reglas eléctricas semántico, ver modules/diagrama/reglas.js)
 * de la spec del usuario (2026-11-20) ya están construidas. Autoorganización
 * (modules/diagrama/autoorganizar.js) y zoom/pan (modules/geometria/
 * vistaZoomPan.js, mismo núcleo compartido que ya usa Plano) agregados
 * después, mismo día, segundo pedido de una lista: PDF embebido (ya
 * hecho) → esto → escaneo por cámara/foto → coordenadas por texto en
 * el plano.
 *
 * Mismo criterio que TableroMediator/OrigenMediator: NO muta el
 * proyecto. Devuelve datos ya calculados/transformados; la escritura
 * real la hace la capa de aplicación (hook).
 *
 * Dependencias permitidas: funciones internas de modules/diagrama,
 * modules/geometria/ (núcleo compartido, permitido a nivel mediador —
 * mismo patrón que PlanoMediator → modules/geometria/, ver
 * ARCHITECTURE.md §11), DataProvider. Lo que sigue prohibido: UI, Documento.
 */
import {
  crearNodo,
  editarNodo,
  crearConexion,
  editarConexion,
  eliminarConexionesDeNodo,
  liberarNodosDeEntidad,
  validarConexion,
  validarReglaElectrica,
  autoorganizarNodos,
  elegirSimboloEquipo,
} from "../../modules/diagrama/index.ts";
import {
  transformVistaInicial,
  aPantalla,
  aModelo,
  aplicarZoom,
  aplicarPan,
  ajustarAVentana,
  ZOOM_MIN,
  ZOOM_MAX,
} from "../../modules/geometria/index.ts";
import { CATALOGO_COMPONENTES, CATEGORIAS_COMPONENTE, obtenerComponente, componentesPorCategoriaDiagrama, nombreComponentePorNormativa } from "../../shared/data/bibliotecaComponentes.ts";
import { DataProvider } from "../services/DataProvider.ts";
import type { Tablero, FuenteEnergia, Transformador } from "../services/DataProvider.ts";
import { Logger } from "../services/Logger.ts";
import { OrigenMediator } from "./OrigenMediator.ts";
import { NormativaMediator } from "./NormativaMediator.ts";
import { cantidadFasesDe } from "../../modules/motor/index.ts";
import type { NodoDiagrama, ConexionDiagrama, DatosNodo, DatosConexion } from "../../modules/diagrama/tipos.ts";
import type { Equipo, Circuito, Diferencial } from "../../modules/validacion/tipos.ts";
import type { ColorConductor } from "../../modules/normativa/tipos.ts";

export const DiagramaMediator = {
  // Catálogo expuesto para la UI — mismo patrón que OrigenMediator con sus enums.
  CATALOGO_COMPONENTES,
  CATEGORIAS_COMPONENTE,
  obtenerComponente,
  nombreComponentePorNormativa,
  // "soloPlano" (ej. caja de empalme) no es seleccionable acá —
  // ver componentesPorCategoriaDiagrama en bibliotecaComponentes.js.
  componentesPorCategoria: componentesPorCategoriaDiagrama,
  ZOOM_MIN,
  ZOOM_MAX,

  /** Posiciones nuevas (nodoId -> {x,y}) que acomodan el diagrama en capas según el sentido de las conexiones — el hook decide cómo aplicarlas. */
  autoorganizar(nodos?: Parameters<typeof autoorganizarNodos>[0], conexiones?: Parameters<typeof autoorganizarNodos>[1], opciones?: Parameters<typeof autoorganizarNodos>[2]) {
    return autoorganizarNodos(nodos ?? [], conexiones ?? [], opciones);
  },

  /** Símbolo del catálogo que mejor representa a un equipo, por palabras clave en su nombre/función (ver seleccionSimbolo.ts) — nunca certero, cae a "carga_especial" ante la duda. */
  elegirSimboloEquipo(equipo: Parameters<typeof elegirSimboloEquipo>[0]) {
    return elegirSimboloEquipo(equipo);
  },

  // Vista (zoom/pan) — matemática pura de modules/geometria/, mismo
  // núcleo que ya usa PlanoMediator, nunca efímera/con estado acá.
  transformVistaInicial,
  aPantalla,
  aModelo,
  aplicarZoom,
  aplicarPan,
  ajustarAVentana,

  /** Fábrica de un nodo nuevo (no lo guarda — eso lo hace el hook). */
  crearNodo(datos: DatosNodo) {
    return crearNodo(datos);
  },

  /** Devuelve el nodo editado; el hook decide cómo guardarlo. */
  editarNodo(nodo: NodoDiagrama, cambios: DatosNodo) {
    return editarNodo(nodo, cambios);
  },

  /** Conexiones que quedan tras eliminar un nodo (las suyas se eliminan, no quedan rotas). */
  conexionesTrasEliminarNodo(nodoId: string, conexiones?: ConexionDiagrama[]) {
    return eliminarConexionesDeNodo(nodoId, conexiones ?? []);
  },

  /** Fábrica de una conexión nueva, validada contra cardinalidad antes de crearla. */
  crearConexionValidada(datos: DatosConexion & { nodoOrigenId: string; nodoDestinoId: string }, nodos?: NodoDiagrama[], conexionesExistentes?: ConexionDiagrama[]) {
    const validacion = validarConexion(datos, nodos ?? [], conexionesExistentes ?? []);
    if (!validacion.valido) {
      Logger.warn("DiagramaMediator.crearConexionValidada: conexión rechazada", { motivo: validacion.motivo });
      return { ok: false as const, motivo: validacion.motivo };
    }
    return { ok: true as const, conexion: crearConexion(datos) };
  },

  /** Devuelve la conexión editada; el hook decide cómo guardarla. */
  editarConexion(conexion: ConexionDiagrama, cambios: DatosConexion) {
    return editarConexion(conexion, cambios);
  },

  validarConexion(conexionPropuesta: { nodoOrigenId: string; nodoDestinoId: string }, nodos?: NodoDiagrama[], conexionesExistentes?: ConexionDiagrama[]) {
    return validarConexion(conexionPropuesta, nodos ?? DataProvider.getNodosDiagrama(), conexionesExistentes ?? DataProvider.getConexionesDiagrama());
  },

  /** Solo la compatibilidad semántica tipo→tipo (sin cardinalidad ni existencia de nodos) — útil para la UI, ej. resaltar destinos válidos antes de arrastrar una conexión. */
  validarReglaElectrica(tipoOrigen: string, tipoDestino: string) {
    return validarReglaElectrica(tipoOrigen, tipoDestino);
  },

  // --- Sincronización con el modelo canónico (ARCHITECTURE.md §9) ---
  // El diagrama es una VISTA sobre circuitos/equipos/tableros/
  // fuentesEnergia, no una copia paralela. Estos métodos son el único
  // lugar donde el dominio Diagrama cruza hacia otros dominios (tablero/
  // equipo/fuenteEnergia) — permitido a nivel mediador (ver ARCHITECTURE.md
  // §11), nunca a nivel módulo puro.

  /**
   * Entidades candidatas para vincular a un nodo de tipo `tipoNodo` —
   * solo las del tipo correcto (según `entidadVinculada` del catálogo,
   * y además filtradas por TIPOS_FUENTE_ENERGIA cuando el tipo de nodo
   * es "generador" o "banco_baterias") y que ningún OTRO nodo ya tenga
   * vinculadas (relación 1 a 1 nodo↔entidad — evita dibujar el mismo
   * tablero/equipo/fuente dos veces). `nodoId` excluye al propio nodo
   * de esa exclusión cuando se está reeditando su vínculo.
   *
   * Equipo bajo un circuito ya conectado (usuario, 2026-12-11, proyecto
   * real: "pude... mezclar equipos de distinto circuito"): sin esto, un
   * nodo de equipo colgado del circuito "C1" en el árbol del diagrama
   * podía vincularse a un equipo de CUALQUIER circuito del proyecto
   * (candidatosEntidad solo miraba "¿está libre?", nunca "¿el padre
   * real de este nodo es el circuito al que este equipo pertenece?") —
   * el diagrama terminaba mintiendo sobre el modelo canónico (ver nota
   * de cabecera de DiagramaUnifilar.tsx: "el diagrama es una VISTA,
   * nunca una segunda fuente de verdad"). Si `conexiones` y `nodoId` se
   * pasan y el nodo YA tiene un padre tipo "circuito" vinculado, se
   * restringe a los equipos de ESE circuito. Sin padre aún (nodo recién
   * creado, todavía sin conectar) sigue mostrando todos los libres —
   * vincular es opcional y la topología puede completarse después.
   */
  candidatosEntidad(
    tipoNodo: string,
    { tableros = [], equipos = [], fuentesEnergia = [], transformadores = [], circuitos = [], diferenciales = [], nodos = [], nodoId = null, conexiones = [] }: { tableros?: Tablero[]; equipos?: Equipo[]; fuentesEnergia?: FuenteEnergia[]; transformadores?: Transformador[]; circuitos?: Circuito[]; diferenciales?: Diferencial[]; nodos?: NodoDiagrama[]; nodoId?: string | null; conexiones?: ConexionDiagrama[] } = {}
  ) {
    const comp = obtenerComponente(tipoNodo);
    if (!comp?.entidadVinculada) return [];
    const vinculados = new Set(nodos.filter((n) => n.id !== nodoId && n.entidadId).map((n) => n.entidadId));

    if (comp.entidadVinculada === "tablero") {
      return tableros.filter((t) => !vinculados.has(t.id));
    }
    if (comp.entidadVinculada === "equipo") {
      const disponibles = equipos.filter((e) => !vinculados.has(e.id));
      const padre = nodoId ? nodos.find((n) => n.id === conexiones.find((cx) => cx.nodoDestinoId === nodoId)?.nodoOrigenId) : null;
      if (padre?.tipo === "circuito" && padre.entidadId) {
        return disponibles.filter((e) => e.circuitoId === padre.entidadId);
      }
      return disponibles;
    }
    if (comp.entidadVinculada === "fuenteEnergia") {
      const { GENERADOR, BATERIA } = OrigenMediator.TIPOS_FUENTE_ENERGIA;
      const tipoFuente = tipoNodo === "generador" ? GENERADOR : tipoNodo === "banco_baterias" ? BATERIA : null;
      return fuentesEnergia.filter((f) => (!tipoFuente || f.tipo === tipoFuente) && !vinculados.has(f.id));
    }
    if (comp.entidadVinculada === "transformador") {
      return transformadores.filter((t) => !vinculados.has(t.id));
    }
    // "circuito" (PIA) y "diferencial" (ID) — mudados de Plano a acá
    // (usuario, 2026-12-03). El marcador del Plano ya vinculaba por
    // estos mismos entidadVinculada; esto solo extiende el mismo
    // mecanismo de "candidatos disponibles" al editor del Diagrama.
    if (comp.entidadVinculada === "circuito") {
      return circuitos.filter((c) => !vinculados.has(c.id));
    }
    if (comp.entidadVinculada === "diferencial") {
      return diferenciales.filter((d) => !vinculados.has(d.id));
    }
    return [];
  },

  /** La entidad real (tablero/equipo/fuenteEnergia/transformador/circuito/diferencial) que representa este nodo, o null si no tiene vínculo o la entidad ya no existe. */
  resolverEntidad(
    nodo: NodoDiagrama | null | undefined,
    { tableros = [], equipos = [], fuentesEnergia = [], transformadores = [], circuitos = [], diferenciales = [] }: { tableros?: Tablero[]; equipos?: Equipo[]; fuentesEnergia?: FuenteEnergia[]; transformadores?: Transformador[]; circuitos?: Circuito[]; diferenciales?: Diferencial[] } = {}
  ) {
    if (!nodo?.entidadId) return null;
    const comp = obtenerComponente(nodo.tipo);
    if (comp?.entidadVinculada === "tablero") return tableros.find((t) => t.id === nodo.entidadId) ?? null;
    if (comp?.entidadVinculada === "equipo") return equipos.find((e) => e.id === nodo.entidadId) ?? null;
    if (comp?.entidadVinculada === "fuenteEnergia") return fuentesEnergia.find((f) => f.id === nodo.entidadId) ?? null;
    if (comp?.entidadVinculada === "transformador") return transformadores.find((t) => t.id === nodo.entidadId) ?? null;
    if (comp?.entidadVinculada === "circuito") return circuitos.find((c) => c.id === nodo.entidadId) ?? null;
    if (comp?.entidadVinculada === "diferencial") return diferenciales.find((d) => d.id === nodo.entidadId) ?? null;
    return null;
  },

  /** Nodos tras liberar (desvincular, no borrar) los que apuntaban a una entidad eliminada. */
  liberarNodosDeEntidad(entidadId: string, nodos?: NodoDiagrama[]) {
    return liberarNodosDeEntidad(entidadId, nodos ?? []);
  },

  /**
   * Conductores físicos (fase/neutro/tierra), por color real de la
   * normativa activa, de cada ConexionDiagrama — diagrama MULTIFILAR
   * (BACKLOG.md item 20, usuario 2026-12-21: "el diagrama multifilar
   * es similar que el unifilar solo que se ve la cantidad de
   * conductores y cómo están conectado... no es necesario tener
   * plano"). A diferencia de `App.plano.conductoresPorSegmento`
   * (resuelve vínculos de una RUTA física trazada), acá cada conexión
   * YA es un tramo directo 1 a 1 entre 2 nodos del mismo grafo que usa
   * Diagrama unifilar — nunca cruza al Plano, nunca un dato nuevo.
   * Mismo criterio circuito/tablero que la versión del Plano (nunca
   * `conexion.fases` — ese campo no tiene ningún control en la UI
   * todavía, siempre queda en su default "mono", así que resolver la
   * entidad real da un dato más fiel):
   *   - circuito (directo, o vía un equipo con `circuitoId`): fase =
   *     `cantidadFasesDe(circuito.fases)`; neutro/tierra SOLO si el
   *     circuito ya tiene `conductoresNeutro`/`Tierra` cargados (nunca
   *     se inventa un valor que el instalador no confirmó).
   *   - tablero: solo fase (`cantidadFasesDe(tablero.fases)`) — su
   *     alimentador no guarda neutro/tierra propios en el modelo.
   *   - ninguno de los 2 extremos resuelve a circuito/tablero/equipo
   *     vinculado: cae a `conexion.fases` (mono por defecto) para la
   *     fase, sin neutro/tierra — mejor que no dibujar nada.
   * Normativa sin `coloresConductor` verificado → `{}` completo, igual
   * criterio que la versión del Plano.
   */
  conductoresPorConexion({
    conexionesDiagrama = [],
    nodosDiagrama = [],
    circuitos = [],
    equipos = [],
    tableros = [],
    normativaActiva,
  }: {
    conexionesDiagrama?: ConexionDiagrama[];
    nodosDiagrama?: NodoDiagrama[];
    circuitos?: Circuito[];
    equipos?: Equipo[];
    tableros?: Tablero[];
    normativaActiva?: string | null;
  } = {}): Record<string, ColorConductor[]> {
    const esquema = NormativaMediator.obtener(normativaActiva).coloresConductor;
    if (!esquema) return {};

    function entidadDeNodo(nodo: NodoDiagrama | undefined): { tipo: "circuito" | "tablero"; fases: string; circuito?: Circuito } | null {
      if (!nodo?.entidadId) return null;
      const comp = obtenerComponente(nodo.tipo);
      if (comp?.entidadVinculada === "circuito") {
        const c = circuitos.find((x) => x.id === nodo.entidadId);
        return c ? { tipo: "circuito", fases: c.fases ?? "mono", circuito: c } : null;
      }
      if (comp?.entidadVinculada === "tablero") {
        const t = tableros.find((x) => x.id === nodo.entidadId);
        return t ? { tipo: "tablero", fases: t.fases ?? "mono" } : null;
      }
      if (comp?.entidadVinculada === "equipo") {
        const equipo = equipos.find((e) => e.id === nodo.entidadId);
        const c = equipo ? circuitos.find((x) => x.id === equipo.circuitoId) : null;
        return c ? { tipo: "circuito", fases: c.fases ?? "mono", circuito: c } : null;
      }
      return null;
    }

    const resultado: Record<string, ColorConductor[]> = {};
    for (const conexion of conexionesDiagrama) {
      if (!conexion.id) continue;
      const conductores: ColorConductor[] = [];

      const nodoOrigen = nodosDiagrama.find((n) => n.id === conexion.nodoOrigenId);
      const nodoDestino = nodosDiagrama.find((n) => n.id === conexion.nodoDestinoId);
      // Preferir un extremo que resuelva a CIRCUITO sobre uno que
      // resuelva a tablero (ej. tablero->circuito: el circuito es el
      // que de verdad trae neutro/tierra) — si ninguno de los 2 es un
      // circuito, cualquiera de los 2 (los 2 serían tablero).
      const candidatoOrigen = entidadDeNodo(nodoOrigen);
      const candidatoDestino = entidadDeNodo(nodoDestino);
      const resuelto =
        (candidatoOrigen?.tipo === "circuito" ? candidatoOrigen : null) ??
        (candidatoDestino?.tipo === "circuito" ? candidatoDestino : null) ??
        candidatoOrigen ??
        candidatoDestino;
      const nFases = cantidadFasesDe(resuelto?.fases ?? conexion.fases ?? "mono");
      for (let i = 0; i < nFases; i++) {
        if (esquema.fases[i]) conductores.push(esquema.fases[i]);
      }

      if (resuelto?.circuito) {
        const nNeutro = typeof resuelto.circuito.conductoresNeutro === "number" ? resuelto.circuito.conductoresNeutro : 0;
        for (let i = 0; i < nNeutro; i++) {
          if (esquema.neutro) conductores.push(esquema.neutro);
        }
        const nTierra = typeof resuelto.circuito.conductoresTierra === "number" ? resuelto.circuito.conductoresTierra : 0;
        for (let i = 0; i < nTierra; i++) {
          if (esquema.tierra[0]) conductores.push(esquema.tierra[0]);
        }
      }

      if (conductores.length > 0) resultado[conexion.id] = conductores;
    }
    return resultado;
  },
};
