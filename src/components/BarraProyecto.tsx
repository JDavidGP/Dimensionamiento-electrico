import { useState } from "react";
import { colores } from "../styles/colores.ts";
import { inputStyle } from "./Campo.tsx";
import type { ProyectoMeta } from "../modules/persistencia/tipos.ts";

interface BarraProyectoProps {
  proyecto: ProyectoMeta;
  setProyecto: (proyecto: ProyectoMeta) => void;
  avisoArchivo: string;
  onGuardar: () => void;
  onGuardarJson?: () => void;
  onAbrir: (archivo: File) => void;
  onNuevo: () => void;
}

const itemMenu = {
  display: "block",
  width: "100%",
  textAlign: "left" as const,
  padding: "8px 14px",
  background: "transparent",
  border: "none",
  fontSize: 13,
  fontWeight: 600,
  cursor: "pointer",
};

export default function BarraProyecto({ proyecto, setProyecto, avisoArchivo, onGuardar, onGuardarJson, onAbrir, onNuevo }: BarraProyectoProps) {
  // Antes 4 botones siempre visibles en fila (Guardar .pdf / .json /
  // Abrir / +Nuevo) — usuario, 2026-12-14: "dar más orden al guardado
  // carga nuevo..." junto con el pedido general de ver todo en pantalla
  // sin tanto espacio ocupado por controles que se usan de a uno por
  // vez. Mismo patrón de menú desplegable que MenuOpciones.tsx (⋮).
  const [abierto, setAbierto] = useState(false);

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
      <input
        value={proyecto.nombre}
        onChange={(e) => setProyecto({ ...proyecto, nombre: e.target.value })}
        style={{ ...inputStyle(), flex: "1 1 200px", maxWidth: 280, fontWeight: 600 }}
        placeholder="Nombre del proyecto"
      />

      <div style={{ position: "relative" }}>
        <button
          type="button"
          aria-haspopup="true"
          aria-expanded={abierto}
          onClick={() => setAbierto((v) => !v)}
          style={{ padding: "8px 14px", background: colores.copper, color: colores.textSobreAcento, border: "none", borderRadius: 3, fontWeight: 700, fontSize: 13, cursor: "pointer" }}
        >
          Archivo ▾
        </button>
        {abierto && (
          <div
            role="menu"
            style={{
              position: "absolute",
              top: "calc(100% + 4px)",
              left: 0,
              minWidth: 220,
              background: colores.panel,
              border: `1px solid ${colores.border}`,
              borderRadius: 8,
              boxShadow: "0 4px 16px rgba(0,0,0,0.25)",
              zIndex: 20,
              overflow: "hidden",
            }}
          >
            <button
              type="button"
              title="Guarda una ficha en PDF con los datos completos del proyecto incrustados — abrila de vuelta en 'Abrir' para seguir trabajando."
              onClick={() => { onGuardar(); setAbierto(false); }}
              style={{ ...itemMenu, color: colores.textMain }}
            >
              ↓ Guardar (.pdf)
            </button>
            {onGuardarJson && (
              <button
                type="button"
                title="Guardar como .json (formato de versiones anteriores)"
                onClick={() => { onGuardarJson(); setAbierto(false); }}
                style={{ ...itemMenu, color: colores.textMain }}
              >
                ↓ Guardar (.json)
              </button>
            )}
            <label style={{ ...itemMenu, color: colores.textMain }}>
              ↑ Abrir
              <input
                type="file"
                accept=".pdf,.json,application/pdf,application/json"
                style={{ display: "none" }}
                onChange={(e) => {
                  if (e.target.files?.[0]) onAbrir(e.target.files[0]);
                  setAbierto(false);
                }}
              />
            </label>
            <button
              type="button"
              onClick={() => { onNuevo(); setAbierto(false); }}
              style={{ ...itemMenu, color: colores.textDim, borderTop: `1px solid ${colores.border}` }}
            >
              + Nuevo
            </button>
          </div>
        )}
      </div>

      {avisoArchivo && <span style={{ color: colores.ok, fontSize: 12 }}>{avisoArchivo}</span>}
    </div>
  );
}
