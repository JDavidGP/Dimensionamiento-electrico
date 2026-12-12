// Biblioteca de componentes del diagrama unifilar — catálogo de tipos
// de símbolo que un nodo del diagrama puede tener. Pedido explícito
// del usuario (spec larga de "Diagrama unifilar", 2026-11-20): FASE 1
// ("lo necesario") es solo el catálogo como DATOS — id, nombre,
// categoría, puntos de conexión (cardinalidad) y a qué ENTIDAD YA
// EXISTENTE del sistema se vincula, si alguna. NO incluye todavía:
// representación SVG (Motor de dibujo), reglas de conexión semánticas
// más allá de la cardinalidad básica (Motor de reglas eléctricas), ni
// posicionamiento automático (Motor de autoorganización) — esos son
// "los detalles", para después.
//
// DECISIÓN DE ARQUITECTURA (siguiendo el "Modelo canónico" ya
// documentado en ARCHITECTURE.md §9, "anti-bucle tabla ↔ diagrama"):
// el diagrama es una VISTA sobre el modelo canónico (circuitos,
// equipos, tableros, fuentesEnergia), NO una copia paralela de los
// datos eléctricos. Por eso cada tipo de componente que YA tiene una
// entidad propia en el sistema (`entidadVinculada`) debe, cuando se
// use, REFERENCIAR esa entidad por id (ver modules/diagrama/index.js,
// campo `entidadId` de un nodo) en vez de duplicar sus datos
// eléctricos en el nodo. Los tipos sin entidad vinculada (protecciones,
// control) son nodos puramente de diagrama por ahora — documentan la
// topología, no alimentan ningún cálculo todavía (mismo criterio ya
// usado para fuentesEnergia/conmutación: registrar primero, calcular
// después, cuando haya un proyecto real que lo necesite).
//
// `puntosConexion.entradas`/`.salidas`: cardinalidad máxima de
// conductores que pueden llegar/salir de este tipo de nodo. Infinity =
// sin límite práctico (ej. una barra de distribución). Es la base de
// la única regla de conexión que SÍ se valida ya en Fase 1 (ver
// validarConexion en modules/diagrama/index.js) — el resto de las
// reglas semánticas que pidió el usuario ("un tomacorriente no puede
// alimentar un tablero", "los paneles solares deben ir a un inversor")
// son Fase 2, necesitan un motor de reglas por PAR de tipos, no solo
// cardinalidad.

import type { Componente } from "../../modules/diagrama/tipos.ts";

export const CATEGORIAS_COMPONENTE = {
  FUENTE: "fuente",
  MEDICION_PROTECCION: "medicion_proteccion",
  DISTRIBUCION: "distribucion",
  CARGA: "carga",
  CONTROL: "control",
  ARQUITECTURA: "arquitectura",
} as const;

export const CATALOGO_COMPONENTES: Componente[] = [
  // --- Fuente ---
  { id: "acometida", nombre: "Acometida", categoria: "fuente", puntosConexion: { entradas: 0, salidas: 1 }, entidadVinculada: null },
  { id: "transformador", nombre: "Transformador", categoria: "fuente", puntosConexion: { entradas: 1, salidas: 1 }, entidadVinculada: "transformador" },
  { id: "generador", nombre: "Generador", categoria: "fuente", puntosConexion: { entradas: 0, salidas: 1 }, entidadVinculada: "fuenteEnergia" },
  { id: "banco_baterias", nombre: "Banco de baterías", categoria: "fuente", puntosConexion: { entradas: 0, salidas: 1 }, entidadVinculada: "fuenteEnergia" },
  // Sin TIPOS_FUENTE_ENERGIA.FOTOVOLTAICO todavía (solo bateria/generador,
  // ver modules/origen/fuentesEnergia.js) — por ahora sin entidad vinculada,
  // no se inventa un tipo que el resto del sistema no reconoce todavía.
  { id: "panel_fotovoltaico", nombre: "Panel fotovoltaico", categoria: "fuente", puntosConexion: { entradas: 0, salidas: 1 }, entidadVinculada: null },

  // --- Medición y protección ---
  { id: "medidor", nombre: "Medidor", categoria: "medicion_proteccion", puntosConexion: { entradas: 1, salidas: 1 }, entidadVinculada: null },
  { id: "interruptor_principal", nombre: "Interruptor principal", categoria: "medicion_proteccion", puntosConexion: { entradas: 1, salidas: 1 }, entidadVinculada: null },
  { id: "interruptor_termomagnetico", nombre: "Interruptor termomagnético", categoria: "medicion_proteccion", puntosConexion: { entradas: 1, salidas: 1 }, entidadVinculada: null },
  { id: "interruptor_diferencial", nombre: "Interruptor diferencial", categoria: "medicion_proteccion", puntosConexion: { entradas: 1, salidas: 1 }, entidadVinculada: null },
  // Diferencial (ID) — usuario, 2026-11-25 (REBT ITC-BT-25): "El
  // diferencial se supone que agrupa x cantidad de PIA según
  // normativa... así que supongo que si debería tener su propio
  // marcador en el plano". Distinto de "interruptor_diferencial" arriba
  // (ese es puramente decorativo, sin entidad, pensado para dibujar un
  // diferencial cualquiera en el Diagrama unifilar): ESTE representa el
  // diferencial REAL (ver modules/diferencial/index.ts), vinculado por
  // `entidadId`. Agrupa hasta MAX_CIRCUITOS_POR_DIFERENCIAL circuitos.
  // REBT únicamente — la entidad en sí (y su UI de creación) queda
  // gateada a IEC_ES, NEC/CIEN no tienen este concepto de agrupación.
  // Mudado de Plano a Diagrama unifilar (usuario, 2026-12-03: "ahí
  // tiene más provecho esos símbolos") — de hecho YA vivía ahí de forma
  // automática (`sincronizarCadenaProteccionREBT` en useCircuitos.ts ya
  // crea estos nodos solo, colgando de la Barra), esto solo habilita
  // además colocarlo A MANO en el editor del Diagrama. Sacado de
  // IDS_PLANO_EQUIPO más abajo — ya no se ofrece para colocar en Plano.
  { id: "diferencial", nombre: "Diferencial (ID)", categoria: "medicion_proteccion", puntosConexion: { entradas: 1, salidas: Infinity }, entidadVinculada: "diferencial" },
  { id: "spd", nombre: "Protector contra sobretensiones (SPD)", categoria: "medicion_proteccion", puntosConexion: { entradas: 1, salidas: 0 }, entidadVinculada: null },
  { id: "fusible", nombre: "Fusible", categoria: "medicion_proteccion", puntosConexion: { entradas: 1, salidas: 1 }, entidadVinculada: null },

  // --- Distribución ---
  { id: "tablero_electrico", nombre: "Tablero eléctrico", categoria: "distribucion", puntosConexion: { entradas: 1, salidas: Infinity }, entidadVinculada: "tablero" },
  { id: "barra_distribucion", nombre: "Barra de distribución", categoria: "distribucion", puntosConexion: { entradas: Infinity, salidas: Infinity }, entidadVinculada: null },
  // Caja de empalme — usuario, 2026-11-24: "son como referencia de
  // donde y como se conecta cada cosa en una instalación", sobre todo
  // en residencial (industrial/comercial trabaja más directo
  // tablero→subtablero→consumidor). NO es un concepto eléctrico (sin
  // carga, sin breaker) — es puramente físico/de ruteo, por eso
  // entidadVinculada siempre null, nunca se vincula a nada. `soloPlano`
  // la saca del editor de Diagrama unifilar (ver
  // componentesPorCategoriaDiagrama más abajo): ahí no pidió esto el
  // usuario y el concepto no aporta nada a la topología eléctrica que
  // ese diagrama representa.
  { id: "caja_empalme", nombre: "Caja de empalme", categoria: "distribucion", puntosConexion: { entradas: Infinity, salidas: Infinity }, entidadVinculada: null, soloPlano: true },
  // Puesta a tierra — usuario, 2026-11-27, cerrando la lista de lo
  // esencial que un electricista necesita ver en el Plano ("tablero o
  // tableros eléctricos, puesta a tierra que se me olvidó, caja de
  // empalme, toma corriente y los puntos de luz con sus interruptores").
  // Puramente físico (sin carga, sin breaker), nunca se vincula a
  // ninguna entidad. A diferencia de "Caja de empalme"/"Fuente de agua"
  // (puramente de Plano, de ruteo/volúmenes), el usuario pidió
  // explícitamente mantener este símbolo en AMBOS formatos (2026-12-03)
  // — sí tiene sentido como referencia también en la topología del
  // Diagrama unifilar (dónde está la puesta a tierra del sistema), por
  // eso NO lleva `soloPlano`.
  { id: "puesta_tierra", nombre: "Puesta a tierra", categoria: "distribucion", puntosConexion: { entradas: 1, salidas: 0 }, entidadVinculada: null },
  // Fuente de agua (bañera/ducha) — usuario, 2026-11-26, continuando
  // REBT ITC-BT-27 (volúmenes de seguridad del baño): referencia
  // puramente física (sin carga, sin breaker, nunca se vincula a una
  // entidad), igual criterio que "Caja de empalme" — su único dato
  // propio es `radioVolumen1M` (ver modules/plano/volumenesBano.ts),
  // editado directo sobre el marcador. `soloPlano` a propósito: no
  // aporta nada a la topología eléctrica del Diagrama unifilar.
  { id: "fuente_agua", nombre: "Fuente de agua (bañera/ducha)", categoria: "distribucion", puntosConexion: { entradas: 0, salidas: 0 }, entidadVinculada: null, soloPlano: true },

  // --- Arquitectura (puramente visual) ---
  // Puerta/ventana — usuario, 2026-12-12: referencia arquitectónica para
  // que el Plano se vea como un plano real, sin ningún vínculo a una
  // entidad ni efecto en ningún cálculo (mismo criterio documental que
  // "Caja de empalme"/"Fuente de agua" arriba — `entidadVinculada: null`,
  // `soloPlano: true`: no aportan nada a la topología eléctrica del
  // Diagrama unifilar). Sin puntos de conexión (no participan de ninguna
  // red de conductores).
  { id: "puerta", nombre: "Puerta", categoria: "arquitectura", puntosConexion: { entradas: 0, salidas: 0 }, entidadVinculada: null, soloPlano: true },
  { id: "ventana", nombre: "Ventana", categoria: "arquitectura", puntosConexion: { entradas: 0, salidas: 0 }, entidadVinculada: null, soloPlano: true },

  // Circuito (PIA) — usuario, 2026-11-25: "la representación de los
  // circuitos en sí... no [están] los circuitos individuales que
  // realmente quiero mover en el plano". Vinculado por `entidadId`
  // (mismo patrón que tablero_electrico).
  // Mudado de Plano a Diagrama unifilar (usuario, 2026-12-03: "ahí
  // tiene más provecho esos símbolos") — sacado de IDS_PLANO_EQUIPO más
  // abajo, ya no se ofrece para colocar en Plano; a cambio, ya NO lleva
  // `soloPlano`, así que ahora se puede colocar a mano desde el editor
  // del Diagrama. Integrado a la sincronización automática (usuario,
  // 2026-12-08, auditoría "diagrama unifilar automático") —
  // `sincronizarCadenaProteccionREBT` en useCircuitos.ts ya crea y
  // conecta un nodo "circuito" por cada Circuito real (uno por
  // circuito, no por equipo), igual que ya hacía con "diferencial".
  { id: "circuito", nombre: "Circuito (PIA)", categoria: "distribucion", puntosConexion: { entradas: 1, salidas: Infinity }, entidadVinculada: "circuito" },

  // --- Carga ---
  { id: "contacto", nombre: "Contacto (tomacorriente)", categoria: "carga", puntosConexion: { entradas: 1, salidas: 0 }, entidadVinculada: "equipo" },
  // "interruptor"/doble/conmutado/conmutado transitorio: categoria
  // "control", NO "carga" (bug reportado 2026-12-06 — un interruptor
  // nunca es la carga final, siempre pasa corriente hacia adelante
  // (salidas:1, a diferencia de todo lo demás en "carga" que tiene
  // salidas:0) — por eso las reglas de reglas.ts bloqueaban
  // interruptor→luminaria como "2 cargas no se pueden conectar entre
  // sí", cuando en realidad es control→carga, un flujo válido.
  { id: "interruptor", nombre: "Interruptor", categoria: "control", puntosConexion: { entradas: 1, salidas: 1 }, entidadVinculada: null },
  // Interruptor doble (usuario, 2026-12-02) — una sola placa física con
  // DOS interruptores INDEPENDIENTES, cada uno con su propia carga (ej.
  // luz de pasillo + luz de baño en la misma placa) — distinto de
  // "conmutado" (3 vías, abajo), que es UN circuito controlado desde 2
  // puntos. entidadVinculada: null, mismo criterio que "interruptor".
  { id: "interruptor_doble", nombre: "Interruptor doble", categoria: "control", puntosConexion: { entradas: 1, salidas: 1 }, entidadVinculada: null },
  // Interruptor conmutado (3 vías) — usuario, 2026-11-25: "generar el
  // símbolo del interruptor conmutado junto el punto de luz que
  // controla, para ubicar geográficamente los interruptores conmutados
  // junto su punto de luz". El vínculo real (qué luminaria(s) controla
  // CADA interruptor) vive en el marcador (MarcadorEquipoPlano.
  // controlaMarcadorIds, ver modules/plano/tipos.ts) — este catálogo
  // solo da el símbolo. entidadVinculada: null, igual que "interruptor"
  // (un interruptor no es un "equipo" con carga propia en el sistema).
  { id: "interruptor_conmutado", nombre: "Interruptor conmutado (3 vías)", categoria: "control", puntosConexion: { entradas: 1, salidas: 1 }, entidadVinculada: null },
  // Interruptor conmutado transitorio / de cruce (4 vías) — usuario,
  // 2026-12-02: una escalera con 3+ puntos de control usa 2
  // "conmutado" (3 vías) en los EXTREMOS y uno (o más) de ESTE tipo
  // INTERMEDIO entre ellos, todos controlando la MISMA luminaria —
  // mismo mecanismo de vínculo que "conmutado" arriba (controlaMarcadorIds
  // ya soporta "varios interruptores apuntando a la misma luminaria").
  { id: "interruptor_conmutado_transitorio", nombre: "Interruptor conmutado transitorio (4 vías)", categoria: "control", puntosConexion: { entradas: 1, salidas: 1 }, entidadVinculada: null },
  { id: "luminaria", nombre: "Luminaria", categoria: "carga", puntosConexion: { entradas: 1, salidas: 0 }, entidadVinculada: "equipo" },
  // "luminaria_conmutada"/"luminaria_cascada" — DEPRECADOS (usuario,
  // 2026-12-02: "solo genera un símbolo de una luminaria con 2 entradas
  // eso puede confundir"). Quedan en el catálogo SOLO por compatibilidad
  // con marcadores ya colocados en proyectos existentes (siguen
  // dibujándose normal) — ya NO aparecen en el selector de "Colocar
  // equipo" de Plano (sacados de IDS_PLANO_EQUIPO más abajo). El
  // reemplazo: una luminaria común + marcadores de interruptor sueltos
  // (sencillo/doble/conmutado/conmutado transitorio) vinculados por
  // controlaMarcadorIds — más piezas, pero cada una se mueve y se
  // identifica por separado en vez de un símbolo combinado ambiguo.
  { id: "luminaria_conmutada", nombre: "Luminaria (conmutada)", categoria: "carga", puntosConexion: { entradas: 1, salidas: 0 }, entidadVinculada: "equipo" },
  { id: "luminaria_cascada", nombre: "Luminaria (cascada)", categoria: "carga", puntosConexion: { entradas: 1, salidas: 0 }, entidadVinculada: "equipo" },
  { id: "motor", nombre: "Motor", categoria: "carga", puntosConexion: { entradas: 1, salidas: 0 }, entidadVinculada: "equipo" },
  { id: "carga_especial", nombre: "Carga especial", categoria: "carga", puntosConexion: { entradas: 1, salidas: 0 }, entidadVinculada: "equipo" },
  // Calefactor / Termotanque / Aire acondicionado — usuario, 2026-12-03:
  // simplificando el selector de "Colocar equipo" a lo que de verdad se
  // usa, decidió sacar varios marcadores (ver "circuito"/"diferencial"
  // mudados al Diagrama, misma ronda) pero "voy a dejar también el
  // símbolo de calefactor aire acondicionado y termotanque" — mismo
  // criterio que motor/contacto (entidadVinculada "equipo", sin
  // soloPlano: aparecen en Plano Y Diagrama). Antes cualquiera de los 3
  // caía en el genérico "Carga especial" — símbolo propio para que se
  // distingan a simple vista en el plano. Reconocidos también por
  // elegirSimboloEquipo (seleccionSimbolo.ts) al importar/generar.
  { id: "calefactor", nombre: "Calefactor", categoria: "carga", puntosConexion: { entradas: 1, salidas: 0 }, entidadVinculada: "equipo" },
  { id: "termotanque", nombre: "Termotanque", categoria: "carga", puntosConexion: { entradas: 1, salidas: 0 }, entidadVinculada: "equipo" },
  { id: "aire_acondicionado", nombre: "Aire acondicionado", categoria: "carga", puntosConexion: { entradas: 1, salidas: 0 }, entidadVinculada: "equipo" },

  // --- Control ---
  { id: "inversor", nombre: "Inversor", categoria: "control", puntosConexion: { entradas: 1, salidas: 1 }, entidadVinculada: null },
  { id: "variador_frecuencia", nombre: "Variador de frecuencia", categoria: "control", puntosConexion: { entradas: 1, salidas: 1 }, entidadVinculada: null },
  { id: "plc", nombre: "PLC", categoria: "control", puntosConexion: { entradas: Infinity, salidas: Infinity }, entidadVinculada: null },
  { id: "rele", nombre: "Relé", categoria: "control", puntosConexion: { entradas: 1, salidas: 1 }, entidadVinculada: null },
  { id: "contactor", nombre: "Contactor", categoria: "control", puntosConexion: { entradas: 1, salidas: 1 }, entidadVinculada: null },
  { id: "bobina", nombre: "Bobina", categoria: "control", puntosConexion: { entradas: 1, salidas: 1 }, entidadVinculada: null },
  { id: "sensor", nombre: "Sensor", categoria: "control", puntosConexion: { entradas: 0, salidas: 1 }, entidadVinculada: null },
];

export function obtenerComponente(tipoId: string): Componente | null {
  return CATALOGO_COMPONENTES.find((c) => c.id === tipoId) ?? null;
}

// "Circuito (PIA)" — usuario, 2026-12-06: "PIA" (Pequeño Interruptor
// Automático) es terminología de la familia IEC (España/Europa);
// usando normativa NEC (o CIEN, misma familia de prácticas
// americanas) puede confundir, ahí se habla de "breaker". El id del
// catálogo y el resto del modelo no cambian — esto solo ajusta el
// NOMBRE MOSTRADO según la familia de la normativa activa.
export function nombreComponentePorNormativa(tipoId: string, familiaNormativa?: string | null): string {
  const comp = obtenerComponente(tipoId);
  if (tipoId === "circuito") {
    return familiaNormativa === "IEC" ? "Circuito (PIA)" : "Circuito (Breaker)";
  }
  return comp?.nombre ?? tipoId;
}

export type MapaComponentesPorCategoria = Record<string, Componente[]>;

export function componentesPorCategoria(): MapaComponentesPorCategoria {
  const mapa: MapaComponentesPorCategoria = {};
  for (const c of CATALOGO_COMPONENTES) {
    (mapa[c.categoria] ??= []).push(c);
  }
  return mapa;
}

/** Igual que componentesPorCategoria(), pero sin los tipos `soloPlano` (ej. caja de empalme) — para el editor de Diagrama unifilar, que no los necesita. */
export function componentesPorCategoriaDiagrama(): MapaComponentesPorCategoria {
  const mapa: MapaComponentesPorCategoria = {};
  for (const c of CATALOGO_COMPONENTES) {
    if (c.soloPlano) continue;
    (mapa[c.categoria] ??= []).push(c);
  }
  return mapa;
}

// "Colocar equipo" en el Plano (usuario, 2026-11-27, cerrando la
// discusión sobre qué símbolos merece ver un electricista: "en el
// plano solo se observará tomacorrientes, puntos de luces con sus
// interruptores y motores" + la lista final — tablero, puesta a
// tierra, caja de empalme, tomacorriente, puntos de luz con sus
// interruptores — más motor/carga especial, confirmados aparte como
// "también merecen símbolo" para instalaciones más grandes). El
// catálogo completo (33 símbolos) sigue existiendo tal cual — solo
// pensado para el Diagrama unifilar (topología eléctrica: medidor,
// PLC, relé, contactor, bobina, sensor, transformador, generador,
// etc., cosas que casi nunca se ubican físicamente en un plano de
// planta) — un selector de "Colocar equipo" con esos 33 tipos
// abrumaba la tarea real de ubicar un tomacorriente o una luz. Esta
// lista es un WHITELIST explícito, no un criterio derivado (a
// diferencia de `soloPlano`, que separa por "sirve al Diagrama o no")
// — incluye los `soloPlano` YA existentes (caja_empalme, fuente_agua)
// que siguen siendo relevantes acá, más los tipos de carga/distribución
// físicos que un electricista sí ubica a mano. NO borra ni deja de
// reconocer ningún tipo del catálogo — un marcador YA colocado de un
// tipo fuera de esta lista (de una ronda anterior) sigue dibujándose
// normal, esto solo filtra qué se OFRECE al colocar uno nuevo.
//
// "circuito" (PIA) y "diferencial" (ID) SACADOS de acá (usuario,
// 2026-12-03: "pasan a diagrama unifilar ahí tiene más provecho esos
// símbolos") — ver sus notas junto a la definición en
// CATALOGO_COMPONENTES más arriba. Un marcador de esos tipos ya
// colocado en un proyecto viejo sigue dibujándose normal en el Plano
// (esto no borra nada existente), solo deja de ofrecerse para colocar
// uno NUEVO ahí.
const IDS_PLANO_EQUIPO: Set<string> = new Set([
  "tablero_electrico",
  "puesta_tierra",
  "caja_empalme",
  "fuente_agua",
  "puerta",
  "ventana",
  "contacto",
  "interruptor",
  "interruptor_doble",
  "interruptor_conmutado",
  "interruptor_conmutado_transitorio",
  "luminaria",
  // "luminaria_conmutada"/"luminaria_cascada" sacados a propósito
  // (usuario, 2026-12-02) — ver la nota larga junto a su definición en
  // CATALOGO_COMPONENTES más arriba. Siguen en el catálogo, solo ya no
  // se ofrecen para colocar un marcador NUEVO.
  "motor",
  "carga_especial",
  "calefactor",
  "termotanque",
  "aire_acondicionado",
]);

// Tipos de interruptor "de carga" (los que un electricista coloca junto a
// un punto de luz) que pueden vincularse a luminarias vía
// controlaMarcadorIds — generalizado 2026-12-02 a partir del rediseño
// pedido por el usuario (sencillo/doble/conmutado/conmutado transitorio,
// todos vinculan por ID en vez de por símbolo propio de luminaria
// conmutada). Deliberadamente NO incluye "interruptor_principal" /
// "interruptor_termomagnetico" / "interruptor_diferencial" (categoria
// medicion_proteccion — viven en el tablero, no controlan luminarias).
export const TIPOS_INTERRUPTOR_PLANO: ReadonlySet<string> = new Set([
  "interruptor",
  "interruptor_doble",
  "interruptor_conmutado",
  "interruptor_conmutado_transitorio",
]);

/** Igual que componentesPorCategoria(), pero acotado a los tipos que un electricista de verdad ubica en un plano de planta — ver IDS_PLANO_EQUIPO arriba. Para "Colocar equipo" del Plano; el Diagrama unifilar sigue usando componentesPorCategoriaDiagrama (el catálogo completo, sin los `soloPlano`). */
export function componentesPorCategoriaPlano(): MapaComponentesPorCategoria {
  const mapa: MapaComponentesPorCategoria = {};
  for (const c of CATALOGO_COMPONENTES) {
    if (!IDS_PLANO_EQUIPO.has(c.id)) continue;
    (mapa[c.categoria] ??= []).push(c);
  }
  return mapa;
}
