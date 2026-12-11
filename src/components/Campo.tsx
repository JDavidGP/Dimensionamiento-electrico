import type { CSSProperties, ReactNode } from "react";
import { colores } from "../styles/colores.ts";
import type { Entrada } from "../modules/validacion/index.ts";

interface CampoProps {
  label: string;
  children: ReactNode;
}

// Envuelve un input/select con su etiqueta. No sabe nada de cálculos.
// La etiqueta tiene una altura reservada fija (con nowrap + ellipsis) para
// que un texto más largo (ej. al cambiar "Potencia" por "Corriente") no
// haga crecer la fila y desplace verticalmente el resto del formulario.
export default function Campo({ label, children }: CampoProps) {
  return (
    // minWidth:0 en AMBOS niveles — bug real encontrado en revisión de
    // mobile (usuario, 2026-12-11): el label de abajo usa white-space:
    // nowrap a propósito (para truncar con "..." en vez de crecer la
    // fila), pero un descendiente con texto nowrap es, por defecto,
    // "inencogible" (min-width:auto) para CUALQUIER ancestro flex/grid
    // — un Campo con una etiqueta larga (ej. "Capacidad de interrupción
    // del breaker — Icu (kA, opcional)") empujaba TODA la tarjeta del
    // formulario más ancha que la pantalla en celular, aunque el label
    // "se viera" truncado — la ellipsis solo recorta el TEXTO pintado,
    // nunca la caja de layout que ya se había forzado ancha.
    <div style={{ marginBottom: 10, minWidth: 0 }}>
      <label
        title={label}
        style={{
          display: "block",
          height: 14,
          lineHeight: "14px",
          fontSize: 11,
          color: colores.textDim,
          marginBottom: 4,
          letterSpacing: "0.03em",
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
          minWidth: 0,
        }}
      >
        {label}
      </label>
      {children}
    </div>
  );
}

export function inputStyle(): CSSProperties {
  return {
    width: "100%",
    padding: "8px 10px",
    background: colores.bg,
    border: `1px solid ${colores.border}`,
    borderRadius: 3,
    color: colores.textMain,
    fontSize: 13,
    boxSizing: "border-box",
  };
}

// Extraída de PanelDiferenciales/PanelFuentesEnergia/PanelTransformadores
// (auditoría 2026-11-26: las 3 tenían la misma función copiada letra por
// letra) — color del borde/indicador de una tarjeta de entidad según su
// peor estado de integridad referencial (ver modules/validacion/referencial.ts).
export function colorEstadoDe(entrada: Entrada | null | undefined): string {
  if (!entrada) return colores.ok;
  if (entrada.estado === "error") return colores.error;
  if (entrada.estado === "advertencia") return colores.warn;
  return colores.ok;
}
