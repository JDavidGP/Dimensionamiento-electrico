import { colores, fuentes } from "../styles/colores.ts";
import { lineasDisponiblesDeTablero, lineasRequeridas, siguienteSeleccionLineas, type Linea } from "../shared/utils/lineasFases.ts";
import type { Circuito, Equipo } from "../modules/validacion/tipos.ts";
import type { ResultadoCircuito } from "../modules/motor/index.ts";
import type { Tablero } from "../core/services/DataProvider.ts";
import type { Diferencial } from "../modules/diferencial/tipos.ts";
import type { Entrada } from "../modules/validacion/index.ts";
import type { Fases } from "../modules/normativa/tipos.ts";
import type { useCircuitos } from "../hooks/useCircuitos.ts";

type RetornoHook = ReturnType<typeof useCircuitos>;

function redondearMostrar(valor: number): number {
  return Math.round(valor * 10) / 10;
}

// Combina severidad eléctrica ("ok"/error de r) con severidad de
// integridad referencial (entrada de listaIntegridad para este
// circuito) — el peor de los dos gana el color del punto.
function estadoCombinado(r: ResultadoCircuito | undefined, entradaIntegridad: Entrada | undefined): "ok" | "warn" | "error" {
  const rango = { ok: 0, warn: 1, error: 2 };
  const elEctrico: "ok" | "warn" | "error" = !r?.ok ? "error" : r?.advertencias?.length ? "warn" : "ok";
  const integridad: "ok" | "warn" | "error" = entradaIntegridad
    ? entradaIntegridad.estado === "error"
      ? "error"
      : entradaIntegridad.estado === "advertencia"
        ? "warn"
        : "ok"
    : "ok";
  return rango[integridad] > rango[elEctrico] ? integridad : elEctrico;
}

// Asignación de línea(s) (L1/L2/L3) del circuito dentro de su tablero
// — para balance de fases (ver TableroMediator.balanceFasesDeTablero).
// Solo tiene sentido si el tablero tiene más de una línea (bi/tri); un
// tablero mono no tiene nada que elegir, así que el llamador ni
// renderiza esto en ese caso.
interface SelectorLineasCircuitoProps {
  circuito: Circuito;
  tablero: Tablero;
  onAsignarLineas: (circuitoId: string, lineas: unknown) => void;
}

function SelectorLineasCircuito({ circuito, tablero, onAsignarLineas }: SelectorLineasCircuitoProps) {
  const disponibles = lineasDisponiblesDeTablero(tablero.fases as Fases);
  const requeridas = lineasRequeridas(circuito.fases as Fases, disponibles);
  const actuales = (circuito.lineas ?? []) as Linea[];
  const completo = actuales.length === requeridas;

  if (circuito.fases === "tri" && requeridas === disponibles.length) {
    // Trifásico: usa las 3 líneas, no hay elección real — un botón para
    // confirmarlo en vez de 3 clicks que no cambian nada entre sí.
    const yaAsignado = disponibles.every((l) => actuales.includes(l)) && actuales.length === disponibles.length;
    return (
      <div style={{ fontSize: 11.5, color: colores.textDim, display: "flex", alignItems: "center", gap: 8 }}>
        <span>Trifásico — usa las {disponibles.length} líneas del tablero ({disponibles.join(", ")}):</span>
        {yaAsignado ? (
          <span style={{ color: colores.ok, fontWeight: 600 }}>✓ asignado</span>
        ) : (
          <button
            type="button"
            onClick={() => onAsignarLineas(circuito.id, disponibles)}
            style={{ padding: "2px 8px", borderRadius: 3, border: `1px solid ${colores.copper}`, background: "transparent", color: colores.copper, fontSize: 11, cursor: "pointer" }}
          >
            Asignar
          </button>
        )}
      </div>
    );
  }

  return (
    <div style={{ fontSize: 11.5, color: colores.textDim, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
      <span>Línea(s) ({circuito.fases}, requiere {requeridas}):</span>
      {disponibles.map((linea) => {
        const seleccionada = actuales.includes(linea);
        const alcanzoMaximoSinEstaSeleccionada = !seleccionada && actuales.length >= requeridas && requeridas > 1;
        return (
          <button
            key={linea}
            type="button"
            disabled={alcanzoMaximoSinEstaSeleccionada}
            onClick={() => onAsignarLineas(circuito.id, siguienteSeleccionLineas(actuales, linea, requeridas))}
            title={alcanzoMaximoSinEstaSeleccionada ? `Ya hay ${requeridas} línea(s) seleccionada(s) — quitá una antes de agregar ${linea}` : undefined}
            style={{
              padding: "2px 9px",
              borderRadius: 3,
              border: `1px solid ${seleccionada ? colores.copper : colores.border}`,
              background: seleccionada ? colores.copper : "transparent",
              color: seleccionada ? colores.textSobreAcento : alcanzoMaximoSinEstaSeleccionada ? colores.border : colores.textDim,
              fontWeight: 600,
              fontSize: 11,
              cursor: alcanzoMaximoSinEstaSeleccionada ? "not-allowed" : "pointer",
            }}
          >
            {linea}
          </button>
        );
      })}
      <span style={{ color: completo ? colores.ok : colores.warn }}>
        {actuales.length}/{requeridas}
      </span>
    </div>
  );
}

interface TablaResultadosProps {
  circuitos: Circuito[];
  resultados: ResultadoCircuito[];
  equiposDe: (circuitoId: string) => Equipo[];
  circuitoActivoId: string | null;
  onSeleccionarCircuito: (id: string | null) => void;
  onEditarCircuito: (id: string) => void;
  onEliminarCircuito: (id: string) => void;
  onEditarEquipo: (id: string) => void;
  onEliminarEquipo: (id: string) => void;
  tableros?: Tablero[];
  onAsignarTablero?: (circuitoId: string, tableroId: string | null) => void;
  onAsignarLineas?: (circuitoId: string, lineas: unknown) => void;
  diferenciales?: Diferencial[];
  onAsignarDiferencial?: (circuitoId: string, diferencialId: string | null) => void;
  listaIntegridad?: Entrada[];
  desincronizacionRutas?: RetornoHook["desincronizacionRutas"];
  advertenciasGFCI?: RetornoHook["advertenciasGFCI"];
  advertenciasAFCI?: RetornoHook["advertenciasAFCI"];
  avisosCircuitosCocina?: RetornoHook["avisosCircuitosCocina"];
  advertenciasDesvioConmutado?: RetornoHook["advertenciasDesvioConmutado"];
  advertenciasVolumenBano?: RetornoHook["advertenciasVolumenBano"];
  advertenciasDiferencialREBT?: RetornoHook["advertenciasDiferencialREBT"];
}

export default function TablaResultados({
  circuitos,
  resultados,
  equiposDe,
  circuitoActivoId,
  onSeleccionarCircuito,
  onEditarCircuito,
  onEliminarCircuito,
  onEditarEquipo,
  onEliminarEquipo,
  tableros = [],
  onAsignarTablero,
  onAsignarLineas,
  diferenciales = [],
  onAsignarDiferencial,
  listaIntegridad = [],
  desincronizacionRutas = [],
  advertenciasGFCI = [],
  advertenciasAFCI = [],
  avisosCircuitosCocina = { mezclados: [], circuitosDedicados: [], faltanCircuitos: false },
  advertenciasDesvioConmutado = [],
  advertenciasVolumenBano = [],
  advertenciasDiferencialREBT = [],
}: TablaResultadosProps) {
  if (circuitos.length === 0) {
    return (
      <div style={{ background: colores.panel, border: `1px solid ${colores.border}`, borderRadius: 4, padding: 24, textAlign: "center", color: colores.textDim, fontSize: 13 }}>
        Crea tu primer circuito para empezar.
      </div>
    );
  }

  return (
    <div className="circuitos-lista-scroll" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {avisosCircuitosCocina.faltanCircuitos && (
        <div
          style={{ background: colores.panel, border: `1px solid ${colores.warn}`, borderRadius: 4, padding: 10, fontSize: 11.5, color: colores.warn, display: "flex", gap: 8, alignItems: "flex-start", flexShrink: 0 }}
          title="NEC 210.11(C)(1): mínimo 2 circuitos ramales de 20A dedicados a tomacorrientes de cocina/comedor/desayunador/despensa, sin iluminación ni otros tomacorrientes mezclados."
        >
          <span>🍳</span>
          <span>
            Hay tomacorrientes de cocina/comedor ubicados en el Plano, pero menos de 2 circuitos de 20A dedicados exclusivamente a ellos (sin iluminación mezclada) —
            NEC 210.11(C)(1) exige mínimo 2.
          </span>
        </div>
      )}
      {circuitos.map((circuito) => {
        const r = resultados.find((res) => res.id === circuito.id);
        const equipos = equiposDe(circuito.id);
        const activo = circuitoActivoId === circuito.id;
        const entradaIntegridad = listaIntegridad.find((e) => e.tipo === "circuito" && e.id === circuito.id);
        const desincronizacion = desincronizacionRutas.find((d) => d.entidadTipo === "circuito" && d.entidadId === circuito.id);
        const faltaAFCI = advertenciasAFCI.find((a) => a.circuitoId === circuito.id);
        const faltaDiferencial = advertenciasDiferencialREBT.find((a) => a.circuitoId === circuito.id);
        const mezclaCocina = avisosCircuitosCocina.mezclados.find((a) => a.circuitoId === circuito.id);
        const estado = estadoCombinado(r, entradaIntegridad);
        const colorEstado = colores[estado];

        return (
          <div
            key={circuito.id}
            style={{
              background: colores.panel,
              border: `1px solid ${activo ? colores.copper : colores.border}`,
              borderRadius: 4,
              overflow: "hidden",
              // flexShrink:0 a propósito (usuario, 2026-12-03, cajita
              // con scroll para la lista en celular): esta tarjeta vive
              // dentro de un flex-column (.circuitos-lista-scroll) que
              // ahora puede llevar max-height+overflow-y:auto en
              // celular — sin esto, flexbox APLASTA cada tarjeta para
              // que las 20 entren en la cajita en vez de desbordar y
              // dejar scrollear (bug real encontrado al probar con
              // muchos circuitos: las tarjetas quedaban de ~14px de
              // alto, ilegibles).
              flexShrink: 0,
            }}
          >
            {/* Encabezado del circuito */}
            <div
              onClick={() => onSeleccionarCircuito(activo ? null : circuito.id)}
              style={{ padding: "12px 14px", display: "flex", alignItems: "center", gap: 12, cursor: "pointer", background: activo ? colores.copperFondo : "transparent" }}
            >
              <span style={{ color: colores.textDim, fontSize: 11, width: 12, flexShrink: 0, textAlign: "center" }}>{activo ? "▾" : "▸"}</span>
              <div
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: colorEstado,
                  flexShrink: 0,
                }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 14, color: colores.textMain }}>
                  {circuito.nombre || "(sin nombre)"}{" "}
                  <span style={{ fontSize: 11, color: colores.textDim, fontWeight: 400 }}>
                    · {circuito.tipo} · {equipos.length} equipo{equipos.length !== 1 ? "s" : ""}
                  </span>
                </div>
                {r?.ok && (
                  <div style={{ fontFamily: fuentes.mono, fontSize: 12, color: colores.textDim, marginTop: 2 }}>
                    {redondearMostrar(r.potenciaTotal)}W · I={r.corriente.toFixed(2)}A · {r.seccion} {r.unidadSeccion}
                    {r.seccionProteccion != null && <> · PE={r.seccionProteccion} {r.unidadSeccion}</>} · ΔV={r.caidaPct.toFixed(2)}% ·{" "}
                    <span style={{ color: r.breaker ? colores.copper : colores.error, fontWeight: 700 }}>{r.breaker ? `${r.breaker}A` : "sin breaker seguro"}</span>
                  </div>
                )}
                {r && !r.ok && <div style={{ fontSize: 12, color: colores.error, marginTop: 2 }}>{r.error}</div>}
              </div>
              {onAsignarTablero && (
                <select
                  value={circuito.tableroId ?? ""}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => onAsignarTablero(circuito.id, e.target.value || null)}
                  style={{
                    background: colores.bg,
                    border: `1px solid ${colores.border}`,
                    borderRadius: 3,
                    color: circuito.tableroId ? colores.textMain : colores.textDim,
                    fontSize: 11,
                    padding: "4px 6px",
                    maxWidth: 120,
                  }}
                  aria-label={`Tablero de ${circuito.nombre}`}
                >
                  <option value="">— sin tablero —</option>
                  {tableros.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nombre}
                    </option>
                  ))}
                </select>
              )}
              {/* Diferencial (ID, REBT ITC-BT-25) — solo cuando App.jsx lo
                  pasa (gateado a IEC_ES, ver nota ahí): mismo patrón exacto
                  que el select de tablero arriba. */}
              {onAsignarDiferencial && (
                <select
                  value={circuito.diferencialId ?? ""}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => onAsignarDiferencial(circuito.id, e.target.value || null)}
                  style={{
                    background: colores.bg,
                    border: `1px solid ${colores.border}`,
                    borderRadius: 3,
                    color: circuito.diferencialId ? colores.textMain : colores.textDim,
                    fontSize: 11,
                    padding: "4px 6px",
                    maxWidth: 120,
                  }}
                  aria-label={`Diferencial de ${circuito.nombre}`}
                >
                  <option value="">— sin diferencial —</option>
                  {diferenciales.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.nombre}
                    </option>
                  ))}
                </select>
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onEditarCircuito(circuito.id);
                }}
                style={{ background: "none", border: "none", color: colores.textDim, cursor: "pointer", fontSize: 14 }}
                aria-label={`Editar circuito ${circuito.nombre}`}
              >
                ✎
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onEliminarCircuito(circuito.id);
                }}
                style={{ background: "none", border: "none", color: colores.textDim, cursor: "pointer", fontSize: 16 }}
                aria-label={`Eliminar circuito ${circuito.nombre}`}
              >
                ×
              </button>
            </div>

            {/* Detalle: advertencias + equipos, solo si está activo (acordeón) */}
            {activo && (
              <>
                {onAsignarLineas && (() => {
                  const tableroDelCircuito = tableros.find((t) => t.id === circuito.tableroId);
                  if (!tableroDelCircuito || tableroDelCircuito.fases === "mono") return null;
                  return (
                    <div style={{ padding: "0 14px 10px 14px" }}>
                      <SelectorLineasCircuito circuito={circuito} tablero={tableroDelCircuito} onAsignarLineas={onAsignarLineas} />
                    </div>
                  );
                })()}

                {((r?.ok && r.advertencias.length > 0) || (entradaIntegridad && entradaIntegridad.problemas.length > 0) || desincronizacion || faltaAFCI || faltaDiferencial) && (
                  <div style={{ padding: "0 14px 10px 14px" }}>
                    {r?.ok && r.advertencias.map((a: string, i: number) => (
                      <div key={`e${i}`} style={{ color: colores.warn, fontSize: 11.5, display: "flex", gap: 6, alignItems: "flex-start" }}>
                        <span>⚠</span> <span>{a}</span>
                      </div>
                    ))}
                    {entradaIntegridad?.problemas?.map((p, i) => (
                      <div
                        key={`i${i}`}
                        style={{ color: entradaIntegridad.estado === "error" ? colores.error : colores.warn, fontSize: 11.5, display: "flex", gap: 6, alignItems: "flex-start" }}
                        title="Integridad de datos, no cálculo eléctrico"
                      >
                        <span>🗂</span> <span>{p}</span>
                      </div>
                    ))}
                    {desincronizacion && (
                      <div
                        style={{ color: colores.warn, fontSize: 11.5, display: "flex", gap: 6, alignItems: "flex-start" }}
                        title="La ruta trazada en el Plano ya no coincide con este campo — 'Usar esta longitud' en el Plano lo vuelve a sincronizar"
                      >
                        <span>📐</span>{" "}
                        <span>
                          Distancia ({desincronizacion.valorActual.toFixed(2)}m) desincronizada de la ruta "{desincronizacion.rutaNombre}" trazada en el
                          Plano ({desincronizacion.valorEsperado.toFixed(2)}m) — revisá o actualizá con "Usar esta longitud".
                        </span>
                      </div>
                    )}
                    {faltaAFCI && (
                      <div style={{ color: colores.warn, fontSize: 11.5, display: "flex", gap: 6, alignItems: "flex-start" }} title={faltaAFCI.motivo ?? undefined}>
                        <span>⚡</span>{" "}
                        <span>Requiere protección AFCI ({faltaAFCI.motivo}) y no está marcada — elegí "AFCI" o "Dual" en "Protección contra falla del breaker" al editar el circuito.</span>
                      </div>
                    )}
                    {mezclaCocina && (
                      <div style={{ color: colores.warn, fontSize: 11.5, display: "flex", gap: 6, alignItems: "flex-start" }} title="NEC 210.52(B): los circuitos de tomacorrientes de cocina/comedor no pueden llevar salidas de iluminación.">
                        <span>🍳</span>{" "}
                        <span>Mezcla iluminación con un tomacorriente de cocina/comedor en el mismo circuito — NEC 210.52(B) exige que estén separados. Pasá la iluminación a otro circuito.</span>
                      </div>
                    )}
                    {faltaDiferencial && (
                      <div style={{ color: colores.warn, fontSize: 11.5, display: "flex", gap: 6, alignItems: "flex-start" }} title={faltaDiferencial.motivo ?? undefined}>
                        <span>⚡</span>{" "}
                        <span>{faltaDiferencial.motivo} — asignale un Diferencial con el selector de abajo.</span>
                      </div>
                    )}
                  </div>
                )}

                {equipos.length > 0 && (
                  <div style={{ borderTop: `1px solid ${colores.border}` }}>
                    {equipos.map((eq) => {
                      const faltaGFCI = advertenciasGFCI.find((a) => a.equipoId === eq.id);
                      const desvioConmutado = advertenciasDesvioConmutado.find((a) => a.equipoId === eq.id);
                      const volumenBano = advertenciasVolumenBano.find((a) => a.equipoId === eq.id);
                      return (
                        <div
                          key={eq.id}
                          style={{ padding: "8px 14px 8px 30px", display: "flex", alignItems: "center", gap: 10, borderBottom: `1px solid ${colores.border}`, fontSize: 12.5, flexWrap: "wrap" }}
                        >
                          <span style={{ flex: 1, color: colores.textMain, minWidth: 120 }}>{eq.nombre}</span>
                          <span style={{ fontFamily: fuentes.mono, color: colores.textDim }}>
                            {eq.cantidad}× {eq.modoEntrada === "corriente" ? `${eq.valor}A` : `${eq.valor}W`}
                          </span>
                          <span style={{ fontFamily: fuentes.mono, color: colores.textDim, fontSize: 11 }}>cosφ {eq.cosPhi}</span>
                          <button onClick={() => onEditarEquipo(eq.id)} style={{ background: "none", border: "none", color: colores.textDim, cursor: "pointer", fontSize: 13 }} aria-label={`Editar ${eq.nombre}`}>
                            ✎
                          </button>
                          <button onClick={() => onEliminarEquipo(eq.id)} style={{ background: "none", border: "none", color: colores.textDim, cursor: "pointer", fontSize: 15 }} aria-label={`Eliminar ${eq.nombre}`}>
                            ×
                          </button>
                          {faltaGFCI && (
                            <div style={{ width: "100%", color: colores.warn, fontSize: 11, display: "flex", gap: 6, alignItems: "flex-start" }} title={faltaGFCI.motivo ?? undefined}>
                              <span>⚡</span> <span>Requiere protección GFCI ({faltaGFCI.motivo}) y no está marcada — elegí "GFCI" o "Dual" en "Protección contra falla del breaker" al editar el CIRCUITO de este equipo.</span>
                            </div>
                          )}
                          {desvioConmutado && (
                            <div style={{ width: "100%", color: colores.textDim, fontSize: 11, display: "flex", gap: 6, alignItems: "flex-start" }}>
                              <span>↪</span>{" "}
                              <span>Esta luminaria la controla un interruptor conmutado — si el tramo panel→interruptor→luminaria es más largo que panel→luminaria directo, trazá el desvío a mano en el Plano para que la distancia sea correcta.</span>
                            </div>
                          )}
                          {volumenBano && (
                            <div
                              style={{ width: "100%", color: volumenBano.nivel === "error" ? colores.error : colores.warn, fontSize: 11, display: "flex", gap: 6, alignItems: "flex-start" }}
                              title={volumenBano.motivo ?? undefined}
                            >
                              <span>🛁</span>{" "}
                              <span>
                                {volumenBano.nivel === "error"
                                  ? `Prohibido por ITC-BT-27 (${volumenBano.motivo}) — a ${volumenBano.distanciaM.toFixed(2)}m de una fuente de agua, moverlo o alejarlo.`
                                  : `${volumenBano.motivo} — el circuito no tiene un diferencial ≤30mA asignado.`}
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
