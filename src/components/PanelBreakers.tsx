import { colores, fuentes } from "../styles/colores.ts";
import type { ResultadoCircuito } from "../modules/motor/index.ts";

interface PanelBreakersProps {
  resultados: ResultadoCircuito[];
}

// Solo dibuja los breakers como "switches" de color según estado.
// No decide el estado — solo lo interpreta de `resultados`. Sin caja
// propia ni título propio (usuario, 2026-12-22: "que también Panel de
// circuitos se pueda colapsar en celular") — ahora vive envuelto en un
// SeccionFormulario en App.tsx (mismo patrón que Tableros/Fuentes de
// energía), que ya pone el título clickeable y la caja; tenerlos acá
// TAMBIÉN hubiera quedado como una caja adentro de otra caja.
export default function PanelBreakers({ resultados }: PanelBreakersProps) {
  return (
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        {resultados.map((r, idx) => {
          const estado = !r.ok ? "error" : r.advertencias?.length ? "warn" : "ok";
          const color = colores[estado];
          return (
            <div key={r.id ?? idx} style={{ width: 92, textAlign: "center" }}>
              <div
                style={{
                  height: 44,
                  border: `1px solid ${color}`,
                  borderRadius: 3,
                  background: `${color}22`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: fuentes.mono,
                  fontWeight: 700,
                  fontSize: 14,
                  color,
                }}
              >
                {r.ok && r.breaker ? `${r.breaker}A` : "—"}
              </div>
              <div style={{ fontSize: 10, color: colores.textDim, marginTop: 4, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {r.nombre}
              </div>
            </div>
          );
        })}
      </div>
  );
}
