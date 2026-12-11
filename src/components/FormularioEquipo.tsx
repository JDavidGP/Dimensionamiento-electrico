import type { ReactNode } from "react";
import Campo, { inputStyle } from "./Campo.tsx";
import { colores, fuentes } from "../styles/colores.ts";
import { ApplicationMediator as App } from "../core/ApplicationMediator.ts";
import type { FormularioEquipo as FormularioEquipoTipo } from "../modules/validacion/formularios.ts";
import type { Circuito } from "../modules/validacion/tipos.ts";
import { LISTA_TIPOS_EQUIPO_NEC } from "../shared/data/tiposEquipoNEC.ts";

interface BotonPillProps {
  activo: boolean;
  onClick: () => void;
  children: ReactNode;
}

function BotonPill({ activo, onClick, children }: BotonPillProps) {
  return (
    <button
      onClick={onClick}
      style={{
        flex: 1,
        padding: "8px 0",
        borderRadius: 3,
        border: `1px solid ${activo ? colores.copper : colores.border}`,
        background: activo ? colores.copper : "transparent",
        color: activo ? colores.textSobreAcento : colores.textDim,
        fontWeight: 600,
        fontSize: 12,
        cursor: "pointer",
      }}
    >
      {children}
    </button>
  );
}

// Un Equipo vive DENTRO de un circuito ya creado. Ya no tiene voltaje,
// fases, material ni distancia — esos son del circuito. Solo lo que le
// es propio: nombre, cantidad, consumo, y su propio cos φ.
interface FormularioEquipoProps {
  form: FormularioEquipoTipo;
  setForm: (form: FormularioEquipoTipo) => void;
  onGuardar: () => void;
  onCancelar: () => void;
  error: string;
  editando: string | null;
  circuitoActivo: Circuito | null;
  normativaActiva: string;
}

export default function FormularioEquipo({ form, setForm, onGuardar, onCancelar, error, editando, circuitoActivo, normativaActiva }: FormularioEquipoProps) {
  const familia = App.normativa.obtener(normativaActiva)?.familia;

  if (!circuitoActivo) {
    return (
      <div style={{ background: colores.panel, border: `1px solid ${colores.border}`, borderRadius: 4, padding: 18, color: colores.textDim, fontSize: 13 }}>
        Crea o selecciona un circuito arriba para poder agregarle equipos.
      </div>
    );
  }

  // Sugerencia de "carga no lineal" por palabras clave en el nombre
  // (BACKLOG item 9, usuario 2026-12-09) — nunca se marca sola: solo
  // se ofrece mientras la casilla sigue sin marcar, y un clic explícito
  // del instalador la confirma (ver sugerirCargaNoLineal en
  // modules/motor/deteccionCargaNoLineal.ts).
  const sugerenciaCargaNoLineal = !form.cargaNoLineal ? App.motor.sugerirCargaNoLineal(form) : { sugiere: false, palabraClave: null };

  return (
    <div style={{ background: colores.panel, border: `1px solid ${colores.border}`, borderRadius: 4, padding: 18 }}>
      <h2
        style={{
          fontFamily: fuentes.condensada,
          fontWeight: 600,
          fontSize: 13,
          letterSpacing: "0.08em",
          color: colores.textDim,
          margin: "0 0 4px 0",
          textTransform: "uppercase",
        }}
      >
        {editando ? "Editar equipo" : "Agregar equipo"}
      </h2>
      <div style={{ fontSize: 12, color: colores.copper, marginBottom: 14 }}>en: {circuitoActivo.nombre || "(sin nombre)"}</div>

      <Campo label="Nombre">
        <input style={inputStyle()} value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} placeholder="Ej: Refrigerador" />
      </Campo>

      <div style={{ display: "grid", gridTemplateColumns: "0.6fr 1.4fr", gap: 10 }}>
        <Campo label="Etiqueta">
          <input style={inputStyle()} value={form.etiqueta} onChange={(e) => setForm({ ...form, etiqueta: e.target.value })} placeholder="Ej: TD1-C3-E1" />
        </Campo>
        <Campo label="Función (opcional)">
          <input style={inputStyle()} value={form.funcion} onChange={(e) => setForm({ ...form, funcion: e.target.value })} placeholder="Ej: Conserva alimentos de la cocina" />
        </Campo>
      </div>

      {/* Tipo de equipo (NEC) — usuario, 2026-12-06: faltaba este
          selector desde siempre; sin él un equipo cargado a mano
          SIEMPRE quedaba en "Carga general" (100%, Art. 220.14), sin
          poder aplicar las demandas especiales de Motor/Cocina/
          Secadora/etc. (Art. 430/422/440/220.53/220.54/220.55) ya
          implementadas en factorDemanda.ts pero inalcanzables desde
          acá (solo se asignaban automáticamente al importar equipos
          por texto/PDF, por palabra clave). "Carga general" sigue
          siendo el default — nunca se fuerza ni se infiere del
          nombre.
          Gateado a NEC/CIEN (usuario, 2026-12-11, encontrado de paso
          revisando otra terminología ajena a la normativa): son
          artículos NEC puntuales (430/422/440/220.xx), sin equivalente
          en REBT — `reglasDemanda` de IEC_ES está vacío a propósito
          (normativa/iec/es.ts), así que elegir cualquier tipo ahí no
          cambiaba ningún cálculo (demanda100 de todos modos), solo
          mostraba un selector confuso con artículos de otro país. Dato
          ya existente en un proyecto REBT viejo no se toca/borra, el
          selector para editarlo solo deja de ofrecerse. */}
      {familia !== "IEC" && (
        <Campo label="Tipo de equipo (NEC)">
          <select
            style={inputStyle()}
            value={form.tipoEquipoNEC || "CARGA_GENERAL"}
            onChange={(e) => setForm({ ...form, tipoEquipoNEC: e.target.value })}
          >
            {LISTA_TIPOS_EQUIPO_NEC.map((t) => (
              <option key={t.id} value={t.id} title={`${t.articulo} — ${t.descripcion}`}>
                {t.label} ({t.articulo})
              </option>
            ))}
          </select>
        </Campo>
      )}

      {/* LRA (corriente de rotor bloqueado) — solo tiene sentido para
          Motor (Art. 430.24: "Opcional: corriente de rotor
          bloqueado"). El campo y su validación ya existían de punta a
          punta (formularios.ts/tipos.ts/factorDemanda.ts), solo
          faltaba este input — mismo hueco que el selector de arriba. */}
      {familia !== "IEC" && form.tipoEquipoNEC === "MOTOR" && (
        <Campo label="Corriente de rotor bloqueado / LRA (A, opcional)">
          <input
            style={inputStyle()}
            type="number"
            min="0"
            value={form.corrienteRotorBloqueado ?? ""}
            onChange={(e) => setForm({ ...form, corrienteRotorBloqueado: e.target.value })}
            placeholder="Ficha técnica del motor — sin esto, el arranque puede subestimarse"
          />
        </Campo>
      )}

      <Campo label="Dato disponible en ficha técnica">
        <div style={{ display: "flex", gap: 8 }}>
          {(
            [
              { valor: "potencia", label: "Potencia (W)" },
              { valor: "corriente", label: "Corriente (A)" },
            ] as const
          ).map((op) => (
            <BotonPill key={op.valor} activo={form.modoEntrada === op.valor} onClick={() => setForm({ ...form, modoEntrada: op.valor })}>
              {op.label}
            </BotonPill>
          ))}
        </div>
      </Campo>

      <div style={{ display: "grid", gridTemplateColumns: "0.7fr 1fr 1fr", gap: 10 }}>
        <Campo label="Cant.">
          <input style={inputStyle()} type="number" min="1" step="1" value={form.cantidad} onChange={(e) => setForm({ ...form, cantidad: e.target.value })} />
        </Campo>
        <Campo label={form.modoEntrada === "corriente" ? "I unitaria (A)" : "P unitaria (W)"}>
          <input style={inputStyle()} type="number" value={form.valor} onChange={(e) => setForm({ ...form, valor: e.target.value })} />
        </Campo>
        <Campo label="cos φ">
          <input style={inputStyle()} type="number" step="0.05" min="0.5" max="1" value={form.cosPhi} onChange={(e) => setForm({ ...form, cosPhi: e.target.value })} />
        </Campo>
      </div>

      {/* Altura de instalación — usuario, 2026-11-25: "hay que tomar en
          cuenta la altura donde se instala un interruptor [o]
          tomacorriente". Opcional y puramente física: sin cargarla, cero
          cambio de comportamiento. Con ella, "Usar esta longitud" (en el
          Plano) suma la bajada/subida real hasta este equipo al metraje
          del circuito — ver modules/plano/alturaInstalacion.ts. */}
      {/* Relabelado 2026-12-07 — usuario: "es bastante probable que
          relacionen piso como [que] la altura sea referente a 0.4m del
          piso, en vez que la instalación va por techo y el toma se
          encuentra 0.4m del piso". Confirmado en alturaInstalacion.ts:
          `alturaInstalacionM` SIEMPRE es la altura de la caja sobre el
          PISO, en los 2 casos — lo único que cambia con el pill es por
          dónde entra el conductor (resta desde la altura de techo, o
          suma directo desde 0). El label viejo "Referencia: Desde el
          techo/piso" sonaba a "desde dónde se mide el número", que es
          exactamente la lectura incorrecta que el usuario anticipó. */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.3fr", gap: 10 }}>
        <Campo label="Altura de la caja sobre el piso (m, opcional)">
          <input
            style={inputStyle()}
            type="number"
            step="0.05"
            min="0"
            value={form.alturaInstalacionM ?? ""}
            onChange={(e) => setForm({ ...form, alturaInstalacionM: e.target.value })}
            placeholder="Ej: 0.4"
          />
        </Campo>
        <Campo label="¿Por dónde entra el conductor?">
          <div style={{ display: "flex", gap: 6 }}>
            <BotonPill activo={form.referenciaAltura !== "piso"} onClick={() => setForm({ ...form, referenciaAltura: "techo" })}>
              Baja desde el techo
            </BotonPill>
            <BotonPill activo={form.referenciaAltura === "piso"} onClick={() => setForm({ ...form, referenciaAltura: "piso" })}>
              Sube desde el piso
            </BotonPill>
          </div>
        </Campo>
      </div>
      <div style={{ fontSize: 10.5, color: colores.textDim, lineHeight: 1.4, margin: "-6px 0 10px" }}>
        La altura de arriba SIEMPRE es la de la caja sobre el piso (ej. 0.4m para un tomacorriente), sin importar cuál de
        los 2 botones elijas — estos solo indican si el conductor viene bajando desde el cielo/losa o subiendo embutido
        por el piso/zócalo.
      </div>

      {/* esCargaContinua — auditoría 2026-11-26: el dato YA existía de
          punta a punta (tipos.ts/plantillas.js/formularios.ts/
          factorDemanda.ts × 1.25 Art. 210.19) pero sin ningún checkbox
          que lo editara — inalcanzable desde la UI, siempre quedaba en
          false. Vive en el EQUIPO (no en el circuito, a diferencia del
          checkbox fantasma "Carga continua" que SÍ vivía en
          FormularioCircuito.jsx sin persistirse nunca — se quitó de ahí
          en esta misma auditoría). */}
      <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, color: colores.textMain, marginBottom: 14, cursor: "pointer" }}>
        <input type="checkbox" checked={!!form.esCargaContinua} onChange={(e) => setForm({ ...form, esCargaContinua: e.target.checked })} />
        Carga continua (&gt;3 horas, ×1.25 — Art. 210.19)
      </label>

      {/* cargaNoLineal — usuario, 2026-12-06, investigando armónicos:
          en un circuito TRIFÁSICO de 4 hilos, el neutro normalmente no
          se cuenta como conductor portador de corriente (se asume
          carga balanceada) — pero si la MAYOR PARTE de la carga de
          ESTE circuito es no lineal (electrónica, LED, variadores de
          frecuencia, fuentes conmutadas), los armónicos no se cancelan
          entre fases y sí se suman en el neutro (NEC 310.15(E)(1)(3)).
          Se marca a mano, nunca se infiere del nombre/tipo — la
          detección automática (con confirmación del instalador) queda
          para una versión futura (ver BACKLOG.md item 3). Sin efecto
          en mono/bi (ese neutro ya cuenta siempre, sin esta casilla). */}
      <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, color: colores.textMain, marginBottom: sugerenciaCargaNoLineal.sugiere ? 6 : 14, cursor: "pointer" }}>
        <input type="checkbox" checked={!!form.cargaNoLineal} onChange={(e) => setForm({ ...form, cargaNoLineal: e.target.checked })} />
        Carga no lineal (electrónica, LED, variador de frecuencia — afecta el neutro en trifásico)
      </label>

      {sugerenciaCargaNoLineal.sugiere && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            fontSize: 11.5,
            color: colores.textDim,
            background: colores.bg,
            border: `1px solid ${colores.border}`,
            borderRadius: 3,
            padding: "6px 8px",
            marginBottom: 14,
          }}
        >
          <span>Parece carga no lineal por &quot;{sugerenciaCargaNoLineal.palabraClave}&quot; en el nombre — ¿marcar la casilla?</span>
          <button
            type="button"
            onClick={() => setForm({ ...form, cargaNoLineal: true })}
            style={{ padding: "3px 8px", borderRadius: 3, border: "none", background: colores.copper, color: colores.textSobreAcento, fontWeight: 700, fontSize: 11, cursor: "pointer", whiteSpace: "nowrap" }}
          >
            Marcar
          </button>
        </div>
      )}

      {error && <div style={{ color: colores.error, fontSize: 12, marginBottom: 10 }}>{error}</div>}

      <div style={{ display: "flex", gap: 8 }}>
        <button
          onClick={onGuardar}
          style={{ flex: 1, padding: "10px 0", background: colores.copper, color: colores.textSobreAcento, border: "none", borderRadius: 3, fontWeight: 700, fontSize: 14, cursor: "pointer" }}
        >
          {editando ? "Guardar cambios" : "+ Agregar equipo"}
        </button>
        {editando && (
          <button onClick={onCancelar} style={{ padding: "10px 16px", background: "transparent", color: colores.textDim, border: `1px solid ${colores.border}`, borderRadius: 3, fontWeight: 600, fontSize: 14, cursor: "pointer" }}>
            Cancelar
          </button>
        )}
      </div>
    </div>
  );
}
