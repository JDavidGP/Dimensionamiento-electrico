import { useState, useEffect, type ReactNode } from "react";
import Campo, { inputStyle } from "./Campo.tsx";
import { colores, fuentes } from "../styles/colores.ts";
import { ApplicationMediator as App } from "../core/ApplicationMediator.ts";
import { TIPOS_INSTALACION, OPCIONES_REPRESENTACION_CIRCUITO } from "../shared/constants/constantes.ts";
import type { FormularioCircuito as FormularioCircuitoTipo } from "../modules/validacion/formularios.ts";
import type { Fases } from "../modules/normativa/tipos.ts";
import { generarId } from "../shared/utils/id.ts";

const FASES = [
  { valor: "mono", label: "Mono" },
  { valor: "bi", label: "Bi" },
  { valor: "tri", label: "Tri" },
] as const;

// "Circuitos frecuentes" (usuario, 2026-12-13, mismo patrón que
// "Equipos frecuentes" en FormularioEquipo.tsx) — biblioteca PERSONAL
// del electricista en localStorage, compartida entre TODOS sus
// proyectos. Guarda solo lo que describe el TIPO de circuito (cómo se
// arma eléctricamente) — NUNCA nombre, etiqueta, distancia, tablero ni
// diferencial, que son propios de CADA instalación puntual y cambian
// cada vez que se usa la misma configuración.
export interface CircuitoFrecuente {
  id: string;
  nombre: string; // nombre de la PLANTILLA en la lista (ej. "Dedicado trifásico 240V"), no del circuito que se crea
  tipo: string;
  fases: string;
  voltaje: string;
  voltajeManual?: boolean;
  material: string;
  temp: string;
  proteccionFalla?: string;
  curvaDisparo?: string;
  capacidadInterrupcionKA?: string;
  conductoresNeutro?: string;
  conductoresTierra?: string;
}

const CLAVE_CIRCUITOS_FRECUENTES = "dec-circuitos-frecuentes";

function leerCircuitosFrecuentes(): CircuitoFrecuente[] {
  try {
    const crudo = localStorage.getItem(CLAVE_CIRCUITOS_FRECUENTES);
    const parsed = crudo ? JSON.parse(crudo) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function guardarCircuitosFrecuentes(lista: CircuitoFrecuente[]): void {
  try {
    localStorage.setItem(CLAVE_CIRCUITOS_FRECUENTES, JSON.stringify(lista));
  } catch {
    // localStorage puede fallar (modo privado, cuota) — no es crítico acá
  }
}

function resumenCircuito(c: CircuitoFrecuente): string {
  const partes = [c.tipo === "dedicado" ? "Dedicado" : "Mixto", c.fases ? c.fases.toUpperCase() : null, c.voltaje ? `${c.voltaje}V` : null, c.material ? c.material : null];
  return partes.filter(Boolean).join(" · ");
}

interface BotonPillProps {
  activo: boolean;
  onClick: () => void;
  children: ReactNode;
  flex?: number | string;
}

// Agrupación visual (usuario, 2026-12-20: "formularios de tablero y
// circuito... más elegante") — antes era una lista plana de ~11 Campo
// apilados sin ninguna jerarquía visual entre "quién es" (nombre/
// etiqueta), "cómo es eléctricamente" (fases/voltaje/material) y "su
// protección" (breaker/conductores) — todas con el mismo peso visual,
// difícil de escanear de un vistazo. Puramente presentacional: ningún
// campo cambia de orden, nombre ni comportamiento, solo se le agrega
// un título de sección + separador entre grupos ya existentes.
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

function BotonPill({ activo, onClick, children, flex = 1 }: BotonPillProps) {
  return (
    <button
      onClick={onClick}
      style={{
        flex,
        padding: "8px 0",
        borderRadius: 3,
        border: `1px solid ${activo ? colores.copper : colores.border}`,
        background: activo ? colores.copper : "transparent",
        color: activo ? colores.textSobreAcento : colores.textDim,
        fontWeight: 600,
        fontSize: 13,
        cursor: "pointer",
      }}
    >
      {children}
    </button>
  );
}

// Pasos del formulario — usuario, 2026-12-21: "quiero que no se tenga
// que bajar para alcanzar otras opciones... que el formulario se mueva
// en flujo, ingresa los datos que quieras, luego sigue al siguiente, y
// si se quiere cambiar algo en un paso anterior, una burbuja que se
// puede tocar para entrar y cambiar cosas". En vez de los 3 grupos
// (TituloSeccion) siempre apilados y visibles a la vez (lo que forzaba
// a bajar la página para llegar a Protección), ahora solo se ve UN
// paso a la vez — los demás quedan como una "burbuja" (chip) tocable
// arriba. Navegación LIBRE (nunca gateada por validación — ningún
// campo de estos es obligatorio para avanzar, mismo criterio "nunca
// forzar" del resto de la app): cualquier burbuja se puede tocar en
// cualquier momento, no hace falta completar el paso actual primero.
// Los botones de acción (Crear circuito) quedan FUERA del stepper,
// siempre visibles sin importar qué paso esté activo — nada acá es
// obligatorio, así que no tiene sentido esconder el botón de crear
// detrás del último paso.
const PASOS_CIRCUITO = ["Identificación", "Características eléctricas", "Protección y materiales"] as const;

function BurbujasPaso({ pasoActivo, onCambiar }: { pasoActivo: number; onCambiar: (i: number) => void }) {
  return (
    <div className="formulario-paso-controles-movil" style={{ gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
      {PASOS_CIRCUITO.map((label, i) => (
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

// Un Circuito es lo que tiene un breaker físico: voltaje, fases,
// material, distancia, y su TIPO (dedicado/mixto). Los equipos se
// agregan después, dentro del circuito ya creado.
interface FormularioCircuitoProps {
  form: FormularioCircuitoTipo;
  setForm: (form: FormularioCircuitoTipo) => void;
  onGuardar: () => void;
  onCancelar: () => void;
  error: string;
  editando: string | null;
  normativaActiva: string;
  onCambiarFases: (fase: Fases) => void;
  tipoInstalacion: string;
  // Usuario, 2026-12-22: "cuando termino de llenar un formulario se
  // queda ahí, y no regresa al principio para llenar más datos" — un
  // contador que el padre sube cada vez que `form` se vacía (guardar,
  // cancelar, o empezar a editar OTRO circuito) — este componente solo
  // necesita reaccionar al CAMBIO del número, nunca a su valor.
  resetPaso: number;
}

export default function FormularioCircuito({ form, setForm, onGuardar, onCancelar, error, editando, normativaActiva, onCambiarFases, tipoInstalacion, resetPaso }: FormularioCircuitoProps) {
  const [panelFrecuentesAbierto, setPanelFrecuentesAbierto] = useState(false);
  const [circuitosFrecuentes, setCircuitosFrecuentes] = useState<CircuitoFrecuente[]>(() => leerCircuitosFrecuentes());
  const [pasoActivo, setPasoActivo] = useState(0);
  useEffect(() => setPasoActivo(0), [resetPaso]);

  function usarCircuitoFrecuente(c: CircuitoFrecuente) {
    setForm({
      ...form,
      tipo: c.tipo,
      fases: c.fases,
      voltaje: c.voltaje,
      voltajeManual: c.voltajeManual,
      material: c.material,
      temp: c.temp,
      proteccionFalla: c.proteccionFalla,
      curvaDisparo: c.curvaDisparo,
      capacidadInterrupcionKA: c.capacidadInterrupcionKA,
      conductoresNeutro: c.conductoresNeutro,
      conductoresTierra: c.conductoresTierra,
    });
    setPanelFrecuentesAbierto(false);
  }

  function guardarComoFrecuente() {
    const nombrePlantilla = `${form.tipo === "dedicado" ? "Dedicado" : "Mixto"} ${form.fases} ${form.voltaje}V`.trim();
    const nuevo: CircuitoFrecuente = {
      id: generarId(),
      nombre: nombrePlantilla,
      tipo: form.tipo,
      fases: form.fases,
      voltaje: form.voltaje,
      voltajeManual: form.voltajeManual,
      material: form.material,
      temp: form.temp,
      proteccionFalla: form.proteccionFalla,
      curvaDisparo: form.curvaDisparo,
      capacidadInterrupcionKA: form.capacidadInterrupcionKA,
      conductoresNeutro: form.conductoresNeutro,
      conductoresTierra: form.conductoresTierra,
    };
    // Upsert por nombre de plantilla EXACTO (tipo+fases+voltaje) — guardar
    // la misma combinación de nuevo actualiza en vez de duplicar.
    const sinDuplicado = circuitosFrecuentes.filter((c) => c.nombre !== nuevo.nombre);
    const actualizada = [...sinDuplicado, nuevo];
    setCircuitosFrecuentes(actualizada);
    guardarCircuitosFrecuentes(actualizada);
  }

  function eliminarFrecuente(id: string) {
    const actualizada = circuitosFrecuentes.filter((c) => c.id !== id);
    setCircuitosFrecuentes(actualizada);
    guardarCircuitosFrecuentes(actualizada);
  }

  const normativa = App.normativa.obtener(normativaActiva);
  const voltajesEstandar = normativa.voltajesPorFase[form.fases as Fases] ?? [];
  // Residencial básico oculta "Tri" (pedido explícito del usuario, ver la
  // nota larga en shared/constants/constantes.ts, TIPOS_INSTALACION) — NO
  // se le cambia la fase a un circuito que ya la tenía en tri si se
  // cambió el nivel después (no se inventa/corrige un dato del usuario en
  // silencio); el pill simplemente no aparece entre las opciones nuevas.
  // Además, la normativa activa puede acotar sus propias fases (ver
  // fasesDisponibles en tipos.ts — ej. REBT no ofrece "Bi", no existe
  // como red de distribución estándar actual, confirmado por el
  // usuario 2026-11-24); mismo criterio: solo oculta el pill, no toca
  // un circuito ya guardado con esa fase.
  const fasesPermitidasPorNormativa = normativa.fasesDisponibles ?? FASES.map((f) => f.valor);
  const fasesDisponibles = (tipoInstalacion === TIPOS_INSTALACION.RESIDENCIAL_BASICO ? FASES.filter((f) => f.valor !== "tri") : FASES).filter((f) =>
    fasesPermitidasPorNormativa.includes(f.valor)
  );

  function elegirVoltajeEstandar(v: number): void {
    setForm({ ...form, voltaje: String(v), voltajeManual: false });
  }

  return (
    <div style={{ background: colores.panel, border: `1px solid ${colores.border}`, borderRadius: 4, padding: 18 }}>
      <h2
        style={{
          fontFamily: fuentes.condensada,
          fontWeight: 600,
          fontSize: 13,
          letterSpacing: "0.08em",
          color: colores.textDim,
          margin: "0 0 14px 0",
          textTransform: "uppercase",
        }}
      >
        {editando ? "Editar circuito" : "Nuevo circuito"}
      </h2>

      {/* "Circuitos frecuentes" — biblioteca personal del electricista,
          compartida entre proyectos (ver nota larga arriba del archivo). */}
      <button
        type="button"
        onClick={() => setPanelFrecuentesAbierto((v) => !v)}
        style={{ display: "block", marginBottom: panelFrecuentesAbierto ? 8 : 14, padding: "6px 10px", background: "transparent", color: colores.copper, border: `1px solid ${colores.border}`, borderRadius: 3, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
      >
        📋 Circuitos frecuentes ({circuitosFrecuentes.length})
      </button>

      {panelFrecuentesAbierto && (
        <div style={{ marginBottom: 14, border: `1px solid ${colores.border}`, borderRadius: 3, padding: 10, maxHeight: 220, overflowY: "auto" }}>
          {circuitosFrecuentes.length === 0 ? (
            <div style={{ fontSize: 12, color: colores.textDim }}>
              Todavía no guardaste ningún circuito frecuente — completá tipo/fases/voltaje/protección abajo y usá "☆
              Guardar como circuito frecuente" para empezar tu lista.
            </div>
          ) : (
            circuitosFrecuentes.map((c) => (
              <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "5px 0", borderBottom: `1px solid ${colores.border}` }}>
                <div style={{ flex: 1, fontSize: 12.5, color: colores.textMain }}>
                  {c.nombre}
                  {resumenCircuito(c) && <span style={{ color: colores.textDim }}> — {resumenCircuito(c)}</span>}
                </div>
                <button
                  type="button"
                  onClick={() => usarCircuitoFrecuente(c)}
                  style={{ padding: "4px 10px", background: colores.copper, color: colores.textSobreAcento, border: "none", borderRadius: 3, fontSize: 11.5, fontWeight: 700, cursor: "pointer" }}
                >
                  Usar
                </button>
                <button
                  type="button"
                  title={`Eliminar "${c.nombre}" de circuitos frecuentes`}
                  onClick={() => eliminarFrecuente(c.id)}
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
          <Campo label="Nombre del circuito">
            <input style={inputStyle()} value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} placeholder="Ej: Iluminación cocina" />
          </Campo>

          <div className="campo-grid-movil" style={{ display: "grid", gridTemplateColumns: "0.6fr 1.4fr", gap: 10 }}>
            <Campo label="Etiqueta">
              <input style={inputStyle()} value={form.etiqueta} onChange={(e) => setForm({ ...form, etiqueta: e.target.value })} placeholder="Ej: TD1-C3" />
            </Campo>
            <Campo label="Función (opcional)">
              <input style={inputStyle()} value={form.funcion} onChange={(e) => setForm({ ...form, funcion: e.target.value })} placeholder="Ej: Ilumina pasillo principal" />
            </Campo>
          </div>

          <Campo label="Representar en">
            <select style={inputStyle()} value={form.representacion ?? "ambos"} onChange={(e) => setForm({ ...form, representacion: e.target.value })}>
              {OPCIONES_REPRESENTACION_CIRCUITO.map((o) => (
                <option key={o.valor} value={o.valor}>
                  {o.label}
                </option>
              ))}
            </select>
            <div style={{ fontSize: 11, color: colores.textDim, marginTop: 6, lineHeight: 1.4 }}>
              Solo ajusta qué advertencias de integridad aparecen — nunca impide vincular un nodo o un marcador igual si lo necesitás.
            </div>
          </Campo>
          <BotonSiguientePaso onClick={() => setPasoActivo(1)} />
      </div>

      <div className={pasoActivo === 1 ? undefined : "formulario-paso-oculto-movil"}>
          <TituloSeccion primera>Características eléctricas</TituloSeccion>
          <Campo label="Tipo de circuito">
            <div style={{ display: "flex", gap: 8 }}>
              <BotonPill activo={form.tipo === "dedicado"} onClick={() => setForm({ ...form, tipo: "dedicado" })}>
                Dedicado
              </BotonPill>
              <BotonPill activo={form.tipo === "mixto"} onClick={() => setForm({ ...form, tipo: "mixto" })}>
                Mixto
              </BotonPill>
            </div>
            <div style={{ fontSize: 11, color: colores.textDim, marginTop: 6, lineHeight: 1.4 }}>
              {form.tipo === "dedicado"
                ? "Un solo equipo (motores, A/C, bomba — norma CIEN/NEC lo exige para cargas grandes)."
                : "Varios equipos comparten el mismo breaker (alumbrado, tomacorrientes de uso general)."}
            </div>
          </Campo>

          <Campo label="Fases">
            <div style={{ display: "flex", gap: 8 }}>
              {fasesDisponibles.map((f) => (
                <BotonPill key={f.valor} activo={form.fases === f.valor} onClick={() => onCambiarFases(f.valor)}>
                  {f.label}
                </BotonPill>
              ))}
            </div>
          </Campo>

          <Campo label={`Voltaje (${normativa.id})`}>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {voltajesEstandar.map((v) => (
                <BotonPill key={v} flex="0 0 auto" activo={!form.voltajeManual && Number(form.voltaje) === v} onClick={() => elegirVoltajeEstandar(v)}>
                  <span style={{ padding: "0 10px" }}>{v}V</span>
                </BotonPill>
              ))}
              <BotonPill flex="0 0 auto" activo={!!form.voltajeManual} onClick={() => setForm({ ...form, voltajeManual: true })}>
                <span style={{ padding: "0 10px" }}>Manual</span>
              </BotonPill>
            </div>
            {form.voltajeManual && (
              <input
                style={{ ...inputStyle(), marginTop: 8 }}
                type="number"
                placeholder="Voltaje del circuito (V)"
                value={form.voltaje}
                onChange={(e) => setForm({ ...form, voltaje: e.target.value })}
              />
            )}
          </Campo>

          <div className="campo-grid-movil" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Campo label="Distancia (m)">
              <input style={inputStyle()} type="number" value={form.distancia} onChange={(e) => setForm({ ...form, distancia: e.target.value })} />
            </Campo>
            <Campo label="Temp. ambiente (°C)">
              <input style={inputStyle()} type="number" value={form.temp} onChange={(e) => setForm({ ...form, temp: e.target.value })} />
            </Campo>
          </div>

          <Campo label="Material del conductor">
            <div style={{ display: "flex", gap: 8 }}>
              {["cobre", "aluminio"].map((m) => (
                <BotonPill key={m} activo={form.material === m} onClick={() => setForm({ ...form, material: m })}>
                  <span style={{ textTransform: "capitalize" }}>{m}</span>
                </BotonPill>
              ))}
            </div>
          </Campo>
          <BotonSiguientePaso onClick={() => setPasoActivo(2)} />
      </div>

      <div className={pasoActivo === 2 ? undefined : "formulario-paso-oculto-movil"}>
          <TituloSeccion primera>Protección y materiales</TituloSeccion>
          {/* Protección del circuito — usuario, 2026-12-11: "en circuito
          aparece dos formularios pequeños... pido que sea uno solo y
          que contenga las protecciones correspondientes de cada
          normativa". Antes eran 2 Campo separados y apilados: "Curva
          de disparo del breaker/PIA" (universal, pero con "PIA" en el
          label) y "Protección contra falla del breaker" (GFCI/AFCI/
          Dual, gateado a NEC/CIEN). Se unifican bajo un solo Campo,
          mismo patrón de sub-etiquetas que "Conductores físicos" más
          abajo — cada normativa muestra solo lo suyo, nunca ambos a la
          vez (hoy NEC/CIEN vs IEC son mutuamente excluyentes acá).
          Curva (B/C/D/K/Z): gateada a IEC — usuario, misma conversación,
          "mantengamos la curva de disparo en la normativa IEC por que
          es un dato reglamentario... en cuanto a NEC/CIEN ocultemos
          esos datos por ahora hasta cuando tengamos la curva (UL) por
          fabricante". Investigado antes de ocultar (no solo "distinto
          rango" como se creía el 2026-12-09): B/C/D/K/Z es clasificación
          IEC (B/C/D de 60898-1, K/Z de 60947-2) — un breaker NEC/CIEN
          normal (UL 489, incluidos GFCI/AFCI/Dual residenciales) NO
          lleva esa letra, publica su propia curva tiempo-corriente del
          fabricante; los pocos productos US dual-listados UL 1077 +
          IEC existen pero son otra familia (riel DIN industrial), no
          los breakers de panel que instala este usuario. La advertencia
          de "curva B + motor" (validarCircuito) queda gateada igual a
          IEC por la misma razón (ver modules/validacion/referencial.ts).
          K/Z: agregadas por pedido explícito del usuario (son
          reglamentarias, solo que de IEC 60947-2 en vez de 60898-1) —
          K para motores/transformadores/cargas muy inductivas, Z para
          electrónica sensible/circuitos de control. Sus multiplicadores
          NO tienen un número único verificado entre fabricantes (a
          diferencia de B/C/D) — quedan documentales, no entran al ✓/✗
          automático de Icc mínima (ver MULTIPLICADOR_DISPARO_MAGNETICO
          en modules/motor/cortocircuito.ts).
          GFCI/AFCI/Dual: es el equivalente NEC/CIEN de lo que en REBT
          ya cubren curvaDisparo + el Tipo del Diferencial (AC/A/F/B),
          sin selector propio — por eso solo aparece bajo esas 2
          familias. GFCI protege falla a tierra (Art. 210.8), AFCI
          protege falla de arco (Art. 210.12), Dual es un breaker
          combinado que hace ambas. Dispara advertencia si algún equipo
          de este circuito cae en un ambiente donde el NEC exige una u
          otra y todavía no está elegida — ver advertenciasGFCI/AFCI en
          useCircuitos.js. */}
      <Campo label="Protección del circuito (opcional)">
        {normativa?.familia === "IEC" && (
          <>
            <div style={{ fontSize: 10.5, color: colores.textDim, marginBottom: 2 }}>
              Curva de disparo del PIA
            </div>
            <select style={inputStyle()} value={form.curvaDisparo || ""} onChange={(e) => setForm({ ...form, curvaDisparo: e.target.value })}>
              <option value="">— Sin elegir —</option>
              <option value="B">B — resistivo/iluminación (3-5×In)</option>
              <option value="C">C — caso general, motores chicos (5-10×In)</option>
              <option value="D">D — motores grandes, transformadores (10-20×In)</option>
              <option value="K">K — motores/transformadores, cargas muy inductivas</option>
              <option value="Z">Z — electrónica sensible, circuitos de control</option>
            </select>
          </>
        )}

        {(normativa?.familia === "NEC" || normativa?.familia === "CIEN") && (
          <>
            <div style={{ fontSize: 10.5, color: colores.textDim, marginBottom: 2 }}>
              Protección contra falla
            </div>
            <select style={inputStyle()} value={form.proteccionFalla || ""} onChange={(e) => setForm({ ...form, proteccionFalla: e.target.value })}>
              <option value="">— Sin elegir —</option>
              <option value="GFCI">GFCI — falla a tierra (Art. 210.8)</option>
              <option value="AFCI">AFCI — falla de arco (Art. 210.12)</option>
              <option value="DUAL">Dual — GFCI + AFCI combinado</option>
            </select>
          </>
        )}
      </Campo>

      {/* Capacidad de interrupción (Icu, kA) del breaker de ESTE
          circuito — usuario, 2026-12-08, hueco de cortocircuito: la
          Icc en el tablero de este circuito ya se calcula sola, pero
          antes no había forma de compararla contra el breaker real
          (solo un recordatorio de texto). Documental, ficha técnica
          del breaker elegido — nunca se fuerza un valor. */}
      <Campo label="Capacidad de interrupción del breaker — Icu (kA, opcional)">
        <input
          style={inputStyle()}
          type="number"
          step="0.1"
          min="0"
          value={form.capacidadInterrupcionKA ?? ""}
          onChange={(e) => setForm({ ...form, capacidadInterrupcionKA: e.target.value })}
          placeholder="Ficha técnica del breaker — ej: 6"
        />
      </Campo>

      {/* Conductores NEUTRO/TIERRA físicos de este circuito — usuario,
          2026-12-10/11 ("lista de materiales"): "Materiales — metros de
          conductor por calibre" sumaba la distancia 1 sola vez, sin
          multiplicar por conductor real. Los de FASE no se piden acá —
          son estructurales según Mono/Bi/Tri (ver cantidadFasesDe), no
          hace falta preguntarlos. Neutro/tierra sí varían según la
          instalación real — sugeridos al crear el circuito, SIEMPRE
          editables, nunca forzados (ver sugerirConductoresRol). */}
      <Campo label="Conductores físicos (para la lista de materiales)">
        <div className="campo-grid-movil" style={{ display: "grid", gridTemplateColumns: "auto 1fr 1fr", gap: 8, alignItems: "flex-end" }}>
          <div style={{ fontSize: 11.5, color: colores.textDim, paddingBottom: 6 }}>
            Fase: <strong style={{ color: colores.textMain }}>{App.motor.cantidadFasesDe(form.fases)}</strong> (según Mono/Bi/Tri)
          </div>
          <div>
            <div style={{ fontSize: 10.5, color: colores.textDim, marginBottom: 2 }}>Neutro</div>
            <input
              style={inputStyle()}
              type="number"
              min="0"
              step="1"
              value={form.conductoresNeutro ?? ""}
              onChange={(e) => setForm({ ...form, conductoresNeutro: e.target.value })}
            />
          </div>
          <div>
            <div style={{ fontSize: 10.5, color: colores.textDim, marginBottom: 2 }}>Tierra</div>
            <input
              style={inputStyle()}
              type="number"
              min="0"
              step="1"
              value={form.conductoresTierra ?? ""}
              onChange={(e) => setForm({ ...form, conductoresTierra: e.target.value })}
            />
          </div>
        </div>
        <div style={{ fontSize: 10.5, color: colores.textDim, marginTop: 4 }}>
          Sugerido al crear el circuito — corregilo si tu instalación real es distinta (ej. un bifásico que sí lleva neutro).
        </div>
      </Campo>
      </div>

      {error && <div style={{ color: colores.error, fontSize: 12, marginBottom: 10 }}>{error}</div>}

      <button
        type="button"
        onClick={guardarComoFrecuente}
        title={`Guarda tipo/fases/voltaje/material/protección (no el nombre, etiqueta ni distancia) en tu lista de circuitos frecuentes`}
        style={{ display: "block", marginBottom: 10, padding: "6px 10px", background: "transparent", color: colores.copper, border: `1px solid ${colores.border}`, borderRadius: 3, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
      >
        ☆ Guardar como circuito frecuente
      </button>

      <div style={{ display: "flex", gap: 8 }}>
        <button
          onClick={onGuardar}
          style={{ flex: 1, padding: "10px 0", background: colores.copper, color: colores.textSobreAcento, border: "none", borderRadius: 3, fontWeight: 700, fontSize: 14, cursor: "pointer" }}
        >
          {editando ? "Guardar cambios" : "+ Crear circuito"}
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
