// src/modules/diagrama/autoorganizar.ts
//
// Autoorganización del diagrama unifilar (usuario, 2026-11-20, segundo
// pedido de su lista para el diagrama, después del PDF embebido):
// acomoda los nodos en niveles (capas) según su distancia a la fuente
// más cercana, siguiendo el sentido de las conexiones — así el dibujo
// queda ordenado de arriba (acometida/fuentes) hacia abajo (cargas),
// que es como se lee cualquier diagrama unifilar real. NUNCA se dispara
// solo: el instalador lo pide con un botón, puede seguir moviendo
// nodos a mano después (esto no "bloquea" el posicionamiento manual).
//
// Algoritmo: capa de cada nodo = camino MÁS LARGO desde un nodo raíz
// (sin conexiones entrantes) — layout de grafo dirigido en capas,
// estándar (mismo principio que Sugiyama/jerárquico). Un nodo con dos
// padres de profundidad distinta queda bajo el MÁS profundo de los
// dos, nunca se superpone a ninguno de sus ancestros. Iterativo (no
// recursivo) para no desbordar con proyectos grandes. Un ciclo (no
// debería darse en un diagrama unifilar real, pero no se asume) no
// traba el cálculo: el/los nodo(s) que nunca "liberan" sus entradas
// pendientes simplemente quedan en el nivel 0, no se inventa nada para
// ellos.
//
// Módulo puro — se usa a través de DiagramaMediator. Devuelve
// POSICIONES nuevas (nodoId -> {x,y}); nunca muta `nodos`, ni decide
// cómo se guardan — eso es el hook, igual criterio que el resto de los
// módulos de dominio.

import type { Punto } from "../geometria/index.ts";

export interface NodoConId {
  id: string;
}

export interface ConexionSimple {
  nodoOrigenId: string;
  nodoDestinoId: string;
}

export interface OpcionesAutoorganizar {
  anchoCelda?: number;
  altoCelda?: number;
  margenX?: number;
  margenY?: number;
  // Usuario, 2026-11-29: "cuando son muchos circuitos la vista vertical
  // no contiene todo y tenés que alejar para ver todo" — con muchos
  // nodos en un mismo nivel (ej. un tablero con muchos circuitos), el
  // layout de siempre ("vertical": niveles apilados hacia ABAJO,
  // hermanos repartidos a lo ANCHO) se vuelve más ancho que cualquier
  // pantalla. "horizontal" intercambia los ejes — niveles hacia la
  // DERECHA, hermanos apilados hacia ABAJO — para que un tablero con
  // muchos circuitos crezca scrolleando hacia abajo en vez de
  // ensanchándose sin límite. Mismo algoritmo de niveles (el "sentido
  // de las conexiones" no cambia, cuál pantalla-eje usa cada cosa sí).
  orientacion?: "vertical" | "horizontal";
}

export function autoorganizarNodos(
  nodos: NodoConId[] = [],
  conexiones: ConexionSimple[] = [],
  opciones: OpcionesAutoorganizar = {}
): Record<string, Punto> {
  const anchoCelda = opciones.anchoCelda ?? 150;
  const altoCelda = opciones.altoCelda ?? 125;
  const margenX = opciones.margenX ?? 40;
  const margenY = opciones.margenY ?? 20;
  const horizontal = opciones.orientacion === "horizontal";

  if (nodos.length === 0) return {};

  const idsValidos = new Set(nodos.map((n) => n.id));
  const entradasPendientes = new Map<string, number>(nodos.map((n) => [n.id, 0]));
  const salientesDe = new Map<string, string[]>(nodos.map((n) => [n.id, []]));
  for (const c of conexiones) {
    // Referencia rota (nodo inexistente) — ya la reporta integridad
    // referencial; acá simplemente se ignora, no se inventa un nodo.
    if (!idsValidos.has(c.nodoOrigenId) || !idsValidos.has(c.nodoDestinoId)) continue;
    entradasPendientes.set(c.nodoDestinoId, (entradasPendientes.get(c.nodoDestinoId) ?? 0) + 1);
    salientesDe.get(c.nodoOrigenId)!.push(c.nodoDestinoId);
  }

  const nivelDe = new Map<string, number>();
  const pendientesRestantes = new Map(entradasPendientes);
  let cola = nodos.filter((n) => (entradasPendientes.get(n.id) ?? 0) === 0).map((n) => n.id);
  const visitados = new Set(cola);
  cola.forEach((id) => nivelDe.set(id, 0));

  while (cola.length > 0) {
    const siguienteCola: string[] = [];
    for (const id of cola) {
      for (const destinoId of salientesDe.get(id) ?? []) {
        pendientesRestantes.set(destinoId, (pendientesRestantes.get(destinoId) ?? 0) - 1);
        const nivelPropuesto = (nivelDe.get(id) ?? 0) + 1;
        nivelDe.set(destinoId, Math.max(nivelDe.get(destinoId) ?? 0, nivelPropuesto));
        if ((pendientesRestantes.get(destinoId) ?? 0) <= 0 && !visitados.has(destinoId)) {
          visitados.add(destinoId);
          siguienteCola.push(destinoId);
        }
      }
    }
    cola = siguienteCola;
  }
  // Nodos nunca alcanzados (parte de un ciclo) quedan en el nivel 0 —
  // mismo criterio de "no inventar" que el resto de la app.
  nodos.forEach((n) => {
    if (!nivelDe.has(n.id)) nivelDe.set(n.id, 0);
  });

  // Orden DENTRO de cada nivel — heurística de "centro de gravedad"
  // (barycenter, Sugiyama simplificado, una sola pasada): usuario,
  // 2026-12-06, probando con un tablero → 4 circuitos → equipos reales:
  // antes, los hermanos de un nivel quedaban en el orden en que
  // `nodos` los traía (orden de creación), SIN relación con cuál es
  // el padre de cada uno — con varios circuitos y sus propios equipos
  // eso generaba un maraña de conexiones cruzadas en zigzag (el
  // problema reportado como "autoorganizar horizontal colapsa todo"),
  // y era justo el motivo por el que el usuario tenía que reordenar
  // los nodos A MANO después de cada Autoorganizar para que los
  // equipos de CADA circuito quedaran agrupados debajo de él.
  //
  // Nivel 0 (raíces, sin padre): mantiene el orden de `nodos` (no hay
  // de qué derivar un orden mejor). Cada nivel siguiente se ordena por
  // el promedio del orden YA calculado de sus padres en el nivel
  // INMEDIATAMENTE anterior (empate → orden original, sort estable) —
  // así un equipo queda cerca de sus hermanos del MISMO circuito,
  // y cada circuito cerca de los demás hijos del mismo tablero.
  const origenesDe = new Map<string, string[]>(nodos.map((n) => [n.id, []]));
  for (const c of conexiones) {
    if (!idsValidos.has(c.nodoOrigenId) || !idsValidos.has(c.nodoDestinoId)) continue;
    origenesDe.get(c.nodoDestinoId)!.push(c.nodoOrigenId);
  }

  const nivelesOrdenados = Array.from(new Set(nodos.map((n) => nivelDe.get(n.id)!))).sort((a, b) => a - b);
  const ordenEnNivel = new Map<string, number>();
  const idsPorNivel = new Map<number, string[]>();

  for (const lv of nivelesOrdenados) {
    const idsDeEsteNivel = nodos.filter((n) => nivelDe.get(n.id) === lv).map((n) => n.id);
    if (lv === 0) {
      idsDeEsteNivel.forEach((id, i) => ordenEnNivel.set(id, i));
      idsPorNivel.set(lv, idsDeEsteNivel);
      continue;
    }
    const conBarycenter = idsDeEsteNivel.map((id, iOriginal) => {
      const padresDelNivelAnterior = (origenesDe.get(id) ?? []).filter((origenId) => nivelDe.get(origenId) === lv - 1);
      const ordenesPadres = padresDelNivelAnterior.map((origenId) => ordenEnNivel.get(origenId) ?? 0);
      // Sin padre en el nivel inmediato anterior (ej. salta un nivel) —
      // se deja en su posición original, no se inventa una relación
      // que no existe.
      const barycenter = ordenesPadres.length > 0 ? ordenesPadres.reduce((a, b) => a + b, 0) / ordenesPadres.length : iOriginal;
      return { id, barycenter, iOriginal };
    });
    conBarycenter.sort((a, b) => a.barycenter - b.barycenter || a.iOriginal - b.iOriginal);
    const idsOrdenados = conBarycenter.map((item) => item.id);
    idsOrdenados.forEach((id, i) => ordenEnNivel.set(id, i));
    idsPorNivel.set(lv, idsOrdenados);
  }

  // Centrar cada nivel respecto del más ancho (usuario, 2026-12-06:
  // "me gustaría que se auto centraran los nodos que están más
  // arriba... conforme vaya añadiendo circuitos la parte de arriba
  // esté centrada") — sin esto, todos los niveles arrancaban en el
  // mismo borde (margenX/margenY), así que una raíz con 1 solo nodo
  // (ej. Acometida) quedaba pegada a la izquierda en vez de centrada
  // sobre el abanico de hermanos más ancho debajo (ej. 5 circuitos).
  const cantidadMaxima = Math.max(...Array.from(idsPorNivel.values(), (ids) => ids.length));

  const posiciones: Record<string, Punto> = {};
  for (const [lv, ids] of idsPorNivel) {
    const offsetCentrado = ((cantidadMaxima - ids.length) / 2) * anchoCelda;
    ids.forEach((id, i) => {
      // altoCelda SIEMPRE espacía niveles (el "sentido del flujo"),
      // anchoCelda SIEMPRE espacía hermanos (el eje cruzado) — lo único
      // que cambia con `horizontal` es a qué eje de PANTALLA va cada uno.
      posiciones[id] = horizontal
        ? { x: margenX + lv * altoCelda, y: margenY + offsetCentrado + i * anchoCelda }
        : { x: margenX + offsetCentrado + i * anchoCelda, y: margenY + lv * altoCelda };
    });
  }
  return posiciones;
}
