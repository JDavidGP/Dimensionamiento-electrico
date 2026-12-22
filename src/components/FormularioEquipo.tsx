import { useState, useEffect, type ReactNode } from "react";
import Campo, { inputStyle } from "./Campo.tsx";
import { colores, fuentes } from "../styles/colores.ts";
import { ApplicationMediator as App } from "../core/ApplicationMediator.ts";
import type { FormularioEquipo as FormularioEquipoTipo } from "../modules/validacion/formularios.ts";
import type { Circuito } from "../modules/validacion/tipos.ts";
import { LISTA_TIPOS_EQUIPO_NEC } from "../shared/data/tiposEquipoNEC.ts";
import { generarId } from "../shared/utils/id.ts";

// "Equipos frecuentes" (usuario, 2026-12-13) — biblioteca PERSONAL del
// electricista, compartida entre TODOS sus proyectos (localStorage, no
// viaja dentro del .json del proyecto — es sobre el DISPOSITIVO, no
// sobre esta instalación puntual). Decisión vía AskUserQuestion: guarda
// solo lo que identifica al dispositivo (nombre/consumo/cos φ/flags
// técnicos) — NUNCA cantidad, etiqueta ni circuito, que cambian cada
// vez que se usa el mismo equipo. Mismo patrón try/catch de localStorage
// que ImportarProyectoPDF.tsx/InformeTecnico.tsx: puede fallar en modo
// privado/cuota llena, no es crítico, se cae a lista vacía sin romper nada.
export interface EquipoFrecuente {
  id: string;
  nombre: string;
  modoEntrada: "corriente" | "potencia";
  valor: string | number;
  cosPhi: string | number;
  esCargaContinua?: boolean;
  cargaNoLineal?: boolean;
  tipoEquipoNEC?: string;
  corrienteRotorBloqueado?: string | number | null;
}

const CLAVE_EQUIPOS_FRECUENTES = "dec-equipos-frecuentes";

function leerEquiposFrecuentes(): EquipoFrecuente[] {
  try {
    const crudo = localStorage.getItem(CLAVE_EQUIPOS_FRECUENTES);
    const parsed = crudo ? JSON.parse(crudo) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function guardarEquiposFrecuentes(lista: EquipoFrecuente[]): void {
  try {
    localStorage.setItem(CLAVE_EQUIPOS_FRECUENTES, JSON.stringify(lista));
  } catch {
    // localStorage puede fallar (modo privado, cuota) — no es crítico acá
  }
}

function resumenConsumo(e: EquipoFrecuente): string {
  const valor = parseFloat(String(e.valor));
  if (!(valor > 0)) return "";
  return e.modoEntrada === "corriente" ? `${valor}A` : `${valor}W`;
}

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

// Agrupación visual + pasos en celular — mismo criterio que
// FormularioCircuito.tsx (ver su comentario largo, usuario 2026-12-21:
// "que no se tenga que bajar para alcanzar otras opciones... el
// formulario se mueve en flujo... una burbuja para volver a un paso
// anterior"). TituloSeccion/BurbujasPaso/BotonSiguientePaso duplicados
// acá (no importados de FormularioCircuito.tsx) — mismo patrón ya
// seguido por BotonPill entre ambos archivos.
function TituloSeccion({ children, primera = false }: { children: ReactNode; primera?: boolean }) {
  return (
    <div
      style={{
        fontSize: 10.5,
        fontWeight: 700,
        color: colores.copper,
        textTransform: "uppercase",
        letterSpacing: "0.05em",
        margin: primera ? "0 0 10px 0" : "20px 0 10px 0",
        paddingTop: primera ? 0 : 14,
        borderTop: primera ? "none" : `1px solid ${colores.border}`,
      }}
    >
      {children}
    </div>
  );
}

const PASOS_EQUIPO = ["Identificación", "Características eléctricas", "Instalación y cargas especiales"] as const;

function BurbujasPaso({ pasoActivo, onCambiar }: { pasoActivo: number; onCambiar: (i: number) => void }) {
  return (
    <div className="formulario-paso-controles-movil" style={{ gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
      {PASOS_EQUIPO.map((label, i) => (
        <button
          key={label}
          type="button"
          onClick={() => onCambiar(i)}
          style={{
            padding: "5px 10px",
            borderRadius: 999,
            border: `1px solid ${i === pasoActivo ? colores.copper : colores.border}`,
            background: i === pasoActivo ? colores.copper : "transparent",
            color: i === pasoActivo ? colores.textSobreAcento : colores.textDim,
            fontWeight: 600,
            fontSize: 11.5,
            cursor: "pointer",
          }}
        >
          {i + 1}. {label}
        </button>
      ))}
    </div>
  );
}

function BotonSiguientePaso({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="formulario-paso-controles-movil"
      style={{ marginTop: 14, padding: "8px 14px", background: "transparent", color: colores.copper, border: `1px solid ${colores.copper}`, borderRadius: 3, fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}
    >
      Siguiente →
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
  // Usuario, 2026-12-22: "cuando termino de llenar un formulario se
  // queda ahí, y no regresa al principio para llenar más datos" —
  // mismo criterio que FormularioCircuito.tsx: el padre sube este
  // contador cada vez que `form` se vacía, acá solo hace falta
  // reaccionar al cambio.
  resetPaso: number;
}

export default function FormularioEquipo({ form, setForm, onGuardar, onCancelar, error, editando, circuitoActivo, normativaActiva, resetPaso }: FormularioEquipoProps) {
  const familia = App.normativa.obtener(normativaActiva)?.familia;

  // Panel de "Equipos frecuentes" — antes del return condicional de abajo
  // a propósito: los Hooks de React no pueden ser condicionales.
  const [panelFrecuentesAbierto, setPanelFrecuentesAbierto] = useState(false);
  const [equiposFrecuentes, setEquiposFrecuentes] = useState<EquipoFrecuente[]>(() => leerEquiposFrecuentes());
  const [pasoActivo, setPasoActivo] = useState(0);
  useEffect(() => setPasoActivo(0), [resetPaso]);

  function usarEquipoFrecuente(e: EquipoFrecuente) {
    setForm({
      ...form,
      nombre: e.nombre,
      modoEntrada: e.modoEntrada,
      valor: e.valor,
      cosPhi: e.cosPhi,
      esCargaContinua: e.esCargaContinua,
      cargaNoLineal: e.cargaNoLineal,
      tipoEquipoNEC: e.tipoEquipoNEC,
      corrienteRotorBloqueado: e.corrienteRotorBloqueado,
    });
    setPanelFrecuentesAbierto(false);
  }

  function guardarComoFrecuente() {
    if (!form.nombre.trim()) return;
    const nuevo: EquipoFrecuente = {
      id: generarId(),
      nombre: form.nombre.trim(),
      modoEntrada: form.modoEntrada,
      valor: form.valor,
      cosPhi: form.cosPhi,
      esCargaContinua: form.esCargaContinua,
      cargaNoLineal: form.cargaNoLineal,
      tipoEquipoNEC: form.tipoEquipoNEC,
      corrienteRotorBloqueado: form.corrienteRotorBloqueado,
    };
    // Upsert por nombre EXACTO — guardar de nuevo el mismo equipo (ej.
    // corrigiendo el cos φ) actualiza su entrada en vez de duplicarla.
    const sinDuplicado = equiposFrecuentes.filter((e) => e.nombre !== nuevo.nombre);
    const actualizada = [...sinDuplicado, nuevo];
    setEquiposFrecuentes(actualizada);
    guardarEquiposFrecuentes(actualizada);
  }

  function eliminarFrecuente(id: string) {
    const actualizada = equiposFrecuentes.filter((e) => e.id !== id);
    setEquiposFrecuentes(actualizada);
    guardarEquiposFrecuentes(actualizada);
  }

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

      {/* "Equipos frecuentes" — biblioteca personal del electricista,
          compartida entre proyectos (ver nota larga arriba del archivo). */}
      <button
        type="button"
        onClick={() => setPanelFrecuentesAbierto((v) => !v)}
        style={{ display: "block", marginBottom: panelFrecuentesAbierto ? 8 : 14, padding: "6px 10px", background: "transparent", color: colores.copper, border: `1px solid ${colores.border}`, borderRadius: 3, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
      >
        📋 Equipos frecuentes ({equiposFrecuentes.length})
      </button>

      {panelFrecuentesAbierto && (
        <div style={{ marginBottom: 14, border: `1px solid ${colores.border}`, borderRadius: 3, padding: 10, maxHeight: 220, overflowY: "auto" }}>
          {equiposFrecuentes.length === 0 ? (
            <div style={{ fontSize: 12, color: colores.textDim }}>
              Todavía no guardaste ningún equipo frecuente — completá el formulario de abajo y usá "☆ Guardar como
              frecuente" para empezar tu lista.
            </div>
          ) : (
            equiposFrecuentes.map((e) => (
              <div key={e.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "5px 0", borderBottom: `1px solid ${colores.border}` }}>
                <div style={{ flex: 1, fontSize: 12.5, color: colores.textMain }}>
                  {e.nombre}
                  {resumenConsumo(e) && <span style={{ color: colores.textDim }}> — {resumenConsumo(e)}</span>}
                </div>
                <button
                  type="button"
                  onClick={() => usarEquipoFrecuente(e)}
                  style={{ padding: "4px 10px", background: colores.copper, color: colores.textSobreAcento, border: "none", borderRadius: 3, fontSize: 11.5, fontWeight: 700, cursor: "pointer" }}
                >
                  Usar
                </button>
                <button
                  type="button"
                  title={`Eliminar "${e.nombre}" de equipos frecuentes`}
                  onClick={() => eliminarFrecuente(e.id)}
                  style={{ background: "none", border: "none", color: colores.textDim, cursor: "pointer", fontSize: 15, padding: "0 4px", lineHeight: 1 }}
                >
                  ×
                </button>
              </div>
            ))
          )}
        </div>
      )}

      <BurbujasPaso pasoActivo={pasoActivo} onCambiar={setPasoActivo} />

      <div className={pasoActivo === 0 ? undefined : "formulario-paso-oculto-movil"}>
      <TituloSeccion primera>Identificación</TituloSeccion>
      <Campo label="Nombre">
        <input style={inputStyle()} value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} placeholder="Ej: Refrigerador" />
      </Campo>

      <div className="campo-grid-movil" style={{ display: "grid", gridTemplateColumns: "0.6fr 1.4fr", gap: 10 }}>
        <Campo label="Etiqueta">
          <input style={inputStyle()} value={form.etiqueta} onChange={(e) => setForm({ ...form, etiqueta: e.target.value })} placeholder="Ej: TD1-C3-E1" />
        </Campo>
        <Campo label="Función (opcional)">
          <input style={inputStyle()} value={form.funcion} onChange={(e) => setForm({ ...form, funcion: e.target.value })} placeholder="Ej: Conserva alimentos de la cocina" />
        </Campo>
      </div>
      <BotonSiguientePaso onClick={() => setPasoActivo(1)} />
      </div>

      <div className={pasoActivo === 1 ? undefined : "formulario-paso-oculto-movil"}>
      <TituloSeccion primera>Características eléctricas</TituloSeccion>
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

      <div className="campo-grid-movil" style={{ display: "grid", gridTemplateColumns: "0.7fr 1fr 1fr", gap: 10 }}>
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
      <BotonSiguientePaso onClick={() => setPasoActivo(2)} />
      </div>

      <div className={pasoActivo === 2 ? undefined : "formulario-paso-oculto-movil"}>
      <TituloSeccion primera>Instalación y cargas especiales</TituloSeccion>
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
      <div className="campo-grid-movil" style={{ display: "grid", gridTemplateColumns: "1fr 1.3fr", gap: 10 }}>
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
      </div>

      {error && <div style={{ color: colores.error, fontSize: 12, marginBottom: 10 }}>{error}</div>}

      <button
        type="button"
        onClick={guardarComoFrecuente}
        disabled={!form.nombre.trim()}
        title={form.nombre.trim() ? `Guarda "${form.nombre}" (nombre/consumo/cos φ) en tu lista de equipos frecuentes` : "Completá el nombre primero"}
        style={{
          display: "block",
          marginBottom: 10,
          padding: "6px 10px",
          background: "transparent",
          color: form.nombre.trim() ? colores.copper : colores.textDim,
          border: `1px solid ${colores.border}`,
          borderRadius: 3,
          fontSize: 12,
          fontWeight: 600,
          cursor: form.nombre.trim() ? "pointer" : "not-allowed",
        }}
      >
        ☆ Guardar como equipo frecuente
      </button>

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
