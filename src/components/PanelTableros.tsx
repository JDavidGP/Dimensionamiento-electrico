import { useState, type ReactNode, type FormEvent } from "react";
import { colores, fuentes } from "../styles/colores.ts";
import Campo, { inputStyle } from "./Campo.tsx";
import { lineasDisponiblesDeTablero, lineasRequeridas, siguienteSeleccionLineas, type Linea } from "../shared/utils/lineasFases.ts";
import { ApplicationMediator as App } from "../core/ApplicationMediator.ts";
import { TIPOS_INSTALACION } from "../shared/constants/constantes.ts";
import type { Tablero, FuenteEnergia, Transformador } from "../core/services/DataProvider.ts";
import type { Circuito } from "../modules/validacion/tipos.ts";
import type { ResultadoCircuito } from "../modules/motor/index.ts";
import type { Entrada } from "../modules/validacion/index.ts";
import type { Fases } from "../modules/normativa/tipos.ts";
import type { DatosTablero } from "../modules/tablero/tipos.ts";
import type { SimultaneidadREBT } from "../modules/motor/index.ts";
import type { Conmutacion, ModoConmutacion, ResultadoOrigen } from "../modules/origen/index.ts";
import type { TipoInstalacionTuboREBT } from "../modules/motor/canalizacionREBT.ts";
import type { UbicacionEnterradaREBT, SeparacionTubosREBT } from "../modules/motor/instalacionEnterradaREBT.ts";
import type { useCircuitos } from "../hooks/useCircuitos.ts";

type RetornoHook = ReturnType<typeof useCircuitos>;

// "IGA" (Interruptor General Automático) es terminología de la familia
// IEC (REBT/España) — mismo criterio ya usado en bibliotecaComponentes.ts
// para "PIA" vs "Breaker" en el Diagrama unifilar (usuario, 2026-12-06).
// Bajo NEC/CIEN se usa "breaker principal" en su lugar (usuario,
// 2026-12-11: "en tablero cuando utilice normativa NEC no se mencione
// nada referente a IGA") — el campo y su dato son universales (ya
// alimentan la verificación de Icc/Icu para cualquier normativa, ver
// BloqueCortocircuito), esto solo cambia el nombre mostrado.
function etiquetaIGA(familia: string): string {
  return familia === "IEC" ? "IGA" : "breaker principal";
}

const FASES = [
  { valor: "mono", label: "Mono" },
  { valor: "bi", label: "Bi" },
  { valor: "tri", label: "Tri" },
] as const;

// tensionManual es puramente de este formulario (no se guarda en el
// tablero) — decide si, al cambiar las fases del alimentador, la
// tensión se auto-actualiza al estándar de la normativa activa o se
// deja como la dejó el instalador. Mismo criterio que voltajeManual en
// FormularioCircuito.jsx, pero sin persistirlo: al editar un tablero
// existente alcanza con derivarlo comparando su tensión contra los
// valores estándar (ver abrirEdicion).
interface FormTablero {
  nombre: string;
  etiqueta: string;
  funcion: string;
  tensionAlimentacion: string;
  tensionManual: boolean;
  fases: string;
  capacidadKW: string;
  tableroPadreId: string;
  fuenteSecundariaId: string;
  fuenteAuxiliarId: string;
  modoConmutacion: string;
  horarioPrincipalInicio: string;
  horarioPrincipalFin: string;
  longitudAlimentador: string;
  materialAlimentador: string;
  notas: string;
  llevaDPS: boolean;
  claseDPS: string;
  corrienteDescargaDPSKa: string;
  polosIGA: string;
  capacidadInterrupcionIGAKA: string;
}

const FORM_VACIO: FormTablero = {
  nombre: "",
  // Sistema de etiquetado (ver modules/etiquetado/index.js) — código
  // corto (ej. "TD1", autosugerido al abrir "+ Nuevo tablero", ver
  // abrirCreacion más abajo) y función, descriptivos, distintos de
  // `notas` (memo libre de la fuente de energía).
  etiqueta: "",
  funcion: "",
  tensionAlimentacion: "",
  tensionManual: false,
  fases: "mono",
  capacidadKW: "",
  tableroPadreId: "", // "" = acometida/poste (sin padre); puede ser otro tablero o una fuente de energía
  // Fuente de energía SECUNDARIA/AUXILIAR (rol) — "" = Ninguna,
  // "acometida" = red eléctrica local, o el id de una fuente de
  // energía (Batería/Generador) ya creada. Pedido explícito del
  // usuario: que los 3 roles (principal/secundaria/auxiliar) se elijan
  // juntos, acá en el mismo formulario, en vez de que secundaria/
  // auxiliar solo se pudieran configurar DESPUÉS de crear el tablero
  // (como vivía antes en BloqueConmutacion, separado). El rol PRINCIPAL
  // sigue siendo tableroPadreId — sin cambios, es lo único que usan los
  // cálculos (ver modules/origen/conmutacion.js para por qué
  // secundaria/auxiliar siguen siendo puramente documentales).
  fuenteSecundariaId: "",
  fuenteAuxiliarId: "",
  modoConmutacion: App.origen.MODOS_CONMUTACION.FALLA_AUTOMATICA,
  horarioPrincipalInicio: "",
  horarioPrincipalFin: "",
  longitudAlimentador: "",
  materialAlimentador: "cobre",
  notas: "",
  llevaDPS: false,
  claseDPS: "",
  corrienteDescargaDPSKa: "",
  polosIGA: "",
  capacidadInterrupcionIGAKA: "",
};

// Mini-formulario inline para crear un Transformador — solo los campos
// mínimos para darle identidad como origen (nombre + fases + tensiones
// para que calcularCorrientesNominales pueda calcular algo si hace
// falta más adelante); capacidadKVA/conexiones/%Z quedan sin UI
// todavía, "nos hace falta datos para desarrollar ese apartado"
// (usuario, 2026-11-19) — se completan directo en el archivo JSON por
// ahora si hace falta, igual criterio que varios campos "sin UI
// todavía" ya documentados en el resto de la app.
interface FormTransformadorInline {
  nombre: string;
  fases: string;
  tensionPrimariaV: string;
  tensionSecundariaV: string;
}

const FORM_TRANSFORMADOR_VACIO: FormTransformadorInline = { nombre: "", fases: "tri", tensionPrimariaV: "", tensionSecundariaV: "" };

// Exportadas para que PanelFuentesEnergia.jsx (lista propia de fuentes
// de energía, con su CRUD completo) use las mismas etiquetas — nunca
// un segundo mapeo que se pueda desincronizar del de acá.
export const TIPOS_FUENTE_UI = [
  { valor: "red_local", label: "Red local" },
  { valor: "bateria", label: "Batería" },
  { valor: "generador", label: "Generador" },
];

interface BotonPillProps {
  activo: boolean;
  onClick: () => void;
  children: ReactNode;
  flex?: number | string;
}

export function BotonPill({ activo, onClick, children, flex = 1 }: BotonPillProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        flex,
        padding: "7px 0",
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

// Agrupación visual del formulario de Tablero (usuario, 2026-12-20:
// "formularios de tablero y circuito... más elegante") — mismo
// criterio que TituloSeccion en FormularioCircuito.tsx (duplicada acá
// a propósito, mismo patrón que BotonPill: componentes chicos de
// presentación locales a cada archivo, sin import cruzado). Puramente
// visual: ningún campo cambia de orden, nombre ni comportamiento.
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

// Burbujas/botón "Siguiente" del formulario de Tablero — mismo criterio
// que BurbujasPaso/BotonSiguientePaso en FormularioCircuito.tsx/
// FormularioEquipo.tsx (duplicadas acá a propósito, mismo patrón que
// BotonPill/TituloSeccion), pero con pasoActivo como id de TEXTO en vez
// de índice numérico: acá la lista de pasos varía según la normativa
// (el paso "Protección (DPS)" solo existe bajo IEC_ES), así que la
// posición de un paso no es estable — se identifica por id.
interface PasoTablero {
  id: string;
  label: string;
}

function BurbujasPaso({ pasos, pasoActivo, onCambiar }: { pasos: readonly PasoTablero[]; pasoActivo: string; onCambiar: (id: string) => void }) {
  return (
    <div className="formulario-paso-controles-movil" style={{ gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
      {pasos.map((paso, i) => (
        <button
          key={paso.id}
          type="button"
          onClick={() => onCambiar(paso.id)}
          style={{
            padding: "5px 10px",
            borderRadius: 999,
            border: `1px solid ${paso.id === pasoActivo ? colores.copper : colores.border}`,
            background: paso.id === pasoActivo ? colores.copper : "transparent",
            color: paso.id === pasoActivo ? colores.textSobreAcento : colores.textDim,
            fontWeight: 600,
            fontSize: 11.5,
            cursor: "pointer",
          }}
        >
          {i + 1}. {paso.label}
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

// Bloque de resultado del alimentador (tramo troncal) de un tablero,
// tal como lo devuelve TableroMediator.calcularAlimentador. Cubre los
// tres estados posibles: pendiente (falta dato), error (no hay calibre
// que cumpla) y ok (dimensionado).
function BloqueAlimentador({ resultado, familia }: { resultado: ReturnType<typeof App.tablero.calcularAlimentadorAgregado> | undefined; familia: string }) {
  if (!resultado) return null;

  if (!resultado.ok) {
    if (resultado.pendiente) {
      return (
        <div style={{ fontSize: 11.5, color: colores.textDim, lineHeight: 1.4 }}>
          Alimentador pendiente: {resultado.motivo}
        </div>
      );
    }
    return (
      <div style={{ fontSize: 11.5, color: colores.error, lineHeight: 1.4 }}>
        ⚠ {resultado.error}
      </div>
    );
  }

  return (
    <div style={{ fontFamily: fuentes.mono, fontSize: 11.5, color: colores.textMain, lineHeight: 1.6 }}>
      <div>
        Calibre: <strong>{resultado.seccion} {resultado.unidadSeccion}</strong> ({resultado.areaMm2.toFixed(2)} mm²) · {familia === "IEC" ? "Breaker (IGA)" : "Breaker principal"}: <strong>{resultado.breaker}A</strong>
      </div>
      <div style={{ color: colores.textDim }}>
        {resultado.corrienteDiseno.toFixed(2)}A diseño · caída {resultado.caidaPct.toFixed(2)}% · {resultado.cantidadCircuitos} circuito(s) agregados
      </div>
      {resultado.advertencias?.map((a, i) => (
        <div key={i} style={{ color: colores.warn }}>⚠ {a}</div>
      ))}
    </div>
  );
}

// Cortocircuito en los bornes de un tablero (TableroMediator.cortocircuitoDesdeTablero)
// — usuario, 2026-11-21, documento "tabla completa X/R aceite/seco":
// solo APLICA cuando la cadena ascendente de este tablero termina en
// un transformador propio (el único origen con impedancia de fuente
// conocida hoy) — para cualquier otro origen (acometida, batería,
// generador) no se inventa un dato, el bloque simplemente no aparece.
//
// Verificación automática de Icu (usuario, 2026-12-08, hueco
// encontrado en la auditoría de cortocircuito): antes la Icc se
// calculaba pero nunca se comparaba contra nada real — el aviso solo
// le pedía al instalador que lo verificara a mano. Ahora, si el IGA
// y/o los circuitos de este tablero ya tienen su Icu cargado
// (Tablero.capacidadInterrupcionIGAKA / Circuito.capacidadInterrupcionKA),
// App.motor.verificarCapacidadInterrupcion hace la comparación real —
// misma Icc de este tablero para el IGA y para CADA circuito que
// cuelga de su barra (todos ven la misma falla). Sin el dato cargado,
// no se inventa nada: se avisa (tono neutro, no es un error) que falta
// para poder verificar.
function BloqueCortocircuito({
  resultado,
  tablero,
  circuitosDelTablero,
  tableros,
  circuitos,
  resultados,
  normativaId,
  fuentesEnergia,
  transformadores,
}: {
  resultado: ReturnType<typeof App.tablero.cortocircuitoDesdeTablero> | undefined;
  tablero: Tablero;
  circuitosDelTablero: Circuito[];
  tableros: Tablero[];
  circuitos: Circuito[];
  resultados: ResultadoCircuito[];
  normativaId: string;
  fuentesEnergia: FuenteEnergia[];
  transformadores: Transformador[];
}) {
  if (!resultado || !resultado.aplica) return null;

  if (!resultado.ok) {
    return (
      <div style={{ fontSize: 11.5, color: colores.textDim, lineHeight: 1.4 }}>
        Cortocircuito (transformador propio) pendiente: {resultado.motivo}
      </div>
    );
  }

  const etiqueta = etiquetaIGA(App.normativa.obtener(normativaId).familia);
  const igaIcuKA = tablero.capacidadInterrupcionIGAKA;
  const chequeoIGA = igaIcuKA !== "" && igaIcuKA != null ? App.motor.verificarCapacidadInterrupcion(resultado.iccA, Number(igaIcuKA)) : null;

  const chequeosCircuitos = circuitosDelTablero
    .map((c) => (c.capacidadInterrupcionKA !== "" && c.capacidadInterrupcionKA != null ? { nombre: c.nombre, ...App.motor.verificarCapacidadInterrupcion(resultado.iccA, Number(c.capacidadInterrupcionKA)) } : null))
    .filter((x): x is { nombre: string; cumple: boolean; iccA: number; capacidadA: number; margen: number } => x !== null);
  const circuitosEnRiesgo = chequeosCircuitos.filter((c) => !c.cumple);
  const circuitosSinIcu = circuitosDelTablero.length - chequeosCircuitos.length;

  // Icc MÍNIMA (BACKLOG item 13, hallazgo 2 — resuelto 2026-12-09): a
  // diferencia de arriba (Icc en la BARRA, caso máximo, vs. Icu del
  // breaker), esto encadena la impedancia PROPIA de cada circuito hasta
  // su extremo más lejano (caso mínimo, c≈0.95) y compara contra el
  // disparo magnético garantizado de su curva declarada (B/C/D).
  const chequeosDisparoMinimo = circuitosDelTablero
    .map((c) => {
      const r = App.tablero.iccMinimaCircuito(c.id, { tableros, circuitos, resultados, normativaId, fuentesEnergia, transformadores });
      return r.aplica && r.ok ? { nombre: c.nombre, ...r } : null;
    })
    .filter((x): x is { nombre: string | undefined; aplica: true; ok: true; iccMinA: number; breakerA: number | null; curvaDisparo: "B" | "C" | "D" | "K" | "Z" | ""; corrienteDisparoRequeridaA: number | null; cumple: boolean | null; cantidadTramos: number } => x !== null);
  const circuitosConCurvaInsuficiente = chequeosDisparoMinimo.filter((c) => c.cumple === false);
  const circuitosSinCurvaDisparo = chequeosDisparoMinimo.filter((c) => c.cumple === null).length;

  return (
    <div style={{ fontSize: 11.5, color: colores.textMain, lineHeight: 1.4 }}>
      Icc en este tablero (vía transformador propio): <strong>{(resultado.iccA / 1000).toFixed(1)} kA</strong>
      {resultado.xrDisponible === false && (
        <div style={{ color: colores.warn }}>
          ⚠ Sin X/R de placa del transformador (falta tipo de refrigeración y/o capacidad fuera de la tabla citada) — este valor usa un
          reparto R/X simplificado, menos preciso que con X/R real.
        </div>
      )}

      {chequeoIGA ? (
        <div style={{ color: chequeoIGA.cumple ? colores.textDim : colores.error, marginTop: 4 }}>
          {chequeoIGA.cumple ? "✓" : "✗"} {etiqueta} (Icu {igaIcuKA} kA){chequeoIGA.cumple ? " cumple" : " NO alcanza la Icc de este tablero — subí de Icu o reducí la Icc aguas arriba"}.
        </div>
      ) : (
        <div style={{ color: colores.textDim, marginTop: 4 }}>⚠ Falta la Icu del {etiqueta} para verificar automáticamente — cargala en "Capacidad de interrupción del {etiqueta}".</div>
      )}

      {circuitosEnRiesgo.length > 0 && (
        <div style={{ color: colores.error, marginTop: 4 }}>
          ✗ {circuitosEnRiesgo.length} circuito{circuitosEnRiesgo.length !== 1 ? "s" : ""} con Icu insuficiente para esta Icc: {circuitosEnRiesgo.map((c) => c.nombre).join(", ")}.
        </div>
      )}
      {circuitosSinIcu > 0 && (
        <div style={{ color: colores.textDim, marginTop: 4 }}>
          {circuitosSinIcu} circuito{circuitosSinIcu !== 1 ? "s" : ""} de este tablero sin Icu cargado todavía — no se puede verificar automáticamente.
        </div>
      )}

      {circuitosConCurvaInsuficiente.length > 0 && (
        <div style={{ color: colores.error, marginTop: 4 }}>
          ✗ {circuitosConCurvaInsuficiente.length} circuito{circuitosConCurvaInsuficiente.length !== 1 ? "s" : ""} con Icc mínima insuficiente para el disparo magnético garantizado de su curva (al final del circuito, una falla franca podría NO disparar instantáneo — solo el térmico, mucho más lento): {circuitosConCurvaInsuficiente.map((c) => c.nombre).join(", ")}.
        </div>
      )}
      {circuitosSinCurvaDisparo > 0 && (
        <div style={{ color: colores.textDim, marginTop: 4 }}>
          {circuitosSinCurvaDisparo} circuito{circuitosSinCurvaDisparo !== 1 ? "s" : ""} de este tablero sin curva de disparo con multiplicador verificado (B/C/D) — no se puede verificar su Icc mínima automáticamente.
        </div>
      )}
    </div>
  );
}

// Asignación de línea(s) del alimentador de un SUBtablero respecto a
// las líneas de su tablero PADRE (mismo concepto que circuito.lineas,
// un nivel más arriba) — para que balance de fases pueda agregar la
// demanda de este subtablero hacia el padre por la línea correcta.
// Solo se renderiza si hay padre y el padre tiene más de una línea.
interface SelectorLineasAlimentadorProps {
  tablero: Tablero;
  padre: Tablero;
  onEditarTablero: (id: string, cambios: DatosTablero) => void;
}

function SelectorLineasAlimentador({ tablero, padre, onEditarTablero }: SelectorLineasAlimentadorProps) {
  const disponibles = lineasDisponiblesDeTablero(padre.fases as Fases);
  const requeridas = lineasRequeridas(tablero.fases as Fases, disponibles);
  const actuales = (tablero.lineasAlimentador ?? []) as Linea[];
  const completo = actuales.length === requeridas;

  function asignar(nuevas: Linea[]): void {
    onEditarTablero(tablero.id, { lineasAlimentador: nuevas });
  }

  if (tablero.fases === "tri" && requeridas === disponibles.length) {
    const yaAsignado = actuales.length === disponibles.length && disponibles.every((l) => actuales.includes(l));
    return (
      <div style={{ fontSize: 11.5, color: colores.textDim, display: "flex", alignItems: "center", gap: 8 }}>
        <span>Alimentador trifásico — usa las {disponibles.length} líneas de "{padre.nombre}" ({disponibles.join(", ")}):</span>
        {yaAsignado ? (
          <span style={{ color: colores.ok, fontWeight: 600 }}>✓ asignado</span>
        ) : (
          <button
            type="button"
            onClick={() => asignar(disponibles)}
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
      <span>Línea(s) del alimentador en "{padre.nombre}" (requiere {requeridas}):</span>
      {disponibles.map((linea) => {
        const seleccionada = actuales.includes(linea);
        const alcanzoMaximoSinEstaSeleccionada = !seleccionada && actuales.length >= requeridas && requeridas > 1;
        return (
          <button
            key={linea}
            type="button"
            disabled={alcanzoMaximoSinEstaSeleccionada}
            onClick={() => asignar(siguienteSeleccionLineas(actuales, linea, requeridas))}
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

// Severidad visual del % de desbalance: verde hasta el 70% del umbral,
// ámbar entre ese 70% y el umbral (se acerca al límite sin haberlo
// cruzado todavía), rojo al superarlo. Es una gradación de UI, no una
// cifra normativa — el único corte que sí tiene fuente es `excede`
// (porcentajeDesbalance > limitePct, ver balanceFases.js).
function colorSeveridadBalance(pct: number, limite: number): string {
  if (pct > limite) return colores.error;
  if (pct > limite * 0.7) return colores.warn;
  return colores.ok;
}

// Balance de fases de un tablero (TableroMediator.balanceFasesDeTablero),
// con detalle visual por color: barra por línea (ancho = corriente,
// color = severidad) y, si excede el umbral, una sugerencia de qué
// mover para mejorar el balance — nunca se aplica solo, es información
// para que el instalador decida.
const MODOS_CONMUTACION_UI = [
  { valor: "falla_automatica", label: "Automática ante falla" },
  { valor: "horario", label: "Por horario" },
  { valor: "manual", label: "Manual" },
];

function nombreOrigenConmutacion(id: string | null | undefined, fuentesEnergia: FuenteEnergia[]): string {
  if (!id) return "— Ninguna —";
  if (id === "acometida") return "Red eléctrica local";
  return fuentesEnergia.find((f) => f.id === id)?.nombre ?? "(fuente eliminada)";
}

// Etiqueta legible de la fuente de energía PRINCIPAL de un tablero —
// compartida entre "Alimenta desde:" (vista colapsada) y
// BloqueConmutacion (que ya no tiene su propio selector de "principal":
// ver la nota ahí sobre por qué se eliminó, para que no quede
// desincronizado de este mismo valor).
function etiquetaFuentePrincipal(padre: Tablero | null, padreFuente: FuenteEnergia | null, padreTransformador: Transformador | null): string {
  if (padre) return padre.nombre;
  if (padreFuente) {
    return `${padreFuente.nombre} (${TIPOS_FUENTE_UI.find((ti) => ti.valor === padreFuente.tipo)?.label})`;
  }
  if (padreTransformador) {
    return `${padreTransformador.nombre} (Transformador${padreTransformador.tensionPrimariaV && padreTransformador.tensionSecundariaV ? ` · ${padreTransformador.tensionPrimariaV}V→${padreTransformador.tensionSecundariaV}V` : ""})`;
  }
  return "Red eléctrica local (acometida / poste)";
}

// Distancia/material EFECTIVOS que usa el alimentador de este tablero
// — los propios si los declaró, si no los de la fuente de origen como
// respaldo (ver conRespaldoDeFuente en TableroMediator.js; acá solo se
// refleja en texto lo mismo que el motor ya está usando, no se
// recalcula nada).
function etiquetaDistanciaAlimentador(t: Tablero, padreFuente: FuenteEnergia | null): string | null {
  if (t.longitudAlimentador > 0) return `${t.longitudAlimentador}m de ${t.materialAlimentador}`;
  if (padreFuente && padreFuente.distanciaM !== "" && padreFuente.distanciaM > 0) {
    return `${padreFuente.distanciaM}m de ${padreFuente.materialConductor} (de la fuente)`;
  }
  return null;
}

// Fuentes de energía secundaria/auxiliar de un tablero — pedido
// explícito del usuario, confirmando las 3 opciones: red eléctrica
// local (acometida), autoconsumo con batería y auxiliar del generador.
// La fuente PRINCIPAL ya NO se elige acá: se deriva siempre de
// `tablero.tableroPadreId` (el selector "Fuente de energía" de arriba,
// en el formulario) — antes este bloque tenía su PROPIO selector de
// "Fuente principal" en `conmutacion.fuentePrincipalId`, independiente
// del de arriba, y podían desincronizarse (el usuario elegía una
// fuente distinta en cada lado sin darse cuenta). Se guarda siempre en
// sincro con tableroPadreId para que la memoria del proyecto no
// contradiga al resto de los cálculos. Puramente DOCUMENTAL en cuanto
// a secundaria/auxiliar (ver modules/origen/conmutacion.js): no
// recalcula nada, solo registra el esquema esperado en la memoria del
// proyecto. Mismo patrón de edición inline que SelectorLineasAlimentador:
// estado local propio, se guarda en el tablero recién al confirmar.
// Resumen de SOLO LECTURA de las fuentes de energía de un tablero
// (principal/secundaria/auxiliar) — pedido explícito del usuario:
// "colocar la opción de roles primero" — los 3 roles se eligen JUNTOS
// en el formulario del tablero (FORM_VACIO: tableroPadreId = principal,
// fuenteSecundariaId, fuenteAuxiliarId, modoConmutacion), no acá. Este
// bloque antes TENÍA su propio mini-formulario inline con guardar/
// cancelar — se quitó porque dejaba dos lugares distintos para elegir
// la fuente principal (acá y en el selector de arriba) que se podían
// desincronizar. "✎ Editar" abre el mismo formulario que el lápiz de
// la fila del tablero (abrirEdicion), un solo punto de edición.
interface ResumenFuentesEnergiaProps {
  tablero: Tablero;
  fuentesEnergia: FuenteEnergia[];
  nombreFuentePrincipal: string;
  onEditar: () => void;
}

function ResumenFuentesEnergia({ tablero, fuentesEnergia, nombreFuentePrincipal, onEditar }: ResumenFuentesEnergiaProps) {
  // Declarado como Record<string,unknown>|null en modules/tablero/tipos.ts
  // — la forma real es Conmutacion (modules/origen/tipos.ts), normalizada
  // por normalizarConmutacion antes de guardarse.
  const conf = tablero.conmutacion as unknown as Conmutacion | null;
  if (!conf?.activa) return null;

  return (
    <div>
      <div style={{ fontSize: 10.5, color: colores.textDim, textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 4 }}>
        Fuentes de energía
      </div>
      <div style={{ fontSize: 11.5, color: colores.textMain, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <span>
          {MODOS_CONMUTACION_UI.find((m) => m.valor === conf.modo)?.label} —{" "}
          <strong>{nombreFuentePrincipal}</strong> (principal)
          {conf.fuenteSecundariaId && (
            <>
              {" ⇄ "}
              <strong>{nombreOrigenConmutacion(conf.fuenteSecundariaId, fuentesEnergia)}</strong> (secundaria)
            </>
          )}
          {conf.fuenteAuxiliarId && (
            <>
              {" + "}
              <strong>{nombreOrigenConmutacion(conf.fuenteAuxiliarId, fuentesEnergia)}</strong> (auxiliar)
            </>
          )}
          {conf.modo === "horario" && conf.horarioPrincipalInicio && conf.horarioPrincipalFin && (
            <span style={{ color: colores.textDim }}>
              {" "}
              · principal {conf.horarioPrincipalInicio}–{conf.horarioPrincipalFin}
            </span>
          )}
        </span>
        <button type="button" onClick={onEditar} style={{ background: "none", border: "none", color: colores.copper, fontSize: 11, fontWeight: 700, cursor: "pointer", padding: 0 }}>
          ✎ Editar
        </button>
      </div>
    </div>
  );
}

const GRADOS_ELECTRIFICACION_UI = [
  { valor: "basica", label: "Básica (5750W)" },
  { valor: "elevada", label: "Elevada (9200W)" },
] as const;

// ITC-BT-15 apdo.3.b — usuario, 2026-11-21, documento "ITC-BT-15":
// determina el límite de caída de tensión de la derivación individual
// (ver limiteCaidaTensionDI_REBT en modules/motor/simultaneidadREBT.ts),
// que a su vez habilita la compensación ITC-BT-19 §2.2.2 contra el
// límite de instalación interior. Opcional — sin elegirlo, la
// compensación simplemente no se aplica (se sigue con el límite de
// instalación interior solo, como hasta ahora).
const ESQUEMAS_CONTADORES_UI = [
  { valor: "concentrados_mas_de_un_lugar", label: "Concentrados en más de un lugar (0,5%)" },
  { valor: "totalmente_concentrados", label: "Totalmente concentrados (1%)" },
] as const;

/**
 * Edificio de viviendas REBT ITC-BT-10 (usuario, 2026-11-19): este
 * tablero es "la gestión de la conexión del edificio" — sus hijos
 * directos se tratan como viviendas (cada una sigue "gestionándose" a
 * sí misma con sus propios circuitos, sin cambios). Mismo patrón de
 * bloque que BloqueConmutacion. El cálculo real vive en
 * TableroMediator.calcularAlimentadorAgregado — ver
 * modules/motor/simultaneidadREBT.js para la Tabla 1 verificada contra
 * el texto oficial.
 */
interface BloqueSimultaneidadREBTProps {
  tablero: Tablero;
  alimentador: ReturnType<typeof App.tablero.calcularAlimentadorAgregado> | undefined;
  onEditarTablero: (id: string, cambios: DatosTablero) => void;
}

const FORM_VACIO_SIMULTANEIDAD: SimultaneidadREBT = { activa: false, gradoPorDefecto: "basica", esquemaContadores: "" };

function BloqueSimultaneidadREBT({ tablero, alimentador, onEditarTablero }: BloqueSimultaneidadREBTProps) {
  const [editando, setEditando] = useState(false);
  // Declarado como Record<string,unknown>|null en modules/tablero/tipos.ts
  // (dominio genérico) — la forma real es SimultaneidadREBT, normalizada
  // por normalizarSimultaneidadREBT antes de guardarse (ver motor/simultaneidadREBT.ts).
  const conf = tablero.simultaneidadREBT as unknown as SimultaneidadREBT | null;
  const [form, setForm] = useState<SimultaneidadREBT>(() => conf ?? FORM_VACIO_SIMULTANEIDAD);

  function abrirEdicion(): void {
    setForm(conf ?? FORM_VACIO_SIMULTANEIDAD);
    setEditando(true);
  }

  function guardar(): void {
    onEditarTablero(tablero.id, { simultaneidadREBT: { ...form, activa: true } });
    setEditando(false);
  }

  function desactivar(): void {
    onEditarTablero(tablero.id, { simultaneidadREBT: { ...form, activa: false } });
    setEditando(false);
  }

  const titulo = (
    <div style={{ fontSize: 10.5, color: colores.textDim, textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 4 }}>
      Simultaneidad REBT (ITC-BT-10)
    </div>
  );

  const detalleSimultaneidad = alimentador?.ok ? alimentador.simultaneidadREBT : null;
  const detalle = detalleSimultaneidad?.ok ? detalleSimultaneidad : null;

  if (!editando) {
    return (
      <div>
        {titulo}
        {conf?.activa ? (
          <div style={{ fontSize: 11.5, color: colores.textMain, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span>
              Edificio de viviendas — grado por defecto <strong>{GRADOS_ELECTRIFICACION_UI.find((g) => g.valor === conf.gradoPorDefecto)?.label}</strong>
              {detalle && (
                <span style={{ color: colores.textDim }}>
                  {" "}
                  · {detalle.n} vivienda{detalle.n !== 1 ? "s" : ""} · coeficiente {detalle.coeficiente} · carga {(detalle.cargaW / 1000).toFixed(2)}kW
                </span>
              )}
              {conf.esquemaContadores ? (
                <span style={{ color: colores.textDim }}> · DI (ITC-BT-15): {ESQUEMAS_CONTADORES_UI.find((e) => e.valor === conf.esquemaContadores)?.label}</span>
              ) : (
                <span style={{ color: colores.textDim }}> · sin esquema de contadores (sin compensación ITC-BT-19 con la instalación interior)</span>
              )}
            </span>
            <button type="button" onClick={abrirEdicion} style={{ background: "none", border: "none", color: colores.copper, fontSize: 11, fontWeight: 700, cursor: "pointer", padding: 0 }}>
              ✎ Editar
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={abrirEdicion}
            style={{ background: "none", border: "none", color: colores.copper, fontSize: 11, fontWeight: 700, cursor: "pointer", padding: 0 }}
          >
            + Activar simultaneidad de viviendas (edificio REBT)
          </button>
        )}
      </div>
    );
  }

  return (
    <div style={{ border: `1px solid ${colores.border}`, borderRadius: 4, padding: 10 }}>
      {titulo}
      <div style={{ fontSize: 10.5, color: colores.textDim, lineHeight: 1.4, marginBottom: 8 }}>
        Trata los tableros HIJOS directos de este tablero como viviendas de un mismo edificio (ITC-BT-10 §3.1): la
        demanda se calcula con la media de la potencia prevista de cada vivienda × el coeficiente de simultaneidad
        según su número, en vez de sumarlas al 100%.
      </div>
      <div style={{ fontSize: 10, color: colores.textDim, marginBottom: 4 }}>
        Grado de electrificación por defecto (para una vivienda que todavía no tiene circuitos propios):
      </div>
      <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
        {GRADOS_ELECTRIFICACION_UI.map((g) => (
          <BotonPill key={g.valor} activo={form.gradoPorDefecto === g.valor} onClick={() => setForm({ ...form, gradoPorDefecto: g.valor })}>
            {g.label}
          </BotonPill>
        ))}
      </div>
      <div style={{ fontSize: 10, color: colores.textDim, marginBottom: 4 }}>
        Esquema de contadores (ITC-BT-15, opcional — habilita la compensación de caída de tensión con la instalación interior de ITC-BT-19 §2.2.2):
      </div>
      <div style={{ display: "flex", gap: 6, marginBottom: 8, flexWrap: "wrap" }}>
        {ESQUEMAS_CONTADORES_UI.map((e) => (
          <BotonPill
            key={e.valor}
            activo={form.esquemaContadores === e.valor}
            onClick={() => setForm({ ...form, esquemaContadores: e.valor === form.esquemaContadores ? "" : e.valor })}
          >
            {e.label}
          </BotonPill>
        ))}
      </div>
      <div style={{ display: "flex", gap: 6 }}>
        <button
          type="button"
          onClick={guardar}
          style={{ flex: 1, padding: "6px 0", borderRadius: 3, border: "none", background: colores.copper, color: colores.textSobreAcento, fontWeight: 700, fontSize: 11.5, cursor: "pointer" }}
        >
          Guardar
        </button>
        {conf?.activa && (
          <button
            type="button"
            onClick={desactivar}
            style={{ padding: "6px 10px", background: "transparent", color: colores.error, border: `1px solid ${colores.border}`, borderRadius: 3, fontSize: 11.5, cursor: "pointer" }}
          >
            Desactivar
          </button>
        )}
        <button
          type="button"
          onClick={() => setEditando(false)}
          style={{ padding: "6px 10px", background: "transparent", color: colores.textDim, border: `1px solid ${colores.border}`, borderRadius: 3, fontSize: 11.5, cursor: "pointer" }}
        >
          Cancelar
        </button>
      </div>
    </div>
  );
}

/** Grado de electrificación de ESTE tablero cuando actúa como vivienda bajo el modo REBT de su padre — solo visible en ese caso. */
function SelectorGradoVivienda({ tablero, onEditarTablero }: { tablero: Tablero; onEditarTablero: (id: string, cambios: DatosTablero) => void }) {
  return (
    <div style={{ fontSize: 11, color: colores.textDim, display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
      <span>Grado de electrificación de esta vivienda (si todavía no tiene circuitos propios):</span>
      {GRADOS_ELECTRIFICACION_UI.map((g) => (
        <BotonPill key={g.valor} flex="0 0 auto" activo={tablero.gradoElectrificacion === g.valor} onClick={() => onEditarTablero(tablero.id, { gradoElectrificacion: g.valor })}>
          <span style={{ padding: "0 8px" }}>{g.label}</span>
        </BotonPill>
      ))}
      <BotonPill flex="0 0 auto" activo={!tablero.gradoElectrificacion} onClick={() => onEditarTablero(tablero.id, { gradoElectrificacion: null })}>
        <span style={{ padding: "0 8px" }}>Según el edificio</span>
      </BotonPill>
    </div>
  );
}

function BloqueBalanceFases({ balance }: { balance: ReturnType<typeof App.tablero.balanceFasesDeTablero> | undefined }) {
  if (!balance || !balance.aplica) return null;

  if (!balance.ok) {
    return (
      <div style={{ fontSize: 11.5, color: colores.textDim, lineHeight: 1.4 }}>
        Balance de fases pendiente: {balance.motivo}
      </div>
    );
  }

  const { porLinea, porcentajeDesbalance, limitePct, excede, advertencias, contribuyentesPorLinea } = balance;
  const color = colorSeveridadBalance(porcentajeDesbalance, limitePct);
  const entradas = Object.entries(porLinea);
  const maxValor = Math.max(...entradas.map(([, v]) => v));
  const [lineaMax] = entradas.reduce((a, b) => (b[1] > a[1] ? b : a));
  const [lineaMin] = entradas.reduce((a, b) => (b[1] < a[1] ? b : a));

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
        <div style={{ width: 8, height: 8, borderRadius: "50%", background: color, flexShrink: 0 }} />
        <span style={{ fontSize: 10.5, color: colores.textDim, textTransform: "uppercase", letterSpacing: "0.04em" }}>
          Balance de fases
        </span>
        <span style={{ fontFamily: fuentes.mono, fontSize: 12, color, fontWeight: 700 }}>
          {porcentajeDesbalance.toFixed(1)}%
        </span>
        <span style={{ fontSize: 10.5, color: colores.textDim }}>(umbral {limitePct}%)</span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 3, marginBottom: 6 }}>
        {entradas.map(([linea, valor]) => {
          const barColor = linea === lineaMax ? color : linea === lineaMin ? colores.textDim : colores.copper;
          const ancho = maxValor > 0 ? (valor / maxValor) * 100 : 0;
          return (
            <div key={linea} style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ width: 20, fontFamily: fuentes.mono, fontSize: 10.5, color: colores.textDim }}>{linea}</span>
              <div style={{ flex: 1, height: 7, background: colores.bg, borderRadius: 2, overflow: "hidden" }}>
                <div style={{ width: `${ancho}%`, height: "100%", background: barColor }} />
              </div>
              <span style={{ width: 54, textAlign: "right", fontFamily: fuentes.mono, fontSize: 10.5, color: colores.textMain }}>
                {valor.toFixed(1)}A
              </span>
            </div>
          );
        })}
      </div>

      {advertencias?.map((a, i) => (
        <div key={i} style={{ color: colores.warn, fontSize: 11, marginBottom: 4 }}>
          ⚠ {a}
        </div>
      ))}

      {excede && (
        <div
          style={{
            fontSize: 11,
            color: colores.textDim,
            background: colores.errorFondo,
            border: `1px solid ${colores.errorBorde}`,
            borderRadius: 4,
            padding: 8,
            marginTop: 4,
            lineHeight: 1.5,
          }}
        >
          <div style={{ color: colores.error, fontWeight: 600, marginBottom: 4 }}>
            Sugerencia para mejorar el balance (a criterio del instalador):
          </div>
          <div>
            La línea <strong style={{ color: colores.textMain }}>{lineaMax}</strong> lleva {porLinea[lineaMax].toFixed(1)}A, la más
            cargada; <strong style={{ color: colores.textMain }}>{lineaMin}</strong> lleva solo {porLinea[lineaMin].toFixed(1)}A.
            Considerá reasignar alguno de estos de {lineaMax} hacia {lineaMin} u otra línea más descargada:
          </div>
          <ul style={{ margin: "4px 0 4px 18px", padding: 0 }}>
            {(contribuyentesPorLinea?.[lineaMax] ?? [])
              .slice()
              .sort((a, b) => b.corrienteA - a.corrienteA)
              .map((item) => (
                <li key={item.id}>
                  {item.nombre} ({item.tipo === "subtablero" ? "subtablero" : "circuito"}) — {item.corrienteA.toFixed(1)}A
                </li>
              ))}
          </ul>
          <div style={{ fontStyle: "italic" }}>
            La decisión final de qué mover —o si conviene hacerlo— queda a criterio del instalador/electricista responsable del
            proyecto.
          </div>
        </div>
      )}
    </div>
  );
}

// Llenado de conducto (usuario, 2026-11-24: "conectar la tabla NEC") —
// motor ya existía (App.motor.llenadoConducto, ver canalizacion.ts),
// nunca conectado a ningún componente hasta ahora. Geométrico puro: el
// usuario elige CUÁLES circuitos de este tablero comparten un mismo
// tubo (checkboxes, estado solo de esta exploración — no se persiste,
// un tablero puede tener varios tubos distintos agrupando circuitos
// de formas distintas, modelarlo de verdad es un paso aparte) y qué
// tipo de conducto — el calibre de cada circuito se REUSA del cálculo
// ya hecho (resultado.seccion), nunca se reingresa a mano. Oculto por
// completo si la normativa activa no tiene tabla de canalizaciones
// todavía (ej. IEC_ES — ver canalizacionREBT.ts, que por ahora es un
// método propio sin UI, no esta tabla).
interface BloqueCanalizacionProps {
  circuitosDelTablero: Circuito[];
  resultados: ResultadoCircuito[];
  normativaActiva: string;
}

function BloqueLlenadoConducto({ circuitosDelTablero, resultados, normativaActiva }: BloqueCanalizacionProps) {
  const normativa = App.normativa.obtener(normativaActiva);
  const tabla = normativa.canalizaciones;
  const [tipoConducto, setTipoConducto] = useState(tabla?.tiposDisponibles?.[0] ?? "");
  const [seleccionados, setSeleccionados] = useState<Set<string>>(() => new Set());
  // Interior/exterior → enterrada o expuesta (usuario, 2026-11-25:
  // "primero confirma si es para intemperie, luego si es enterrada o
  // al aire"). La intemperie es la pregunta de ARRIBA: decide si hace
  // falta aislamiento de ubicación húmeda (NEC 300.9) y herrajes para
  // exterior, SIN IMPORTAR si se entierra o no — por eso se pregunta
  // antes, no reemplazada por "¿va enterrado?" (que sigue siendo una
  // pregunta aparte, gateada acá adentro).
  const [intemperie, setIntemperie] = useState(false);
  // Instalación enterrada (usuario, 2026-11-25) — NEC 300.5. Es un
  // dato de la ZANJA (dónde pasa, qué va adentro), no de cada circuito
  // por separado, así que vive en este mismo bloque junto al grupo ya
  // seleccionado, no repetido por circuito.
  const [enterradoAbierto, setEnterradoAbierto] = useState(false);
  const [categoriaEnterrado, setCategoriaEnterrado] = useState(App.motor.categoriasConductoEnterradoNEC[0].valor);
  const [ubicacionEnterrado, setUbicacionEnterrado] = useState(App.motor.ubicacionesEnterradoNEC[0].valor);
  const [profundidadRealIn, setProfundidadRealIn] = useState("");

  if (!tabla) return null;

  const candidatos = circuitosDelTablero
    .map((c) => {
      const r = resultados.find((res) => res.id === c.id);
      return r?.ok
        ? { id: c.id, nombre: c.nombre, seccion: r.seccion, fases: c.fases, ampacidadCorregida: r.ampacidadCorregida, corrienteDiseno: r.corrienteDiseno, cargaNoLinealMayoritaria: r.cargaNoLinealMayoritaria }
        : null;
    })
    .filter((c): c is NonNullable<typeof c> => c !== null);

  if (candidatos.length === 0) return null;

  function alternar(id: string): void {
    setSeleccionados((previo) => {
      const nuevo = new Set(previo);
      if (nuevo.has(id)) nuevo.delete(id);
      else nuevo.add(id);
      return nuevo;
    });
  }

  const cantidadPorSeccion: Record<string, number> = {};
  for (const c of candidatos) {
    if (!seleccionados.has(c.id)) continue;
    cantidadPorSeccion[c.seccion] = (cantidadPorSeccion[c.seccion] ?? 0) + 1;
  }
  const conductores = Object.entries(cantidadPorSeccion).map(([awg, cantidad]) => ({ awg, cantidad }));
  const resultado = conductores.length > 0 ? App.motor.llenadoConducto(conductores, tipoConducto, normativa) : null;

  // Factor de ajuste por agrupamiento (NEC 310.15(B)(2)(a)) — distinto
  // del llenado físico de arriba: ESTE reduce la ampacidad de cada
  // conductor, no el tamaño de tubo. Solo tiene sentido para NEC/CIEN
  // (normativa.id !== "IEC_ES"), que es justo para lo que `tabla` ya
  // existe acá (ver nota de cabecera del componente).
  const seleccionadosArr = candidatos.filter((c) => seleccionados.has(c.id));
  const cccTotal = seleccionadosArr.reduce((s, c) => s + App.motor.conductoresPortadoresCorriente(c.fases, c.cargaNoLinealMayoritaria), 0);
  const circuitosNeutroPorArmonicos = seleccionadosArr.filter((c) => c.cargaNoLinealMayoritaria);
  const factorCCC = cccTotal > 0 ? App.motor.factorAjusteCCCNec(cccTotal) : null;
  const circuitosEnRiesgo = factorCCC != null && factorCCC < 1 ? seleccionadosArr.filter((c) => c.ampacidadCorregida * factorCCC < c.corrienteDiseno) : [];

  const profundidadMinimaIn = App.motor.profundidadMinimaEnterradoNEC(categoriaEnterrado, ubicacionEnterrado);
  const profundidadRealNum = parseFloat(profundidadRealIn);
  const profundidadOk = profundidadMinimaIn != null && profundidadRealNum >= 0 ? profundidadRealNum >= profundidadMinimaIn : null;

  return (
    <div>
      <div style={{ fontSize: 10.5, color: colores.textDim, textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 6 }}>
        Llenado de conducto ({normativa.id} Cap. 9)
      </div>
      <div style={{ fontSize: 11, color: colores.textDim, marginBottom: 6 }}>
        Marcá los circuitos que comparten un mismo tubo:
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 3, marginBottom: 8 }}>
        {candidatos.map((c) => (
          <label key={c.id} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, color: colores.textMain, cursor: "pointer" }}>
            <input type="checkbox" checked={seleccionados.has(c.id)} onChange={() => alternar(c.id)} />
            {c.nombre} <span style={{ color: colores.textDim, fontFamily: fuentes.mono }}>— {c.seccion} AWG</span>
          </label>
        ))}
      </div>
      <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
        <span style={{ fontSize: 11, color: colores.textDim }}>Tipo de conducto:</span>
        <select value={tipoConducto} onChange={(e) => setTipoConducto(e.target.value)} style={{ ...inputStyle(), width: "auto", padding: "4px 8px", fontSize: 11.5 }}>
          {tabla.tiposDisponibles.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      {resultado && (
        resultado.disponible ? (
          <div style={{ fontSize: 11.5, color: colores.textMain, lineHeight: 1.5 }}>
            Tamaño mínimo: <strong>{tipoConducto} {resultado.tamanoMinimo}"</strong> — llenado real{" "}
            <strong>{(resultado.porcentajeLlenadoReal * 100).toFixed(1)}%</strong> (máximo permitido{" "}
            {(resultado.porcentajeMaximo * 100).toFixed(0)}% para {conductores.reduce((s, c) => s + c.cantidad, 0)} conductor
            {conductores.reduce((s, c) => s + c.cantidad, 0) !== 1 ? "es" : ""})
          </div>
        ) : (
          <div style={{ fontSize: 11.5, color: colores.warn, lineHeight: 1.5 }}>⚠ {resultado.motivo}</div>
        )
      )}

      {factorCCC != null && (
        <div style={{ fontSize: 11.5, color: circuitosEnRiesgo.length > 0 ? colores.error : colores.textDim, lineHeight: 1.5, marginTop: 6 }}>
          {cccTotal} conductor{cccTotal !== 1 ? "es" : ""} portador{cccTotal !== 1 ? "es" : ""} de corriente agrupado{cccTotal !== 1 ? "s" : ""} (NEC 310.15(B)(2)(a))
          {factorCCC < 1 ? (
            <>
              {" "}— factor de ajuste de ampacidad: <strong>{(factorCCC * 100).toFixed(0)}%</strong>
            </>
          ) : (
            " — sin reducción (regla recién aplica con 4 o más)."
          )}
          {circuitosEnRiesgo.length > 0 && (
            <>
              {" "}⚠ Con este agrupamiento, {circuitosEnRiesgo.map((c) => c.nombre).join(", ")} ya no alcanza la ampacidad necesaria con el calibre actual — subí de calibre o separá en otro tubo.
            </>
          )}
        </div>
      )}

      {circuitosNeutroPorArmonicos.length > 0 && (
        <div style={{ fontSize: 11, color: colores.textDim, lineHeight: 1.5, marginTop: 4 }}>
          El neutro de {circuitosNeutroPorArmonicos.map((c) => c.nombre).join(", ")} se cuenta como conductor portador de corriente (NEC 310.15(E)(1)(3)) — la mayor parte de su carga es no lineal.
        </div>
      )}

      <div style={{ marginTop: 10 }}>
        <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, color: colores.textMain, cursor: "pointer" }}>
          <input type="checkbox" checked={intemperie} onChange={(e) => { setIntemperie(e.target.checked); if (!e.target.checked) setEnterradoAbierto(false); }} />
          ¿Esta instalación queda a la intemperie (exterior)?
        </label>
        {intemperie && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 6, paddingLeft: 4 }}>
            <div style={{ fontSize: 10.5, color: colores.textDim, lineHeight: 1.4 }}>
              A la intemperie es "wet location" (NEC 300.9) SIN IMPORTAR si se entierra o no → conductores THWN-2 o superior, y cajas/conectores con clasificación para exterior (NEC 314.15).
            </div>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, color: colores.textMain, cursor: "pointer" }}>
              <input type="checkbox" checked={enterradoAbierto} onChange={() => setEnterradoAbierto((v) => !v)} />
              ¿Se entierra? (si no, queda expuesta — NEC 300.5)
            </label>
            {enterradoAbierto ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 6, paddingLeft: 4 }}>
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <select value={categoriaEnterrado} onChange={(e) => setCategoriaEnterrado(e.target.value as typeof categoriaEnterrado)} style={{ ...inputStyle(), width: "auto", padding: "4px 8px", fontSize: 11 }}>
                    {App.motor.categoriasConductoEnterradoNEC.map((o) => (
                      <option key={o.valor} value={o.valor}>{o.label}</option>
                    ))}
                  </select>
                  <select value={ubicacionEnterrado} onChange={(e) => setUbicacionEnterrado(e.target.value as typeof ubicacionEnterrado)} style={{ ...inputStyle(), width: "auto", padding: "4px 8px", fontSize: 11 }}>
                    {App.motor.ubicacionesEnterradoNEC.map((o) => (
                      <option key={o.valor} value={o.valor}>{o.label}</option>
                    ))}
                  </select>
                </div>
                {profundidadMinimaIn != null && (
                  <div style={{ fontSize: 11.5, color: colores.textDim, lineHeight: 1.5 }}>
                    Profundidad mínima exigida: <strong>{profundidadMinimaIn}"</strong>.{" "}
                    <input
                      type="number"
                      step="0.5"
                      value={profundidadRealIn}
                      onChange={(e) => setProfundidadRealIn(e.target.value)}
                      placeholder="Profundidad real (in)"
                      style={{ ...inputStyle(), width: 110, padding: "3px 6px", fontSize: 11 }}
                    />
                    {profundidadOk === true && <span style={{ color: colores.ok }}> ✓ Cumple.</span>}
                    {profundidadOk === false && <span style={{ color: colores.error }}> ⚠ No alcanza la profundidad mínima.</span>}
                  </div>
                )}
                <div style={{ fontSize: 10.5, color: colores.textDim, lineHeight: 1.4 }}>
                  Si queda expuesto a daño físico, usar RMC/IMC/PVC Sch.80. Cinta de advertencia a 12" por encima si la profundidad es ≥18" sin envoltura de concreto.
                </div>
              </div>
            ) : (
              <div style={{ fontSize: 10.5, color: colores.textDim, lineHeight: 1.4 }}>
                Expuesta (no enterrada): conducto normal (EMT/PVC) pero con fittings/cajas clasificados para exterior. Si queda sobre un techo bajo sol directo, la temperatura ambiente real puede ser mayor que la del aire (310.15(B)(3)(c)) — verificar el factor de temperatura del circuito.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// Diámetro de tubo REBT (ITC-BT-21) + agrupación de tubos enterrados
// (UNE 20.460-5-523, remitida por ITC-BT-19 §2.2.3 — ver la nota de
// auditoría en shared/data/canalizacionREBT.ts) + profundidad enterrada
// (ITC-BT-07) — usuario,
// 2026-11-25, "canalizaciones aéreas y subterráneas". Equivalente a
// BloqueLlenadoConducto, pero solo para IEC_ES: REBT da el diámetro
// DIRECTO por tabla (sección+cantidad), no un % de llenado de área, y
// solo para conductores de LA MISMA sección en un tubo (ver la nota
// larga en shared/data/canalizacionREBT.ts) — si el grupo marcado
// mezcla secciones distintas, se avisa en vez de forzar un cálculo que
// la norma no tabula.
//
// Etiquetas del selector "Tipo de instalación" — "al_aire" (Tabla 7)
// tiene un alcance angosto a propósito (usuario, 2026-11-25): es
// SOLO el tramo de tubo flexible que alimenta una máquina, no tubo
// rígido sobre estructura/falso techo (eso cae en "superficial"). El
// title del <option> lo aclara para que no se use mal.
const ETIQUETA_TIPO_INSTALACION_REBT: Record<string, string> = {
  superficial: "superficial",
  empotrada: "empotrada",
  al_aire: "al aire (tubo flexible a máquina)",
};

function BloqueCanalizacionREBT({ circuitosDelTablero, resultados, normativaActiva }: BloqueCanalizacionProps) {
  const [tipoInstalacion, setTipoInstalacion] = useState(App.motor.tiposInstalacionTuboREBT[0]);
  const [seleccionados, setSeleccionados] = useState<Set<string>>(() => new Set());
  const [cantidadTubosAgrupados, setCantidadTubosAgrupados] = useState("");
  const [separacionTubos, setSeparacionTubos] = useState("contacto");
  // Interior/exterior → enterrada o expuesta (usuario, 2026-11-25:
  // "primero confirma si es para intemperie, luego si es enterrada o
  // al aire"). OJO: "al aire" acá NO es lo que el usuario quiso decir
  // — 1.2.3 ("al_aire" en el selector de arriba) es solo el tramo
  // flexible a una máquina (ver canalizacionREBT.ts). Una instalación
  // expuesta a la intemperie pero NO enterrada sigue siendo
  // "superficial" (Tabla 2) con tubo/cajas aptos para exterior, salvo
  // que el caso real SÍ sea ese latiguillo a una máquina.
  const [intemperie, setIntemperie] = useState(false);
  const [enterradoAbierto, setEnterradoAbierto] = useState(false);
  const [ubicacionEnterrado, setUbicacionEnterrado] = useState("acera");
  const [profundidadRealM, setProfundidadRealM] = useState("");

  const normativa = App.normativa.obtener(normativaActiva);
  if (normativa.id !== "IEC_ES") return null; // NEC/CIEN usan BloqueLlenadoConducto (tabla distinta)

  const candidatos = circuitosDelTablero
    .map((c) => {
      const r = resultados.find((res) => res.id === c.id);
      return r?.ok ? { id: c.id, nombre: c.nombre, seccion: r.seccion } : null;
    })
    .filter((c): c is NonNullable<typeof c> => c !== null);

  if (candidatos.length === 0) return null;

  function alternar(id: string): void {
    setSeleccionados((previo) => {
      const nuevo = new Set(previo);
      if (nuevo.has(id)) nuevo.delete(id);
      else nuevo.add(id);
      return nuevo;
    });
  }

  const seleccionadosArr = candidatos.filter((c) => seleccionados.has(c.id));
  const seccionesDistintas = new Set(seleccionadosArr.map((c) => c.seccion));
  // Enterrado usa la Tabla 9 (otra estructura, otro tope de conductores
  // — ver canalizacionREBT.ts) en vez de la Tabla 2/5 de
  // superficial/empotrada: "Tipo de instalación" deja de aplicar una
  // vez que el tubo va bajo tierra.
  // TIPOS_INSTALACION_TUBO_REBT/las claves de SEPARACION_TUBOS/
  // UBICACIONES_ENTERRADO_REBT quedan tipadas `string[]` en
  // shared/data/canalizacionREBT.ts (Object.keys() siempre devuelve
  // string[]) — los casts solo declaran que el <select> de abajo
  // nunca ofrece un valor fuera de ese catálogo.
  const resultadoTubo =
    seleccionadosArr.length > 0 && seccionesDistintas.size === 1
      ? enterradoAbierto
        ? App.motor.diametroTuboEnterradoREBT(seleccionadosArr[0].seccion, seleccionadosArr.length)
        : App.motor.diametroTuboREBT(seleccionadosArr[0].seccion, seleccionadosArr.length, tipoInstalacion as TipoInstalacionTuboREBT)
      : null;

  const cantidadTubosNum = parseInt(cantidadTubosAgrupados, 10);
  const factorAgrupacion = cantidadTubosNum >= 2 ? App.motor.factorAgrupacionTubosREBT(cantidadTubosNum, separacionTubos as SeparacionTubosREBT) : null;

  const profundidadMinimaM = App.motor.profundidadMinimaEnterradaREBT(ubicacionEnterrado as UbicacionEnterradaREBT);
  const profundidadRealNum = parseFloat(profundidadRealM);
  const profundidadOk = profundidadMinimaM != null && profundidadRealNum >= 0 ? profundidadRealNum >= profundidadMinimaM : null;

  return (
    <div>
      <div style={{ fontSize: 10.5, color: colores.textDim, textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 6 }}>
        Diámetro de tubo (ITC-BT-21)
      </div>
      <div style={{ fontSize: 11, color: colores.textDim, marginBottom: 6 }}>
        Marcá los circuitos que comparten un mismo tubo (de IGUAL sección — ITC-BT-21 no tabula secciones mixtas):
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 3, marginBottom: 8 }}>
        {candidatos.map((c) => (
          <label key={c.id} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, color: colores.textMain, cursor: "pointer" }}>
            <input type="checkbox" checked={seleccionados.has(c.id)} onChange={() => alternar(c.id)} />
            {c.nombre} <span style={{ color: colores.textDim, fontFamily: fuentes.mono }}>— {c.seccion} mm²</span>
          </label>
        ))}
      </div>
      {!enterradoAbierto && (
        <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
          <span style={{ fontSize: 11, color: colores.textDim }}>Tipo de instalación:</span>
          <select value={tipoInstalacion} onChange={(e) => setTipoInstalacion(e.target.value)} style={{ ...inputStyle(), width: "auto", padding: "4px 8px", fontSize: 11.5 }}>
            {App.motor.tiposInstalacionTuboREBT.map((t) => (
              <option key={t} value={t} title={t === "al_aire" ? "Solo el tramo de tubo flexible a una máquina — un tubo rígido sobre estructura o falso techo es 'superficial'." : undefined}>
                {ETIQUETA_TIPO_INSTALACION_REBT[t] ?? t}
              </option>
            ))}
          </select>
        </div>
      )}

      {seleccionadosArr.length > 0 && seccionesDistintas.size > 1 && (
        <div style={{ fontSize: 11.5, color: colores.warn, lineHeight: 1.5 }}>
          ⚠ El grupo marcado mezcla secciones distintas ({[...seccionesDistintas].join(", ")} mm²) — ITC-BT-21 no tabula ese caso, consultar hoja de datos del fabricante del tubo.
        </div>
      )}
      {resultadoTubo && (
        resultadoTubo.disponible ? (
          <div style={{ fontSize: 11.5, color: colores.textMain, lineHeight: 1.5 }}>
            Diámetro exterior mínimo: <strong>{resultadoTubo.diametroExteriorMm} mm</strong> ({enterradoAbierto ? "enterrado, Tabla 9" : ETIQUETA_TIPO_INSTALACION_REBT[tipoInstalacion] ?? tipoInstalacion}, {seleccionadosArr.length} conductor{seleccionadosArr.length !== 1 ? "es" : ""} de {seleccionadosArr[0].seccion} mm²)
          </div>
        ) : (
          <div style={{ fontSize: 11.5, color: colores.warn, lineHeight: 1.5 }}>⚠ {resultadoTubo.motivo}</div>
        )
      )}

      <div style={{ marginTop: 10, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <span style={{ fontSize: 11, color: colores.textDim }}>Tubos enterrados agrupados (UNE 20.460-5-523):</span>
        <input
          type="number"
          step="1"
          min="2"
          value={cantidadTubosAgrupados}
          onChange={(e) => setCantidadTubosAgrupados(e.target.value)}
          placeholder="Cantidad"
          style={{ ...inputStyle(), width: 80, padding: "4px 6px", fontSize: 11 }}
        />
        <select value={separacionTubos} onChange={(e) => setSeparacionTubos(e.target.value)} style={{ ...inputStyle(), width: "auto", padding: "4px 8px", fontSize: 11 }}>
          <option value="contacto">En contacto</option>
          <option value="0.25">0,25 m</option>
          <option value="0.50">0,50 m</option>
          <option value="1.00_o_mas">≥ 1 m</option>
        </select>
        {factorAgrupacion != null && (
          <span style={{ fontSize: 11.5, color: factorAgrupacion < 1 ? colores.warn : colores.textDim }}>
            factor de corrección: <strong>{factorAgrupacion.toFixed(2)}</strong>
          </span>
        )}
      </div>

      <div style={{ marginTop: 10 }}>
        <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, color: colores.textMain, cursor: "pointer" }}>
          <input type="checkbox" checked={intemperie} onChange={(e) => { setIntemperie(e.target.checked); if (!e.target.checked) setEnterradoAbierto(false); }} />
          ¿Esta instalación queda a la intemperie (exterior)?
        </label>
        {intemperie && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 6, paddingLeft: 4 }}>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, color: colores.textMain, cursor: "pointer" }}>
              <input type="checkbox" checked={enterradoAbierto} onChange={() => setEnterradoAbierto((v) => !v)} />
              ¿Se entierra? (si no, queda expuesta — ITC-BT-07)
            </label>
            {enterradoAbierto ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 6, paddingLeft: 4 }}>
                <select value={ubicacionEnterrado} onChange={(e) => setUbicacionEnterrado(e.target.value)} style={{ ...inputStyle(), width: "auto", padding: "4px 8px", fontSize: 11 }}>
                  <option value="acera">Bajo acera</option>
                  <option value="calzada">Bajo calzada</option>
                </select>
                {profundidadMinimaM != null && (
                  <div style={{ fontSize: 11.5, color: colores.textDim, lineHeight: 1.5 }}>
                    Profundidad mínima exigida: <strong>{profundidadMinimaM.toFixed(2)} m</strong>.{" "}
                    <input
                      type="number"
                      step="0.05"
                      value={profundidadRealM}
                      onChange={(e) => setProfundidadRealM(e.target.value)}
                      placeholder="Profundidad real (m)"
                      style={{ ...inputStyle(), width: 110, padding: "3px 6px", fontSize: 11 }}
                    />
                    {profundidadOk === true && <span style={{ color: colores.ok }}> ✓ Cumple.</span>}
                    {profundidadOk === false && <span style={{ color: colores.error }}> ⚠ No alcanza la profundidad mínima.</span>}
                  </div>
                )}
                <div style={{ fontSize: 10.5, color: colores.textDim, lineHeight: 1.4 }}>
                  Protección mecánica (losetas o cinta de señalización) a 0,25 m sobre el cable si va directamente enterrado. Separación mínima con otras canalizaciones (agua/gas/telecom): 0,20 m (0,40 m con gas de alta presión).
                </div>
              </div>
            ) : (
              <div style={{ fontSize: 10.5, color: colores.textDim, lineHeight: 1.4 }}>
                Expuesta (no enterrada): sigue siendo "superficial" (Tabla 2) — usar tubo y cajas con grado de protección (IP) adecuado para exterior. "Al aire" (arriba) es SOLO si el caso real es el tramo de tubo flexible a una máquina, no por estar simplemente a la intemperie.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// Mismo patrón de acordeón que TablaResultados: lista colapsada, clic
// despliega el detalle del tablero seleccionado (sus circuitos y su
// alimentador ya calculado). Fase 3 (dato relacional) + Fase 4
// (alimentador: longitud, material, fases, tableroPadreId) — cero
// gráfico, eso es Fase 6 (esquema unifilar).
//
// tableroPadreId ya se captura y se puede elegir de entre los tableros
// existentes, pero encadenarlo hacia arriba (subpaneles, jerarquía
// visual) es el siguiente paso, no esta sesión — acá solo se muestra
// de qué tablero depende, sin construir el árbol completo.
interface PanelTablerosProps {
  tableros: Tablero[];
  circuitos?: Circuito[];
  resultados?: ResultadoCircuito[];
  circuitosDeTablero: (tableroId: string) => Circuito[];
  circuitosSinTablero: () => Circuito[];
  alimentadores: Record<string, ReturnType<typeof App.tablero.calcularAlimentadorAgregado>>;
  balancesFases?: Record<string, ReturnType<typeof App.tablero.balanceFasesDeTablero>>;
  crearTablero: (datos: DatosTablero) => Tablero;
  editarTablero: (id: string, cambios: DatosTablero) => void;
  eliminarTablero: (id: string) => void;
  sincronizarCadenaProteccionREBT?: (tableroId: string) => number;
  listaIntegridad?: Entrada[];
  desincronizacionRutas?: RetornoHook["desincronizacionRutas"];
  normativaActiva: string;
  tipoInstalacion: string;
  fuentesEnergia?: FuenteEnergia[];
  transformadores?: Transformador[];
  crearTransformador?: (datos: Partial<Transformador>) => Transformador;
}

export default function PanelTableros({
  tableros,
  circuitos = [],
  resultados = [],
  circuitosDeTablero,
  circuitosSinTablero,
  alimentadores,
  balancesFases = {},
  crearTablero,
  editarTablero,
  eliminarTablero,
  sincronizarCadenaProteccionREBT,
  listaIntegridad = [],
  desincronizacionRutas = [],
  normativaActiva,
  tipoInstalacion,
  fuentesEnergia = [],
  transformadores = [],
  crearTransformador,
}: PanelTablerosProps) {
  const [tableroActivoId, setTableroActivoId] = useState<string | null>(null);
  const [avisoCadenaProteccion, setAvisoCadenaProteccion] = useState<string | null>(null);
  const [formAbierto, setFormAbierto] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [form, setForm] = useState<FormTablero>(FORM_VACIO);
  // Pasos del formulario en celular — mismo criterio que FormularioCircuito.tsx/
  // FormularioEquipo.tsx (usuario, 2026-12-21: "que no se tenga que bajar para
  // alcanzar otras opciones... una burbuja para volver a un paso anterior").
  // Acá la lista de pasos VARÍA según la normativa (Protección DPS solo existe
  // bajo IEC_ES) — por eso pasoActivo es un id de texto, no un índice numérico:
  // el paso "siguiente" después de "alimentador" depende de esa lista.
  const [pasoActivo, setPasoActivo] = useState("identificacion");
  // Cuando se crea desde el botón "+ Agregar subtablero" de un tablero
  // puntual, el padre queda resuelto de una (no hay que buscarlo en el
  // dropdown) — guardamos el objeto completo para mostrar su nombre sin
  // tener que volver a buscarlo por id.
  const [padreForzado, setPadreForzado] = useState<Tablero | null>(null);
  // Mini-formulario inline para Transformador — solo visible
  // cuando tipoInstalacion === TIPOS_INSTALACION.COMERCIAL_INDUSTRIAL (ver TIPOS_ORIGEN.
  // TRANSFORMADOR en modules/origen/index.js).
  const [nuevoTransformadorAbierto, setNuevoTransformadorAbierto] = useState(false);
  const [formTransformador, setFormTransformador] = useState(FORM_TRANSFORMADOR_VACIO);

  const normativa = App.normativa.obtener(normativaActiva);
  const voltajesEstandar = normativa.voltajesPorFase?.[form.fases as Fases] ?? [];

  // Lista de pasos del formulario — varía según la normativa porque el
  // paso "Protección (DPS)" (ver TituloSeccion más abajo) solo existe
  // bajo IEC_ES; de ahí que no sea un const de módulo como PASOS_CIRCUITO
  // en FormularioCircuito.tsx, sino derivada acá de normativaActiva.
  const PASOS_TABLERO: PasoTablero[] =
    normativaActiva === "IEC_ES"
      ? [
          { id: "identificacion", label: "Identificación" },
          { id: "alimentador", label: "Alimentador" },
          { id: "dps", label: "Protección (DPS)" },
          { id: "origen", label: "Origen / fuente" },
          { id: "fisico", label: "Alimentador físico" },
        ]
      : [
          { id: "identificacion", label: "Identificación" },
          { id: "alimentador", label: "Alimentador" },
          { id: "origen", label: "Origen / fuente" },
          { id: "fisico", label: "Alimentador físico" },
        ];
  // Paso siguiente después de "Alimentador" — depende de si existe "dps".
  const pasoDespuesDeAlimentador = normativaActiva === "IEC_ES" ? "dps" : "origen";

  const sinAsignar = circuitosSinTablero();

  // Tensión por defecto para una fase dada, según la normativa activa
  // — el primer valor estándar de esa fase, o "" si la normativa no
  // tiene ninguno definido (no se inventa un número).
  function tensionPorDefecto(fases: string): string {
    const estandar = normativa.voltajesPorFase?.[fases as Fases] ?? [];
    return estandar[0] != null ? String(estandar[0]) : "";
  }

  function abrirCreacion(): void {
    setForm({ ...FORM_VACIO, tensionAlimentacion: tensionPorDefecto("mono"), etiqueta: App.etiquetado.sugerirTablero(tableros) });
    setEditandoId(null);
    setPadreForzado(null);
    setFormAbierto(true);
    setPasoActivo("identificacion");
  }

  // Disparado desde el acordeón de un tablero ya existente: crea un
  // tablero nuevo con tableroPadreId ya resuelto a ESTE tablero — el
  // mismo formulario de siempre, solo que el campo "Tablero padre" no
  // hace falta buscarlo, ya se sabe de dónde cuelga.
  function abrirCreacionSubtablero(tableroPadre: Tablero): void {
    setForm({
      ...FORM_VACIO,
      tensionAlimentacion: tensionPorDefecto("mono"),
      tableroPadreId: tableroPadre.id,
      etiqueta: App.etiquetado.sugerirTablero(tableros),
    });
    setEditandoId(null);
    setPadreForzado(tableroPadre);
    setFormAbierto(true);
    setPasoActivo("identificacion");
  }

  function abrirEdicion(t: Tablero): void {
    // tensionManual se deriva, no se guardó: si la tensión actual del
    // tablero coincide con alguno de los valores estándar de SU fase
    // bajo la normativa activa, se muestra como esa pill seleccionada;
    // si no coincide con ninguno (ej. viene de otra normativa, o se
    // cargó un proyecto hecho bajo otro estándar), se muestra como
    // "Manual" — nunca se le cambia el valor en silencio.
    const estandar = normativa.voltajesPorFase?.[t.fases as Fases] ?? [];
    // Declarado como Record<string,unknown>|null en modules/tablero/tipos.ts
    // — la forma real es Conmutacion (modules/origen/tipos.ts), normalizada
    // por normalizarConmutacion antes de guardarse.
    const conf = t.conmutacion as unknown as Conmutacion | null;
    setForm({
      nombre: t.nombre,
      etiqueta: t.etiqueta || "",
      funcion: t.funcion || "",
      tensionAlimentacion: String(t.tensionAlimentacion),
      tensionManual: !estandar.includes(Number(t.tensionAlimentacion)),
      fases: t.fases,
      capacidadKW: t.capacidadKW != null && t.capacidadKW !== "" ? String(t.capacidadKW) : "",
      tableroPadreId: t.tableroPadreId ?? "",
      fuenteSecundariaId: conf?.fuenteSecundariaId || "",
      fuenteAuxiliarId: conf?.fuenteAuxiliarId || "",
      modoConmutacion: conf?.modo || App.origen.MODOS_CONMUTACION.FALLA_AUTOMATICA,
      horarioPrincipalInicio: conf?.horarioPrincipalInicio || "",
      horarioPrincipalFin: conf?.horarioPrincipalFin || "",
      longitudAlimentador: t.longitudAlimentador ? String(t.longitudAlimentador) : "",
      materialAlimentador: t.materialAlimentador,
      notas: t.notas || "",
      llevaDPS: t.llevaDPS ?? false,
      claseDPS: t.claseDPS || "",
      corrienteDescargaDPSKa: t.corrienteDescargaDPSKa != null && t.corrienteDescargaDPSKa !== "" ? String(t.corrienteDescargaDPSKa) : "",
      polosIGA: t.polosIGA != null && t.polosIGA !== "" ? String(t.polosIGA) : "",
      capacidadInterrupcionIGAKA: t.capacidadInterrupcionIGAKA != null && t.capacidadInterrupcionIGAKA !== "" ? String(t.capacidadInterrupcionIGAKA) : "",
    });
    setEditandoId(t.id);
    setPadreForzado(null); // al editar, el padre sigue siendo elegible desde el dropdown
    setFormAbierto(true);
    setPasoActivo("identificacion");
  }

  function cerrarForm(): void {
    setForm(FORM_VACIO);
    setEditandoId(null);
    setPadreForzado(null);
    setFormAbierto(false);
    setNuevoTransformadorAbierto(false);
    setFormTransformador(FORM_TRANSFORMADOR_VACIO);
  }

  function alGuardar(e: FormEvent): void {
    e.preventDefault();
    if (!form.nombre.trim()) return;
    // Arma `conmutacion` acá, a partir de los 3 roles ya elegidos en
    // ESTE mismo formulario (ver nota larga en FORM_VACIO) — la
    // principal SIEMPRE espeja tableroPadreId, nunca se guarda un
    // valor independiente que se pueda desincronizar.
    const datos = {
      ...form,
      conmutacion: App.origen.normalizarConmutacion({
        activa: !!(form.fuenteSecundariaId || form.fuenteAuxiliarId),
        modo: form.modoConmutacion as ModoConmutacion,
        fuentePrincipalId: form.tableroPadreId || "acometida",
        fuenteSecundariaId: form.fuenteSecundariaId,
        fuenteAuxiliarId: form.fuenteAuxiliarId,
        horarioPrincipalInicio: form.horarioPrincipalInicio,
        horarioPrincipalFin: form.horarioPrincipalFin,
      }),
    };
    // form es todo texto (estado de UI) — crearTablero/editarTablero
    // (modules/tablero/index.ts, función `normalizar`) ya toleran
    // strings en runtime, el cast solo declara esa tolerancia.
    if (editandoId) {
      editarTablero(editandoId, datos as unknown as DatosTablero);
    } else {
      const t = crearTablero(datos as unknown as DatosTablero);
      setTableroActivoId(t.id); // lo abre de una, para ver que se creó bien
    }
    cerrarForm();
  }

  function alEliminar(t: Tablero): void {
    eliminarTablero(t.id);
    if (tableroActivoId === t.id) setTableroActivoId(null);
    if (editandoId === t.id) cerrarForm();
  }

  // Un tablero no puede ser su propio padre — filtro trivial de UI.
  // Nada más (ni ancestros, ni ciclos): esa lógica es el siguiente paso.
  const opcionesPadre = tableros.filter((t) => t.id !== editandoId);

  // Mismas opciones que usaba BloqueConmutacion — Ninguna / Red local /
  // una fuente de energía ya creada (Batería/Generador). Secundaria y
  // auxiliar NO ofrecen tableros ni transformador (fuera de alcance,
  // mismo criterio que tenía el bloque de conmutación original).
  const opcionesSecundariaAuxiliar = [
    { valor: "", label: "— Ninguna —" },
    { valor: "acometida", label: "Red eléctrica local" },
    ...fuentesEnergia.map((f) => ({ valor: f.id, label: f.nombre })),
  ];

  // Sugiere (NUNCA fuerza) secundaria/auxiliar al elegir la fuente
  // PRINCIPAL — pedido explícito del usuario: "si el principal es la
  // red local, la secundaria debe ser por lógica el banco de
  // baterías" (y viceversa), y el generador suele quedar de auxiliar.
  // Solo rellena los campos que el usuario todavía no tocó ("") — una
  // vez que elige algo a mano, no se le vuelve a pisar.
  // `tipoConocido` es para cuando se acaba de CREAR un transformador
  // inline (mini-formulario "+ Nuevo transformador"): el objeto recién
  // creado todavía no está en el array correspondiente (llega en el
  // próximo render, vía el hook) así que buscarlo ahí no lo
  // encontraría — se pasa su tipo de una, ya se sabe.
  function alElegirPrincipal(nuevoPrincipalId: string, tipoConocido?: string): void {
    const fuentePrincipal = fuentesEnergia.find((f) => f.id === nuevoPrincipalId);
    const tipoPrincipal = tipoConocido ?? fuentePrincipal?.tipo;
    let sugerenciaSecundaria = form.fuenteSecundariaId;
    let sugerenciaAuxiliar = form.fuenteAuxiliarId;

    if (!sugerenciaSecundaria) {
      if (!nuevoPrincipalId) {
        const primeraBateria = fuentesEnergia.find((f) => f.tipo === "bateria");
        if (primeraBateria) sugerenciaSecundaria = primeraBateria.id;
      } else if (tipoPrincipal === "bateria") {
        sugerenciaSecundaria = "acometida";
      }
    }
    if (!sugerenciaAuxiliar) {
      const primerGenerador = fuentesEnergia.find((f) => f.tipo === "generador" && f.id !== nuevoPrincipalId && f.id !== sugerenciaSecundaria);
      if (primerGenerador) sugerenciaAuxiliar = primerGenerador.id;
    }

    setForm({ ...form, tableroPadreId: nuevoPrincipalId, fuenteSecundariaId: sugerenciaSecundaria, fuenteAuxiliarId: sugerenciaAuxiliar });
  }

  return (
    <div style={{ background: colores.panel, border: `1px solid ${colores.border}`, borderRadius: 4, padding: 14 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", marginBottom: 10 }}>
        {/* Sin label propio acá (antes "Tableros") — el SeccionFormulario
            que envuelve este panel en App.tsx ya muestra ese mismo
            título en su encabezado desplegable, quedaría duplicado. */}
        {!formAbierto && (
          <button
            onClick={abrirCreacion}
            style={{ padding: "4px 10px", borderRadius: 3, border: "none", background: colores.copper, color: colores.textSobreAcento, fontWeight: 700, fontSize: 11.5, cursor: "pointer" }}
          >
            + Nuevo tablero
          </button>
        )}
      </div>

      {formAbierto && (
        <form onSubmit={alGuardar} style={{ border: `1px solid ${colores.border}`, borderRadius: 4, padding: 12, marginBottom: 12 }}>
          <div style={{ fontSize: 11, color: colores.copper, fontWeight: 700, marginBottom: 10, textTransform: "uppercase", letterSpacing: "0.04em" }}>
            {editandoId ? "Editar tablero" : "Nuevo tablero"}
          </div>

          <BurbujasPaso pasos={PASOS_TABLERO} pasoActivo={pasoActivo} onCambiar={setPasoActivo} />

          <div className={pasoActivo === "identificacion" ? undefined : "formulario-paso-oculto-movil"}>
          <TituloSeccion primera>Identificación</TituloSeccion>
          <Campo label="Nombre del tablero">
            <input
              style={inputStyle()}
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              placeholder="Ej: Tablero principal, Subpanel cocina"
            />
          </Campo>

          <div className="campo-grid-movil" style={{ display: "grid", gridTemplateColumns: "0.6fr 1.4fr", gap: 10 }}>
            <Campo label="Etiqueta">
              <input style={inputStyle()} value={form.etiqueta} onChange={(e) => setForm({ ...form, etiqueta: e.target.value })} placeholder="Ej: TD1" />
            </Campo>
            <Campo label="Función (opcional)">
              <input style={inputStyle()} value={form.funcion} onChange={(e) => setForm({ ...form, funcion: e.target.value })} placeholder="Ej: Alimenta el área de producción" />
            </Campo>
          </div>
          </div>

          <div className={pasoActivo === "alimentador" ? undefined : "formulario-paso-oculto-movil"}>
          <TituloSeccion>Alimentador</TituloSeccion>
          <Campo label="Fases del alimentador">
            <div style={{ display: "flex", gap: 6 }}>
              {/* Residencial básico oculta "Tri" — mismo criterio que
                  fasesDisponibles en FormularioCircuito.jsx (se había
                  quedado sin aplicar acá; bug reportado por el usuario
                  vía captura, 2026-11-19 — confirmado ya corregido en
                  el circuito, pero no en el alimentador del tablero).
                  También se acota por normativa.fasesDisponibles (ver
                  tipos.ts — REBT no ofrece "Bi", confirmado 2026-11-24). */}
              {(tipoInstalacion === TIPOS_INSTALACION.RESIDENCIAL_BASICO ? FASES.filter((f) => f.valor !== "tri") : FASES)
                .filter((f) => (normativa.fasesDisponibles ?? FASES.map((x) => x.valor)).includes(f.valor))
                .map((f) => (
                <BotonPill
                  key={f.valor}
                  activo={form.fases === f.valor}
                  onClick={() =>
                    setForm({
                      ...form,
                      fases: f.valor,
                      // Mismo criterio que cambiarFasesCircuito: si la
                      // tensión no fue puesta a mano, se sigue el
                      // estándar de la normativa para la fase nueva.
                      tensionAlimentacion: form.tensionManual ? form.tensionAlimentacion : tensionPorDefecto(f.valor),
                    })
                  }
                >
                  {f.label}
                </BotonPill>
              ))}
            </div>
          </Campo>

          <Campo label={`Tensión alimentación (${normativa.id})`}>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {voltajesEstandar.map((v) => (
                <BotonPill
                  key={v}
                  flex="0 0 auto"
                  activo={!form.tensionManual && Number(form.tensionAlimentacion) === v}
                  onClick={() => setForm({ ...form, tensionAlimentacion: String(v), tensionManual: false })}
                >
                  <span style={{ padding: "0 10px" }}>{v}V</span>
                </BotonPill>
              ))}
              <BotonPill flex="0 0 auto" activo={form.tensionManual} onClick={() => setForm({ ...form, tensionManual: true })}>
                <span style={{ padding: "0 10px" }}>Manual</span>
              </BotonPill>
            </div>
            {form.tensionManual && (
              <input
                style={{ ...inputStyle(), marginTop: 8 }}
                type="number"
                placeholder="Tensión del alimentador (V)"
                value={form.tensionAlimentacion}
                onChange={(e) => setForm({ ...form, tensionAlimentacion: e.target.value })}
              />
            )}
          </Campo>

          <Campo label="Capacidad contratada (kW, opcional)">
            <input
              style={inputStyle()}
              type="number"
              step="0.01"
              value={form.capacidadKW}
              onChange={(e) => setForm({ ...form, capacidadKW: e.target.value })}
              placeholder={normativaActiva === "IEC_ES" ? "Ej: 5.75 (básica), 9.2 (elevada)" : "Ej: 5, 7.5, 10..."}
            />
          </Campo>

          {/* Polos del IGA/breaker principal — usuario, 2026-12-06: el
              amperaje de este tablero YA se calcula solo (ver columna
              "Breaker (IGA)"/"Breaker principal" en la tabla de
              Tableros/Informe técnico) — faltaba un dato propio para
              sus polos. Sugerencia según `fases`
              (2 para mono/bi, 3 para trifásico) solo como placeholder,
              nunca se fuerza — un 4 polos (neutro también cortado) es
              decisión del instalador. */}
          <Campo label={`Polos del ${etiquetaIGA(normativa.familia)} (opcional)`}>
            <input
              style={inputStyle()}
              type="number"
              min="1"
              step="1"
              value={form.polosIGA}
              onChange={(e) => setForm({ ...form, polosIGA: e.target.value })}
              placeholder={form.fases === "tri" ? "Ej: 3 (o 4 si también corta el neutro)" : "Ej: 2"}
            />
          </Campo>

          {/* Capacidad de interrupción (Icu) del IGA — usuario,
              2026-12-08, hueco de cortocircuito: la Icc en este
              tablero ya se calcula sola (ver BloqueCortocircuito más
              abajo), pero antes no había forma de compararla contra
              un dato real del breaker — solo un recordatorio de
              texto. Documental (ficha técnica del IGA elegido), nunca
              se infiere ni se fuerza. */}
          <Campo label={`Capacidad de interrupción del ${etiquetaIGA(normativa.familia)} — Icu (kA, opcional)`}>
            <input
              style={inputStyle()}
              type="number"
              step="0.1"
              min="0"
              value={form.capacidadInterrupcionIGAKA}
              onChange={(e) => setForm({ ...form, capacidadInterrupcionIGAKA: e.target.value })}
              placeholder={`Ficha técnica del ${etiquetaIGA(normativa.familia)} — ej: 10`}
            />
          </Campo>
          <BotonSiguientePaso onClick={() => setPasoActivo(pasoDespuesDeAlimentador)} />
          </div>

          {normativaActiva === "IEC_ES" && (
            <>
            <div className={pasoActivo === "dps" ? undefined : "formulario-paso-oculto-movil"}>
            <TituloSeccion>Protección (DPS)</TituloSeccion>
            <div style={{ marginBottom: 10 }}>
              <label
                style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, color: colores.textMain, cursor: "pointer" }}
                title="ITC-BT-23 — no toda instalación lo exige (depende del riesgo/densidad de rayos de la zona); marcalo si este tablero SÍ lleva uno. Agrega su símbolo al Diagrama unifilar (botón '↻ Cadena de protección REBT' en la lista de tableros)."
              >
                <input type="checkbox" checked={form.llevaDPS} onChange={(e) => setForm({ ...form, llevaDPS: e.target.checked })} />
                ¿Lleva protector contra sobretensiones (DPS)?
              </label>

              {/* Clase + corriente de descarga — usuario, 2026-12-06:
                  faltaban los datos que de verdad dimensionan el DPS
                  (antes era un sí/no sin más). Solo visible con
                  llevaDPS marcado — documental, igual que el checkbox. */}
              {form.llevaDPS && (
                <div className="campo-grid-movil" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 8 }}>
                  <Campo label="Clase (ITC-BT-23)">
                    <select style={inputStyle()} value={form.claseDPS} onChange={(e) => setForm({ ...form, claseDPS: e.target.value })}>
                      <option value="">— Sin elegir —</option>
                      <option value="I">Clase I — riesgo de rayo directo (estructura con pararrayos)</option>
                      <option value="II">Clase II — caso general, en el cuadro principal</option>
                      <option value="III">Clase III — cerca de equipos sensibles, ya con Clase I/II aguas arriba</option>
                    </select>
                  </Campo>
                  <Campo label="Corriente de descarga (kA)">
                    <input
                      style={inputStyle()}
                      type="number"
                      step="0.1"
                      value={form.corrienteDescargaDPSKa}
                      onChange={(e) => setForm({ ...form, corrienteDescargaDPSKa: e.target.value })}
                      placeholder="Ficha técnica del DPS"
                    />
                  </Campo>
                </div>
              )}
            </div>
            <BotonSiguientePaso onClick={() => setPasoActivo("origen")} />
            </div>
            </>
          )}

          <div className={pasoActivo === "origen" ? undefined : "formulario-paso-oculto-movil"}>
          <TituloSeccion>Origen / fuente de energía</TituloSeccion>
          {padreForzado ? (
            <Campo label="Tablero padre">
              <div style={{ ...inputStyle(), display: "flex", alignItems: "center", color: colores.textMain, background: "transparent" }}>
                Cuelga de: <strong style={{ marginLeft: 4 }}>{padreForzado.nombre}</strong>
              </div>
            </Campo>
          ) : (
            <Campo label={`Fuente de energía — Principal (red local, tablero padre, batería, generador${tipoInstalacion === TIPOS_INSTALACION.COMERCIAL_INDUSTRIAL ? " o transformador" : ""})`}>
              <select
                style={inputStyle()}
                value={form.tableroPadreId}
                onChange={(e) => alElegirPrincipal(e.target.value)}
              >
                <option value="">— Red eléctrica local (acometida / poste) —</option>
                {opcionesPadre.length > 0 && (
                  <optgroup label="Tableros">
                    {opcionesPadre.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nombre}
                      </option>
                    ))}
                  </optgroup>
                )}
                {fuentesEnergia.length > 0 && (
                  <optgroup label="Fuentes de energía">
                    {fuentesEnergia.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.nombre} ({TIPOS_FUENTE_UI.find((t) => t.valor === f.tipo)?.label})
                      </option>
                    ))}
                  </optgroup>
                )}
                {/* Transformador: origen seleccionable SOLO en instalación industrial — ver
                    TIPOS_ORIGEN.TRANSFORMADOR en modules/origen/index.js. */}
                {tipoInstalacion === TIPOS_INSTALACION.COMERCIAL_INDUSTRIAL && transformadores.length > 0 && (
                  <optgroup label="Transformadores">
                    {transformadores.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nombre} ({t.fases}
                        {t.tensionPrimariaV && t.tensionSecundariaV ? ` · ${t.tensionPrimariaV}V→${t.tensionSecundariaV}V` : ""})
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>

              {/* Crear una fuente nueva (Batería/Generador) se hace en el
                  panel "Declarar fuente de energía" (PanelFuentesEnergia),
                  no acá — usuario, 2026-11-22: el mini-formulario inline
                  que vivía en este mismo lugar duplicaba esa acción y
                  confundía (dos lugares para "crear fuente"). Este
                  selector solo ELIGE entre las fuentes ya declaradas. */}

              {tipoInstalacion === TIPOS_INSTALACION.COMERCIAL_INDUSTRIAL && crearTransformador && (
                <div style={{ marginTop: 8 }}>
                  {nuevoTransformadorAbierto ? (
                    <div style={{ border: `1px solid ${colores.border}`, borderRadius: 3, padding: 8 }}>
                      <input
                        style={{ ...inputStyle(), marginBottom: 6 }}
                        value={formTransformador.nombre}
                        onChange={(e) => setFormTransformador({ ...formTransformador, nombre: e.target.value })}
                        placeholder="Ej: Transformador reductor 480V→240V"
                      />
                      <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
                        {FASES.filter((f) => f.valor !== "bi").map((f) => (
                          <BotonPill key={f.valor} activo={formTransformador.fases === f.valor} onClick={() => setFormTransformador({ ...formTransformador, fases: f.valor })}>
                            {f.label}
                          </BotonPill>
                        ))}
                      </div>
                      <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
                        <input
                          style={inputStyle()}
                          type="number"
                          value={formTransformador.tensionPrimariaV}
                          onChange={(e) => setFormTransformador({ ...formTransformador, tensionPrimariaV: e.target.value })}
                          placeholder="Tensión primaria (V)"
                        />
                        <input
                          style={inputStyle()}
                          type="number"
                          value={formTransformador.tensionSecundariaV}
                          onChange={(e) => setFormTransformador({ ...formTransformador, tensionSecundariaV: e.target.value })}
                          placeholder="Tensión secundaria (V)"
                        />
                      </div>
                      <div style={{ fontSize: 10.5, color: colores.textDim, marginBottom: 8 }}>
                        Capacidad (kVA), conexión Y/Δ y %Z todavía no tienen campo acá — se completan más adelante, cuando
                        haya un proyecto industrial real que los necesite.
                      </div>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button
                          type="button"
                          disabled={!formTransformador.nombre.trim()}
                          onClick={() => {
                            const transformador = crearTransformador!(formTransformador as unknown as Partial<Transformador>);
                            alElegirPrincipal(transformador.id, "transformador");
                            setFormTransformador(FORM_TRANSFORMADOR_VACIO);
                            setNuevoTransformadorAbierto(false);
                          }}
                          style={{
                            flex: 1,
                            padding: "6px 0",
                            borderRadius: 3,
                            border: "none",
                            background: formTransformador.nombre.trim() ? colores.copper : colores.border,
                            color: formTransformador.nombre.trim() ? colores.textSobreAcento : colores.textDim,
                            fontWeight: 700,
                            fontSize: 11.5,
                            cursor: formTransformador.nombre.trim() ? "pointer" : "not-allowed",
                          }}
                        >
                          + Crear y usar como origen
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setFormTransformador(FORM_TRANSFORMADOR_VACIO);
                            setNuevoTransformadorAbierto(false);
                          }}
                          style={{ padding: "6px 10px", background: "transparent", color: colores.textDim, border: `1px solid ${colores.border}`, borderRadius: 3, fontSize: 11.5, cursor: "pointer" }}
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setNuevoTransformadorAbierto(true)}
                      style={{ background: "none", border: "none", color: colores.copper, fontSize: 11, fontWeight: 700, cursor: "pointer", padding: 0 }}
                    >
                      + Nuevo transformador
                    </button>
                  )}
                </div>
              )}
            </Campo>
          )}

          {tipoInstalacion !== TIPOS_INSTALACION.RESIDENCIAL_BASICO && (
          <>
          <Campo label="Fuente de energía — Secundaria (autoconsumo, opcional)">
            <select
              style={inputStyle()}
              value={form.fuenteSecundariaId}
              onChange={(e) => setForm({ ...form, fuenteSecundariaId: e.target.value })}
            >
              {opcionesSecundariaAuxiliar.map((o) => (
                <option key={o.valor} value={o.valor}>
                  {o.label}
                </option>
              ))}
            </select>
          </Campo>

          <Campo label="Fuente de energía — Auxiliar (ej. generador ante falla, opcional)">
            <select
              style={inputStyle()}
              value={form.fuenteAuxiliarId}
              onChange={(e) => setForm({ ...form, fuenteAuxiliarId: e.target.value })}
            >
              {opcionesSecundariaAuxiliar.map((o) => (
                <option key={o.valor} value={o.valor}>
                  {o.label}
                </option>
              ))}
            </select>
          </Campo>

          {(form.fuenteSecundariaId || form.fuenteAuxiliarId) && (
            <Campo label="Modo de cambio entre fuentes">
              <div style={{ display: "flex", gap: 6, marginBottom: form.modoConmutacion === "horario" ? 8 : 0 }}>
                {MODOS_CONMUTACION_UI.map((m) => (
                  <BotonPill key={m.valor} activo={form.modoConmutacion === m.valor} onClick={() => setForm({ ...form, modoConmutacion: m.valor })}>
                    {m.label}
                  </BotonPill>
                ))}
              </div>
              {form.modoConmutacion === "horario" && (
                <div className="campo-grid-movil" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  <div>
                    <div style={{ fontSize: 10, color: colores.textDim, marginBottom: 4 }}>Principal desde:</div>
                    <input
                      type="time"
                      style={inputStyle()}
                      value={form.horarioPrincipalInicio}
                      onChange={(e) => setForm({ ...form, horarioPrincipalInicio: e.target.value })}
                    />
                  </div>
                  <div>
                    <div style={{ fontSize: 10, color: colores.textDim, marginBottom: 4 }}>Principal hasta:</div>
                    <input
                      type="time"
                      style={inputStyle()}
                      value={form.horarioPrincipalFin}
                      onChange={(e) => setForm({ ...form, horarioPrincipalFin: e.target.value })}
                    />
                  </div>
                </div>
              )}
            </Campo>
          )}
          </>
          )}
          <BotonSiguientePaso onClick={() => setPasoActivo("fisico")} />
          </div>

          <div className={pasoActivo === "fisico" ? undefined : "formulario-paso-oculto-movil"}>
          {/* Distancia/material del alimentador — SIEMPRE visibles, sin
              importar tipoInstalacion (usuario, 2026-12-06: "la opción
              por defecto 'Red eléctrica local' no tiene datos que la
              respalde... hace que no tenga calibre de conductor...
              inválido"). Confirmado en el código: calcularAlimentador()
              ya devuelve `pendiente: "Falta la longitud del
              alimentador"` en vez de inventar un calibre — correcto —
              pero para Residencial básico este bloque entero quedaba
              oculto (simplificación de 2026-11-25 pensada solo para
              esconder el trifásico, que sin querer se llevó puesta
              también la distancia/material) y NO HABÍA NINGÚN otro
              lugar para cargarlos si se usaba la opción por defecto
              (sin una Fuente de energía real declarada) — quedaba
              "pendiente" sin ninguna forma de resolverlo. */}
          <TituloSeccion>Alimentador físico</TituloSeccion>
          <div className="campo-grid-movil" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <Campo label="Distancia propia de este tablero (m)">
              <input
                style={inputStyle()}
                type="number"
                value={form.longitudAlimentador}
                onChange={(e) => setForm({ ...form, longitudAlimentador: e.target.value })}
                placeholder="Desde la fuente de energía"
              />
            </Campo>
            <Campo label="Material del conductor">
              <div style={{ display: "flex", gap: 6 }}>
                {["cobre", "aluminio"].map((m) => (
                  <BotonPill key={m} activo={form.materialAlimentador === m} onClick={() => setForm({ ...form, materialAlimentador: m })}>
                    <span style={{ textTransform: "capitalize" }}>{m}</span>
                  </BotonPill>
                ))}
              </div>
            </Campo>
          </div>
          {/* Aclaración explícita (usuario, 2026-12-03: "la distancia
              pedida 2 veces... genera confusión" — confirmado que NO
              es una duplicación, son 2 datos distintos: ESTE campo es
              el valor propio de ESTE tablero; el de la pestaña
              "Fuentes de energía" es el valor POR DEFECTO que se usa
              cuando un tablero no declara el suyo, ver
              conRespaldoDeFuente en TableroMediator.ts). Antes decía
              solo qué mide la distancia, sin nombrar que hay un
              segundo campo relacionado en otra pestaña — de ahí la
              confusión reportada. */}
          <div style={{ fontSize: 10.5, color: colores.textDim, lineHeight: 1.4, margin: "-4px 0 12px" }}>
            Distancia específica de ESTE tablero hasta su fuente/padre (red local, batería, generador, tablero padre o transformador). Si la dejás vacía,
            se usa la distancia <strong>por defecto</strong> de esa fuente, configurable en la pestaña "Fuentes de energía" — nunca se suman, se usa una de las dos.
          </div>

          <Campo label="Notas (opcional)">
            <textarea
              style={{ ...inputStyle(), minHeight: 50, resize: "vertical", fontFamily: "inherit" }}
              value={form.notas}
              onChange={(e) => setForm({ ...form, notas: e.target.value })}
              placeholder="Cualquier detalle útil para la memoria del proyecto — ej. ubicación del banco de baterías, marca/modelo del generador, horario esperado de conmutación…"
            />
          </Campo>
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="submit"
              disabled={!form.nombre.trim()}
              style={{
                flex: 1,
                padding: "9px 0",
                borderRadius: 3,
                border: "none",
                background: form.nombre.trim() ? colores.copper : colores.border,
                color: form.nombre.trim() ? colores.textSobreAcento : colores.textDim,
                fontWeight: 700,
                fontSize: 13,
                cursor: form.nombre.trim() ? "pointer" : "not-allowed",
              }}
            >
              {editandoId ? "Guardar cambios" : "+ Crear tablero"}
            </button>
            <button
              type="button"
              onClick={cerrarForm}
              style={{ padding: "9px 14px", background: "transparent", color: colores.textDim, border: `1px solid ${colores.border}`, borderRadius: 3, fontWeight: 600, fontSize: 13, cursor: "pointer" }}
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {tableros.length === 0 ? (
        <div style={{ color: colores.textDim, fontSize: 12.5, textAlign: "center", padding: "10px 0" }}>
          Todavía no creaste ningún tablero.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {tableros.map((t) => {
            const circuitosDelTablero = circuitosDeTablero(t.id);
            // El origen puede ser otro tablero O una fuente de energía
            // (Batería/Generador) — se resuelven por separado porque
            // solo un tablero tiene `fases` (relevante para el
            // selector de líneas del alimentador más abajo).
            const origenResuelto: ResultadoOrigen = t.tableroPadreId ? App.origen.resolver(t.tableroPadreId, tableros, fuentesEnergia, transformadores) : { tipo: "acometida" };
            // origenResuelto.tablero/fuente/transformador vienen con el tipo
            // del módulo DUEÑO (id opcional — ver nota de ConIdObligatorio
            // en DataProvider.ts); acá siempre son entidades YA guardadas.
            const padre = (origenResuelto.tipo === "tablero" ? origenResuelto.tablero : null) as unknown as Tablero | null;
            const padreFuente = (
              origenResuelto.tipo === App.origen.TIPOS_FUENTE_ENERGIA.RED_LOCAL ||
              origenResuelto.tipo === App.origen.TIPOS_FUENTE_ENERGIA.BATERIA ||
              origenResuelto.tipo === App.origen.TIPOS_FUENTE_ENERGIA.GENERADOR
                ? origenResuelto.fuente
                : null
            ) as unknown as FuenteEnergia | null;
            const padreTransformador = (origenResuelto.tipo === "transformador" ? origenResuelto.transformador : null) as unknown as Transformador | null;
            const activo = tableroActivoId === t.id;
            // Integridad de ESTE tablero (tableroPadreId inexistente,
            // auto-referencia, sin circuitos asociados) — mismo patrón
            // que TablaResultados.jsx ya usa para circuitos, hasta hoy
            // nunca conectado acá.
            const entradaIntegridad = listaIntegridad.find((e) => e.tipo === "tablero" && e.id === t.id);
            const desincronizacion = desincronizacionRutas.find((d) => d.entidadTipo === "tablero" && d.entidadId === t.id);
            const colorEstado = entradaIntegridad
              ? entradaIntegridad.estado === "error"
                ? colores.error
                : entradaIntegridad.estado === "advertencia"
                  ? colores.warn
                  : colores.ok
              : colores.ok;
            return (
              <div
                key={t.id}
                style={{
                  border: `1px solid ${activo ? colores.copper : colores.border}`,
                  borderRadius: 4,
                  overflow: "hidden",
                }}
              >
                <div
                  onClick={() => setTableroActivoId(activo ? null : t.id)}
                  style={{
                    padding: "10px 12px",
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    cursor: "pointer",
                    background: activo ? colores.copperFondo : "transparent",
                  }}
                >
                  <span style={{ color: colores.textDim, fontSize: 11, width: 12, textAlign: "center" }}>{activo ? "▾" : "▸"}</span>
                  <div style={{ width: 8, height: 8, borderRadius: "50%", background: colorEstado, flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 13.5, color: colores.textMain }}>{t.nombre}</div>
                    <div style={{ fontFamily: fuentes.mono, fontSize: 11, color: colores.textDim }}>
                      {t.tensionAlimentacion}V · {t.fases} · {circuitosDelTablero.length} circuito{circuitosDelTablero.length !== 1 ? "s" : ""}
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      abrirEdicion(t);
                    }}
                    style={{ background: "none", border: "none", color: colores.textDim, cursor: "pointer", fontSize: 13 }}
                    aria-label={`Editar tablero ${t.nombre}`}
                    title="Editar tablero"
                  >
                    ✎
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      alEliminar(t);
                    }}
                    style={{ background: "none", border: "none", color: colores.textDim, cursor: "pointer", fontSize: 15 }}
                    aria-label={`Eliminar tablero ${t.nombre}`}
                    title="Eliminar tablero (los circuitos quedan sin asignar, no se borran)"
                  >
                    ×
                  </button>
                </div>

                {activo && (
                  <div style={{ borderTop: `1px solid ${colores.border}`, padding: "10px 12px 12px 30px", display: "flex", flexDirection: "column", gap: 10 }}>
                    {entradaIntegridad && entradaIntegridad.problemas.length > 0 && (
                      <div>
                        {entradaIntegridad.problemas.map((p, i) => (
                          <div
                            key={i}
                            style={{ color: entradaIntegridad.estado === "error" ? colores.error : colores.warn, fontSize: 11.5, display: "flex", gap: 6, alignItems: "flex-start" }}
                            title="Integridad de datos, no cálculo eléctrico"
                          >
                            <span>🗂</span> <span>{p}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {desincronizacion && (
                      <div
                        style={{ color: colores.warn, fontSize: 11.5, display: "flex", gap: 6, alignItems: "flex-start" }}
                        title="La ruta trazada en el Plano ya no coincide con este campo — 'Usar esta longitud' en el Plano lo vuelve a sincronizar"
                      >
                        <span>📐</span>{" "}
                        <span>
                          Longitud alimentador ({desincronizacion.valorActual.toFixed(2)}m) desincronizada de la ruta "{desincronizacion.rutaNombre}" trazada
                          en el Plano ({desincronizacion.valorEsperado.toFixed(2)}m) — revisá o actualizá con "Usar esta longitud".
                        </span>
                      </div>
                    )}

                    <div style={{ fontSize: 11.5, color: colores.textDim, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                      <span>
                        Alimenta desde:{" "}
                        <strong style={{ color: colores.textMain }}>{etiquetaFuentePrincipal(padre, padreFuente, padreTransformador)}</strong>
                        {etiquetaDistanciaAlimentador(t, padreFuente) && ` · ${etiquetaDistanciaAlimentador(t, padreFuente)}`}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          abrirCreacionSubtablero(t);
                        }}
                        style={{ flexShrink: 0, padding: "3px 8px", borderRadius: 3, border: `1px solid ${colores.border}`, background: "transparent", color: colores.copper, fontWeight: 700, fontSize: 11, cursor: "pointer" }}
                      >
                        + Subtablero
                      </button>
                    </div>

                    {(padre?.simultaneidadREBT as unknown as SimultaneidadREBT | null | undefined)?.activa && (
                      <SelectorGradoVivienda tablero={t} onEditarTablero={editarTablero} />
                    )}

                    <BloqueAlimentador resultado={alimentadores?.[t.id]} familia={normativa.familia} />

                    <BloqueCortocircuito
                      resultado={App.tablero.cortocircuitoDesdeTablero(t.id, { tableros, circuitos, resultados, normativaId: normativaActiva, fuentesEnergia, transformadores })}
                      tablero={t}
                      circuitosDelTablero={circuitosDelTablero}
                      tableros={tableros}
                      circuitos={circuitos}
                      resultados={resultados}
                      normativaId={normativaActiva}
                      fuentesEnergia={fuentesEnergia}
                      transformadores={transformadores}
                    />

                    {padre && padre.fases !== "mono" && (
                      <SelectorLineasAlimentador tablero={t} padre={padre} onEditarTablero={editarTablero} />
                    )}

                    <BloqueBalanceFases balance={balancesFases?.[t.id]} />

                    <BloqueLlenadoConducto circuitosDelTablero={circuitosDelTablero} resultados={resultados} normativaActiva={normativaActiva} />
                    <BloqueCanalizacionREBT circuitosDelTablero={circuitosDelTablero} resultados={resultados} normativaActiva={normativaActiva} />

                    {sincronizarCadenaProteccionREBT && (
                      <div style={{ marginTop: 10 }}>
                        <button
                          type="button"
                          onClick={() => {
                            const nodosNuevos = sincronizarCadenaProteccionREBT(t.id);
                            setAvisoCadenaProteccion(
                              nodosNuevos > 0
                                ? `Diagrama unifilar actualizado: se agregó/completó la cadena ${etiquetaIGA(normativa.familia)}${t.llevaDPS ? " → DPS" : ""} → diferencial(es)/circuito(s) de "${t.nombre}" (${nodosNuevos} nodo(s) nuevo(s)).`
                                : `"${t.nombre}" ya tenía su cadena de protección al día en el Diagrama unifilar, o todavía no tiene un nodo propio ahí (agregalo primero desde "Esquemas → Diagrama unifilar").`
                            );
                          }}
                          style={{ padding: "4px 10px", borderRadius: 3, border: `1px solid ${colores.border}`, background: "transparent", color: colores.copper, fontWeight: 700, fontSize: 11, cursor: "pointer" }}
                          title={`Agrega/actualiza en el Diagrama unifilar el ${etiquetaIGA(normativa.familia)}, el DPS (si lo marcaste arriba, solo IEC) y un nodo por cada Diferencial (solo IEC) y Circuito que cuelguen de este tablero. Requiere que el tablero ya tenga su propio nodo en el Diagrama unifilar.`}
                        >
                          ↻ Armar/actualizar diagrama desde este tablero
                        </button>
                        {avisoCadenaProteccion && <div style={{ marginTop: 6, fontSize: 11, color: colores.textDim }}>{avisoCadenaProteccion}</div>}
                      </div>
                    )}

                    <ResumenFuentesEnergia
                      tablero={t}
                      fuentesEnergia={fuentesEnergia}
                      nombreFuentePrincipal={etiquetaFuentePrincipal(padre, padreFuente, padreTransformador)}
                      onEditar={() => abrirEdicion(t)}
                    />

                    {normativaActiva === "IEC_ES" && (
                      <BloqueSimultaneidadREBT tablero={t} alimentador={alimentadores?.[t.id]} onEditarTablero={editarTablero} />
                    )}

                    <div>
                      <div style={{ fontSize: 10.5, color: colores.textDim, textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 4 }}>
                        Circuitos
                      </div>
                      {circuitosDelTablero.length === 0 ? (
                        <div style={{ fontSize: 12, color: colores.textDim }}>
                          Sin circuitos asignados — usá el selector de tablero en cada circuito de la lista.
                        </div>
                      ) : (
                        circuitosDelTablero.map((c) => (
                          <div key={c.id} style={{ fontSize: 12.5, color: colores.textMain, padding: "3px 0" }}>
                            {c.nombre || "(sin nombre)"}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {sinAsignar.length > 0 && (
        <div style={{ marginTop: 12, paddingTop: 10, borderTop: `1px solid ${colores.border}` }}>
          <div style={{ fontSize: 11, color: colores.warn }}>
            ⚠ {sinAsignar.length} circuito{sinAsignar.length !== 1 ? "s" : ""} sin tablero asignado todavía.
          </div>
        </div>
      )}
    </div>
  );
}
