import { useMemo } from "react";
import { colores } from "../styles/colores.ts";
import { ApplicationMediator as App } from "../core/ApplicationMediator.ts";
import PlanoCanvas from "./PlanoCanvas.tsx";
import type { NodoPlano, SegmentoPlano, HabitacionPlano, MarcadorEquipoPlano, CalibracionPlano, RutaConductorPlano } from "../modules/plano/tipos.ts";
import type { Circuito } from "../modules/validacion/tipos.ts";
import type { Tablero } from "../core/services/DataProvider.ts";
import type { ImagenPlano } from "../hooks/useCircuitos.ts";

interface DiagramaMultifilarProps {
  planoImagen: ImagenPlano | null;
  planoCalibracion: CalibracionPlano | null;
  nodosPlano?: NodoPlano[];
  segmentosPlano?: SegmentoPlano[];
  habitacionesPlano?: HabitacionPlano[];
  marcadoresEquipoPlano?: MarcadorEquipoPlano[];
  rutasConductorPlano?: RutaConductorPlano[];
  circuitos?: Circuito[];
  tableros?: Tablero[];
  normativaActiva?: string;
}

/**
 * "Diagrama multifilar" — reemplaza a "Diagrama sobre plano" en esta
 * sub-pestaña (usuario, 2026-12-20: "vamos con ocultar Diagrama sobre
 * plano y poner multifilar en su lugar", retomando la idea original de
 * BACKLOG.md item 20: Diagrama unifilar → Diagrama multifilar →
 * Plano). La vieja "combinada" superponía las conexiones ABSTRACTAS
 * del diagrama unifilar sobre el plano; esta vista, en cambio, es de
 * solo lectura sobre el PLANO REAL ya trazado (mismo PlanoCanvas que
 * usa la pestaña "Plano", mismo criterio "nunca una copia paralela de
 * datos" que esa vista vieja) con el foco puesto en el cableado físico
 * resuelto por App.plano.conductoresPorSegmento — cada tramo con
 * vínculos YA confirmados se ve con sus conductores reales (fase/
 * neutro/tierra, color de la normativa activa) en vez de la línea
 * genérica. No se duplica ningún dato ni modelo nuevo: es la MISMA
 * geometría/vínculos de la pestaña "Plano", solo sin sus controles de
 * edición (modo="mover").
 */
export default function DiagramaMultifilar({
  planoImagen,
  planoCalibracion,
  nodosPlano = [],
  segmentosPlano = [],
  habitacionesPlano = [],
  marcadoresEquipoPlano = [],
  rutasConductorPlano = [],
  circuitos = [],
  tableros = [],
  normativaActiva,
}: DiagramaMultifilarProps) {
  const conductoresPorSegmento = useMemo(
    () => App.plano.conductoresPorSegmento({ rutas: rutasConductorPlano, circuitos, tableros, normativaActiva }),
    [rutasConductorPlano, circuitos, tableros, normativaActiva]
  );
  const conteoVinculosPorSegmento = useMemo(() => App.plano.conteoVinculosPorSegmento(rutasConductorPlano), [rutasConductorPlano]);

  const tramosConConductores = Object.keys(conductoresPorSegmento).length;

  if (!planoImagen) {
    return (
      <div style={{ padding: 24, textAlign: "center", color: colores.textDim, fontSize: 13 }}>
        Cargá un plano en la pestaña "Plano" para ver esta vista.
      </div>
    );
  }

  return (
    <div>
      <p style={{ fontSize: 12.5, color: colores.textDim, margin: "0 0 10px" }}>
        Cableado real del Plano — cada tramo de conductor vinculado a un circuito o tablero se dibuja con sus conductores físicos
        (fase/neutro/tierra) y el color de la normativa activa, en vez de una línea genérica.
        {tramosConConductores === 0
          ? " Todavía no hay tramos vinculados a un circuito o tablero (hacelo desde la pestaña 'Plano')."
          : ` ${tramosConConductores} tramo${tramosConConductores === 1 ? "" : "s"} con cableado resuelto.`}
      </p>
      <PlanoCanvas
        imagen={planoImagen}
        nodos={nodosPlano}
        segmentos={segmentosPlano}
        marcadoresEquipo={marcadoresEquipoPlano}
        habitaciones={habitacionesPlano}
        escalaMetrosPorPixel={planoCalibracion?.escalaMetrosPorPixel ?? null}
        conductoresPorSegmento={conductoresPorSegmento}
        conteoVinculosPorSegmento={conteoVinculosPorSegmento}
        modo="mover"
      />
    </div>
  );
}
