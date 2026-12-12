import type { MouseEvent, ReactNode } from "react";
import { colores, fuentes } from "../styles/colores.ts";
import { ApplicationMediator as App } from "../core/ApplicationMediator.ts";
import { SimboloDiagrama } from "./simbolosDiagrama.tsx";
import type { NodoDiagrama, ConexionDiagrama } from "../modules/diagrama/tipos.ts";
import type { Punto } from "../modules/geometria/index.ts";

// Contenido SVG puro del diagrama unifilar (defs + conexiones + nodos)
// — extraído de DiagramaUnifilar.jsx (usuario, 2026-11-20, al pedir que
// el diagrama se pueda embeber en la memoria técnica en PDF) para que
// el editor interactivo y la vista estática del informe DIBUJEN
// exactamente lo mismo, sin duplicar la lógica de trazado. El editor
// le pasa sus manejadores de mouse y su estado de selección/arrastre;
// la vista estática del informe lo usa tal cual, de solo lectura (sin
// props de interacción) — mismo criterio de "una sola fuente de
// verdad" que ya rige el resto de la app (ver ARCHITECTURE.md §9).
export const ANCHO_NODO = 120;
export const ALTO_NODO = 68;
export const TAMANO_SIMBOLO = 30;

const COLOR_POR_CATEGORIA: Record<string, string> = {
  fuente: colores.ok,
  medicion_proteccion: colores.warn,
  distribucion: colores.simboloDistribucion,
  control: colores.simboloControl,
  carga: colores.textDim,
};

export function colorDeNodo(tipo: string): string {
  const comp = App.diagrama.obtenerComponente(tipo);
  return (comp && COLOR_POR_CATEGORIA[comp.categoria]) ?? colores.border;
}

// Paleta de colores ESTRUCTURALES (fondo/borde/texto — no los de
// categoría de arriba, esos son semánticos y sirven igual sobre
// blanco). El editor interactivo usa la oscura de siempre; la vista
// estática embebida en la memoria técnica (InformeTecnico.jsx) usa la
// clara — mismo principio ya documentado ahí: "imprimir un fondo
// oscuro desperdicia tinta y se ve poco profesional".
export const PALETA_OSCURA = {
  fondoNodo: colores.panel,
  bordeDefecto: colores.border,
  textoPrincipal: colores.textMain,
  textoDim: colores.textDim,
  flecha: colores.textDim,
};
export const PALETA_IMPRESION = {
  fondoNodo: "#ffffff",
  bordeDefecto: "#999",
  textoPrincipal: "#1a1a1a",
  textoDim: "#666",
  flecha: "#666",
};

/** Caja envolvente de todos los nodos (+ margen) — para que una vista
 * estática (sin scroll ni pan) sepa qué viewBox usar y nada quede cortado. */
export function cajaEnvolvente(nodosDiagrama: NodoDiagrama[], margen: number = 20): { ancho: number; alto: number } {
  if (!nodosDiagrama || nodosDiagrama.length === 0) {
    return { ancho: ANCHO_NODO + margen * 2, alto: ALTO_NODO + margen * 2 };
  }
  const maxX = Math.max(...nodosDiagrama.map((n) => n.posicion.x + ANCHO_NODO));
  const maxY = Math.max(...nodosDiagrama.map((n) => n.posicion.y + ALTO_NODO));
  return { ancho: maxX + margen, alto: maxY + margen };
}

interface PaletaDiagrama {
  fondoNodo: string;
  bordeDefecto: string;
  textoPrincipal: string;
  textoDim: string;
  flecha: string;
}

interface ContenidoSvgDiagramaProps {
  nodosDiagrama: NodoDiagrama[];
  conexionesDiagrama: ConexionDiagrama[];
  entidadesPorRef: Parameters<typeof App.diagrama.resolverEntidad>[1];
  /** por defecto, la posición guardada (el editor pasa la propia, con el arrastre en curso) */
  posicionDe?: (nodo: NodoDiagrama) => Punto;
  esSeleccionado?: (nodoId: string | undefined) => boolean;
  /** ausente = nodos no interactivos (vista estática) */
  onMouseDownNodo?: (e: MouseEvent, nodo: NodoDiagrama) => void;
  onClickConexion?: (cx: ConexionDiagrama) => void;
  cursorDeNodo?: (nodo: NodoDiagrama) => string;
  paleta?: PaletaDiagrama;
  /** "IEC" muestra "Circuito (PIA)", cualquier otra cosa (NEC, CIEN) muestra "Circuito (Breaker)" — ver nombreComponentePorNormativa. */
  familiaNormativa?: string | null;
}

export function ContenidoSvgDiagrama({
  nodosDiagrama,
  conexionesDiagrama,
  entidadesPorRef,
  posicionDe = (nodo) => nodo.posicion,
  esSeleccionado = () => false,
  onMouseDownNodo,
  onClickConexion,
  cursorDeNodo = () => "default",
  paleta = PALETA_OSCURA,
  familiaNormativa = null,
}: ContenidoSvgDiagramaProps): ReactNode {
  function nombreMostrado(nodo: NodoDiagrama): string {
    const entidad = App.diagrama.resolverEntidad(nodo, entidadesPorRef);
    // Circuito (PIA, mudado de Plano a Diagrama 2026-12-03) se
    // identifica por `etiqueta` (ej. "TD1-C3") ANTES que por `nombre`
    // — mismo criterio que el resto de la app (circuito.etiqueta ||
    // circuito.nombre). Acotado a "circuito": los demás tipos
    // (tablero/equipo/fuenteEnergia/transformador) siguen priorizando
    // `nombre` como siempre, sin tocar su comportamiento.
    if (nodo.tipo === "circuito") {
      const etiqueta = (entidad as { etiqueta?: string } | null)?.etiqueta;
      return etiqueta?.trim() || entidad?.nombre?.trim() || nodo.nombre;
    }
    const nombreBase = entidad?.nombre?.trim() || nodo.nombre;
    // ID corto "C1-E1" como prefijo (usuario, 2026-12-11, proyecto real
    // con varios equipos llamados "luminarias"/"contactos" repetidos en
    // distintos circuitos: "pon un nombre o una etiqueta a los equipos
    // mostrados en el diagrama unifilar por si hay una instalación que
    // tenga una gran cantidad de equipos" — el nombre libre solo no
    // alcanza para distinguirlos de un vistazo). Mismo idCortoEquipo ya
    // usado en el selector rápido del Plano (modules/etiquetado) — se
    // recalcula al vuelo a partir de la etiqueta ACTUAL del circuito,
    // nunca se guarda. null si el circuito no existe o no tiene
    // etiqueta (no se inventa un prefijo "C?"). Solo para nodos de tipo
    // "equipo" (luminaria/contacto/motor/etc.) — un tablero o una
    // fuente de energía no tienen este ID corto, quedan como estaban.
    if (entidad && App.diagrama.obtenerComponente(nodo.tipo)?.entidadVinculada === "equipo") {
      const idCorto = App.etiquetado.idCorto(entidad as { id: string; circuitoId?: string | null }, entidadesPorRef?.circuitos ?? [], entidadesPorRef?.equipos ?? []);
      if (idCorto) return `${idCorto} ${nombreBase}`;
    }
    return nombreBase;
  }

  return (
    <>
      <defs>
        <marker id="flecha-diagrama" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill={paleta.flecha} />
        </marker>
      </defs>

      {conexionesDiagrama.map((cx) => {
        const origen = nodosDiagrama.find((n) => n.id === cx.nodoOrigenId);
        const destino = nodosDiagrama.find((n) => n.id === cx.nodoDestinoId);
        if (!origen || !destino) return null; // referencia rota — no debería pasar, pero no explota
        const p1 = posicionDe(origen);
        const p2 = posicionDe(destino);
        const x1 = p1.x + ANCHO_NODO / 2;
        const y1 = p1.y + ALTO_NODO;
        const x2 = p2.x + ANCHO_NODO / 2;
        const y2 = p2.y;
        return (
          <line
            key={cx.id}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={paleta.flecha}
            strokeWidth={1.5}
            markerEnd="url(#flecha-diagrama)"
            onClick={onClickConexion ? () => onClickConexion(cx) : undefined}
            style={{ cursor: onClickConexion ? "pointer" : "default" }}
          />
        );
      })}

      {nodosDiagrama.map((nodo) => {
        const pos = posicionDe(nodo);
        const nombreComponente = App.diagrama.nombreComponentePorNormativa(nodo.tipo, familiaNormativa);
        const seleccionado = esSeleccionado(nodo.id);
        const entidad = App.diagrama.resolverEntidad(nodo, entidadesPorRef);
        const nombre = nombreMostrado(nodo);
        return (
          <g
            key={nodo.id}
            transform={`translate(${pos.x}, ${pos.y})`}
            onMouseDown={onMouseDownNodo ? (e) => onMouseDownNodo(e, nodo) : undefined}
            style={{ cursor: cursorDeNodo(nodo) }}
          >
            <rect
              width={ANCHO_NODO}
              height={ALTO_NODO}
              rx={4}
              fill={paleta.fondoNodo}
              stroke={seleccionado ? colores.copper : colorDeNodo(nodo.tipo)}
              strokeWidth={seleccionado ? 3 : 1.5}
            />
            <SimboloDiagrama
              tipo={nodo.tipo}
              x={(ANCHO_NODO - TAMANO_SIMBOLO) / 2}
              y={4}
              size={TAMANO_SIMBOLO}
              color={seleccionado ? colores.copper : colorDeNodo(nodo.tipo)}
            />
            <text x={ANCHO_NODO / 2} y={48} textAnchor="middle" fontSize={11} fontFamily={fuentes.display} fill={paleta.textoPrincipal}>
              {nombre.length > 16 ? `${nombre.slice(0, 15)}…` : nombre}
            </text>
            <text x={ANCHO_NODO / 2} y={60} textAnchor="middle" fontSize={8.5} fontFamily={fuentes.mono} fill={entidad ? colores.ok : paleta.textoDim}>
              {entidad ? `${nombreComponente} · vinculado` : nombreComponente}
            </text>
          </g>
        );
      })}
    </>
  );
}
