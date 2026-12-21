import { useMemo } from "react";
import { colores } from "../styles/colores.ts";
import { ApplicationMediator as App } from "../core/ApplicationMediator.ts";
import { ContenidoSvgDiagrama, cajaEnvolvente } from "./DiagramaSvgContenido.tsx";
import type { NodoDiagrama, ConexionDiagrama } from "../modules/diagrama/tipos.ts";
import type { Circuito, Equipo } from "../modules/validacion/tipos.ts";
import type { Tablero, FuenteEnergia, Transformador } from "../core/services/DataProvider.ts";
import type { Diferencial } from "../modules/diferencial/tipos.ts";

interface DiagramaMultifilarProps {
  nodosDiagrama?: NodoDiagrama[];
  conexionesDiagrama?: ConexionDiagrama[];
  circuitos?: Circuito[];
  equipos?: Equipo[];
  tableros?: Tablero[];
  fuentesEnergia?: FuenteEnergia[];
  transformadores?: Transformador[];
  diferenciales?: Diferencial[];
  normativaActiva?: string;
}

/**
 * "Diagrama multifilar" — reemplaza a "Diagrama sobre plano" en esta
 * sub-pestaña (usuario, 2026-12-20/21, BACKLOG.md item 20). Primer
 * diseño (2026-12-20) lo armó como una vista de solo lectura sobre el
 * PLANO real — corregido por el usuario, 2026-12-21: "el diagrama
 * multifilar es similar que el unifilar, solo que se ve la cantidad de
 * conductores y cómo están conectado... es casi como una
 * representación topográfica de las conexiones, no es necesario tener
 * plano para poder montar un diagrama multifilar, de hecho el diagrama
 * multifilar facilita el plano". Rehecho: ahora es el MISMO grafo de
 * nodos/conexiones que ya usa "Diagrama unifilar" (nunca el Plano, ni
 * un modelo nuevo) — de solo lectura (mismo criterio que la vista
 * estática embebida en InformeTecnico.tsx: `ContenidoSvgDiagrama` sin
 * manejadores de mouse), pero cada conexión dibuja sus conductores
 * reales (fase/neutro/tierra, color de la normativa activa, vía
 * App.diagrama.conductoresPorConexion) en vez de la línea única
 * genérica que sigue usando el editor de Diagrama unifilar.
 */
export default function DiagramaMultifilar({
  nodosDiagrama = [],
  conexionesDiagrama = [],
  circuitos = [],
  equipos = [],
  tableros = [],
  fuentesEnergia = [],
  transformadores = [],
  diferenciales = [],
  normativaActiva,
}: DiagramaMultifilarProps) {
  const entidadesPorRef = { tableros, equipos, fuentesEnergia, transformadores, circuitos, diferenciales };
  const familiaActiva = App.normativa.obtener(normativaActiva)?.familia;

  const conductoresPorConexion = useMemo(
    () => App.diagrama.conductoresPorConexion({ conexionesDiagrama, nodosDiagrama, circuitos, equipos, tableros, normativaActiva }),
    [conexionesDiagrama, nodosDiagrama, circuitos, equipos, tableros, normativaActiva]
  );
  const tramosConConductores = Object.keys(conductoresPorConexion).length;

  if (nodosDiagrama.length === 0) {
    return (
      <div style={{ padding: 24, textAlign: "center", color: colores.textDim, fontSize: 13 }}>
        Armá el diagrama en la pestaña "Diagrama unifilar" para ver esta vista.
      </div>
    );
  }

  const { ancho, alto } = cajaEnvolvente(nodosDiagrama);

  return (
    <div>
      <p style={{ fontSize: 12.5, color: colores.textDim, margin: "0 0 10px" }}>
        Mismo diagrama que "Diagrama unifilar" — cada conexión con fases cargadas dibuja sus conductores físicos reales
        (fase/neutro/tierra) y el color de la normativa activa, en vez de una línea genérica.
        {tramosConConductores === 0
          ? " Todavía ninguna conexión tiene fases cargadas (hacelo desde 'Diagrama unifilar')."
          : ` ${tramosConConductores} conexión${tramosConConductores === 1 ? "" : "es"} con cableado resuelto.`}
      </p>
      <svg width="100%" height={420} viewBox={`0 0 ${ancho} ${alto}`} style={{ background: colores.bg, border: `1px solid ${colores.border}`, borderRadius: 4, display: "block" }}>
        <ContenidoSvgDiagrama
          nodosDiagrama={nodosDiagrama}
          conexionesDiagrama={conexionesDiagrama}
          entidadesPorRef={entidadesPorRef}
          familiaNormativa={familiaActiva}
          conductoresPorConexion={conductoresPorConexion}
        />
      </svg>
    </div>
  );
}
