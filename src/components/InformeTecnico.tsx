import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { colores } from "../styles/colores.ts";
import { ApplicationMediator as App } from "../core/ApplicationMediator.ts";
import { TIPOS_FUENTE_UI } from "./PanelTableros";
import { ContenidoSvgDiagrama, cajaEnvolvente, PALETA_IMPRESION } from "./DiagramaSvgContenido.tsx";
import type { ProyectoMeta } from "../modules/persistencia/tipos.ts";
import type { Circuito, Equipo, Diferencial } from "../modules/validacion/tipos.ts";
import type { ResultadoCircuito } from "../modules/motor/index.ts";
import type { Tablero, FuenteEnergia, Transformador } from "../core/services/DataProvider.ts";
import type { Entrada } from "../modules/validacion/index.ts";
import type { AlimentadorResultado, TipoInstalacionResuelto, DatosMemoriaTecnica } from "../modules/documento/tipos.ts";
import type { NodoDiagrama, ConexionDiagrama } from "../modules/diagrama/tipos.ts";
import type { RutaConductorPlano } from "../modules/plano/tipos.ts";
import type { ProfesionalResponsable } from "../modules/persistencia/tipos.ts";

// "Profesional responsable" (usuario, 2026-12-13) — se recuerda como
// default de un proyecto a otro (mismo criterio que ImportarProyectoPDF.tsx:
// localStorage puede fallar en modo privado/cuota llena, no es crítico
// acá, se cae al default sin romper nada).
const CLAVE_PROFESIONAL_DEFAULT = "dec-profesional-responsable-default";

function leerProfesionalDefault(): ProfesionalResponsable | null {
  try {
    const crudo = localStorage.getItem(CLAVE_PROFESIONAL_DEFAULT);
    if (!crudo) return null;
    const parsed = JSON.parse(crudo);
    return typeof parsed?.nombre === "string" && typeof parsed?.licencia === "string" ? parsed : null;
  } catch {
    return null;
  }
}

function guardarProfesionalDefault(valor: ProfesionalResponsable): void {
  try {
    localStorage.setItem(CLAVE_PROFESIONAL_DEFAULT, JSON.stringify(valor));
  } catch {
    // localStorage puede fallar (modo privado, cuota) — no es crítico acá
  }
}

// Memoria técnica / informe — 5ta pestaña, el lugar que ya estaba
// anotado como pendiente en App.jsx desde que se armó el layout por
// pestañas ("resumen y generación de fichas o informe técnico").
//
// GENERACIÓN DEL PDF (decidido con el usuario, 2026-11-19): vista
// imprimible + "Guardar como PDF" del navegador, NO una librería nueva
// — coherente con que la app no manda nada a ningún servidor ni carga
// nada externo (ver colores.js, Privacidad en PiePagina.jsx). El CSS
// @media print (en App.jsx) oculta todo menos #informe-memoria-tecnica
// al imprimir, sin importar qué pestaña esté activa en pantalla.
//
// Estilo DELIBERADAMENTE claro (fondo blanco, texto oscuro) aunque el
// resto de la app sea oscura — es una vista previa de "papel", y
// imprimir un fondo oscuro desperdicia tinta y se ve poco profesional.
//
// ALCANCE v1 (acordado con el usuario): encabezado, tabla de
// circuitos, resumen de tableros/alimentadores, fuentes de
// energía/transformadores, advertencias de integridad, aviso de
// responsabilidad.
//
// DIAGRAMA UNIFILAR EMBEBIDO (usuario, 2026-11-20): se agregó
// reutilizando el MISMO contenido SVG del editor interactivo
// (DiagramaSvgContenido.jsx, extraído de DiagramaUnifilar.jsx para que
// ninguno de los dos dibuje su propia copia) — no es una captura de
// pantalla ni una librería nueva, es el SVG real, de solo lectura (sin
// manejadores de mouse) y con la paleta CLARA (PALETA_IMPRESION) en vez
// de la oscura del editor, mismo motivo que el resto de esta vista:
// imprimir fondo oscuro desperdicia tinta y se ve poco profesional. El
// tamaño del lienzo se calcula en vivo (cajaEnvolvente) a partir de la
// posición de los nodos, para que nada quede cortado sin importar
// cuántos haya.

const COLOR_TEXTO = "#1a1a1a";
const COLOR_TEXTO_DIM = "#555";
const COLOR_BORDE = "#ccc";
const COLOR_OK = "#2e7d32";
const COLOR_ADVERTENCIA = "#b26a00";
const COLOR_ERROR = "#c62828";

function formatoNumero(n: number | null | undefined, decimales: number = 2): string {
  return typeof n === "number" && Number.isFinite(n) ? n.toFixed(decimales) : "—";
}

function celda(contenido: ReactNode, extra: CSSProperties = {}) {
  return <td style={{ padding: "5px 8px", borderBottom: `1px solid ${COLOR_BORDE}`, fontSize: 11.5, ...extra }}>{contenido}</td>;
}

interface ThProps {
  children: ReactNode;
  alinearDerecha?: boolean;
}

function Th({ children, alinearDerecha }: ThProps) {
  return (
    <th
      style={{
        padding: "6px 8px",
        borderBottom: `2px solid ${COLOR_TEXTO}`,
        fontSize: 10.5,
        textTransform: "uppercase",
        letterSpacing: "0.03em",
        textAlign: alinearDerecha ? "right" : "left",
        color: COLOR_TEXTO_DIM,
      }}
    >
      {children}
    </th>
  );
}

interface SeccionProps {
  titulo: string;
  children: ReactNode;
}

function Seccion({ titulo, children }: SeccionProps) {
  return (
    <div style={{ marginTop: 22 }}>
      <h2 style={{ fontSize: 13, textTransform: "uppercase", letterSpacing: "0.04em", color: COLOR_TEXTO, borderBottom: `1px solid ${COLOR_TEXTO}`, paddingBottom: 4, marginBottom: 10 }}>
        {titulo}
      </h2>
      {children}
    </div>
  );
}

interface InformeTecnicoProps {
  proyecto: ProyectoMeta;
  setProyecto: (proyecto: ProyectoMeta) => void;
  normativaActiva: string;
  tipoInstalacion: TipoInstalacionResuelto | null;
  circuitos: Circuito[];
  equipos: Equipo[];
  resultados: ResultadoCircuito[];
  tableros: Tablero[];
  alimentadores: Record<string, AlimentadorResultado>;
  fuentesEnergia: FuenteEnergia[];
  transformadores: Transformador[];
  listaIntegridad: Entrada[];
  nodosDiagrama?: NodoDiagrama[];
  conexionesDiagrama?: ConexionDiagrama[];
  diferenciales?: Diferencial[];
  rutasConductorPlano?: RutaConductorPlano[];
  longitudesConAlturaRutas?: Record<string, number>;
  etiquetasRutasConductor?: Record<string, string>;
}

export default function InformeTecnico({
  proyecto,
  setProyecto,
  normativaActiva,
  tipoInstalacion,
  circuitos,
  equipos,
  resultados,
  tableros,
  alimentadores,
  fuentesEnergia,
  transformadores,
  listaIntegridad,
  nodosDiagrama = [],
  conexionesDiagrama = [],
  diferenciales = [],
  rutasConductorPlano = [],
  longitudesConAlturaRutas = {},
  etiquetasRutasConductor = {},
}: InformeTecnicoProps) {
  // Resumen OK/advertencia/error clickeable — usuario, 2026-12-06: "me
  // gustaría que al tocar todo lo que está bien, advertencia y lo que
  // está mal me señale con un resumen o mini lista para que el
  // instalador esté consciente de esos datos". Antes el conteo era
  // texto fijo y la lista de abajo solo mostraba las entradas CON
  // problemas (advertencia/error) — las "OK" nunca se nombraban. Se
  // excluye de @media print (ver estilo noImprimir más abajo): en
  // papel no hay click, así que ahí se listan las 3 categorías
  // siempre abiertas.
  const [bucketAbierto, setBucketAbierto] = useState<"ok" | "advertencia" | "error" | null>(null);

  // Precarga el profesional responsable del último proyecto donde se
  // completó, SOLO si este proyecto nunca lo tuvo (undefined) — un
  // proyecto donde el usuario lo borró a propósito queda en {nombre:"",
  // licencia:""}, definido pero vacío, y NO se vuelve a pisar acá.
  useEffect(() => {
    if (proyecto.profesionalResponsable !== undefined) return;
    const porDefecto = leerProfesionalDefault();
    if (porDefecto) setProyecto({ ...proyecto, profesionalResponsable: porDefecto });
    // Solo al montar/cuando cambia de proyecto — correrlo en cada
    // render de setProyecto sería un loop (setProyecto no es estable
    // entre renders del padre, distinto de proyecto.id).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [proyecto.id]);

  function actualizarProfesional(campo: keyof ProfesionalResponsable, valor: string) {
    const actual: ProfesionalResponsable = proyecto.profesionalResponsable ?? { nombre: "", licencia: "" };
    const nuevo = { ...actual, [campo]: valor };
    setProyecto({ ...proyecto, profesionalResponsable: nuevo });
    guardarProfesionalDefault(nuevo);
  }

  // "IGA" es terminología IEC (REBT) — bajo NEC/CIEN se muestra "Breaker
  // principal" (usuario, 2026-12-11: mismo criterio que PanelTableros.tsx).
  const familiaActiva = App.normativa.obtener(normativaActiva)?.familia ?? null;
  const etiquetaBreakerPrincipal = familiaActiva === "IEC" ? "Breaker (IGA)" : "Breaker principal";

  const informe = useMemo(
    () =>
      App.documento.memoriaTecnica({
        // proyecto/listaIntegridad cruzan de la forma ESTRICTA (validacion/
        // tipos.ts) a la forma LAXA que modules/documento/tipos.ts declara
        // a propósito (ese módulo puro no depende de validacion) — mismo
        // cast, en el mismo punto de unión, que ya hace DocumentoMediator
        // internamente (ver su nota de cabecera en memoriaTecnica()).
        proyecto: proyecto as unknown as DatosMemoriaTecnica["proyecto"],
        normativaActiva,
        tipoInstalacion,
        circuitos,
        equipos,
        resultados,
        tableros,
        alimentadores,
        fuentesEnergia,
        transformadores,
        listaIntegridad: listaIntegridad as unknown as DatosMemoriaTecnica["listaIntegridad"],
      }),
    [proyecto, normativaActiva, tipoInstalacion, circuitos, equipos, resultados, tableros, alimentadores, fuentesEnergia, transformadores, listaIntegridad]
  );

  const fecha = new Date(informe.fechaGeneracion).toLocaleDateString("es", { year: "numeric", month: "long", day: "numeric" });

  // Materiales — tramos de tubo por ducto (usuario, 2026-12-10, "lista
  // de materiales": "tiene que estar dentro del informe técnico... igual
  // que la cantidad de conductores"). El tramo comercial lo ingresa el
  // instalador a mano por ducto (RutaConductorPlano.tramoComercialM,
  // nunca un valor asumido — varía liviano/pesado/EMT/etc.) — ver
  // PlanoMediator.materialesDuctos.
  const materialesDuctos = useMemo(
    () => App.plano.materialesDuctos(rutasConductorPlano, longitudesConAlturaRutas),
    [rutasConductorPlano, longitudesConAlturaRutas]
  );

  return (
    <div>
      {/* Edición del profesional responsable — fuera de #informe-memoria-tecnica
          a propósito, nunca se imprime (los <input> no tienen sentido en
          papel); lo que SÍ se imprime es el bloque de firma de más abajo,
          texto plano armado a partir de estos mismos valores. */}
      <div style={{ marginBottom: 14, padding: 10, border: `1px solid ${colores.border}`, borderRadius: 3 }}>
        <div style={{ fontSize: 11, color: colores.textDim, marginBottom: 6 }}>
          Profesional responsable (firma el informe — se recuerda para el próximo proyecto nuevo):
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <input
            value={proyecto.profesionalResponsable?.nombre ?? ""}
            onChange={(e) => actualizarProfesional("nombre", e.target.value)}
            placeholder="Nombre completo"
            style={{ flex: "1 1 200px", padding: "6px 8px", borderRadius: 3, border: `1px solid ${colores.border}`, background: colores.bg, color: colores.textMain, fontSize: 12.5 }}
          />
          <input
            value={proyecto.profesionalResponsable?.licencia ?? ""}
            onChange={(e) => actualizarProfesional("licencia", e.target.value)}
            placeholder="N° de licencia / colegiado (opcional)"
            style={{ flex: "1 1 200px", padding: "6px 8px", borderRadius: 3, border: `1px solid ${colores.border}`, background: colores.bg, color: colores.textMain, fontSize: 12.5 }}
          />
        </div>
      </div>

      <div
        id="informe-memoria-tecnica-boton-imprimir"
        style={{ display: "flex", justifyContent: "flex-end", marginBottom: 12 }}
      >
        <button
          type="button"
          onClick={() => window.print()}
          style={{ padding: "8px 16px", borderRadius: 3, border: "none", background: colores.copper, color: colores.textSobreAcento, fontWeight: 700, fontSize: 13, cursor: "pointer" }}
        >
          🖨 Imprimir / Guardar como PDF
        </button>
      </div>

      <div
        id="informe-memoria-tecnica"
        style={{
          background: "#fff",
          color: COLOR_TEXTO,
          padding: 32,
          maxWidth: 820,
          margin: "0 auto",
          borderRadius: 4,
          fontFamily: "ui-sans-serif, system-ui, -apple-system, sans-serif",
          lineHeight: 1.4,
        }}
      >
        <h1 style={{ fontSize: 20, margin: "0 0 2px 0" }}>Memoria técnica — {informe.proyecto.nombre || "Proyecto sin nombre"}</h1>
        <div style={{ fontSize: 12, color: COLOR_TEXTO_DIM, marginBottom: 2 }}>Generado el {fecha}</div>
        <div style={{ fontSize: 12, color: COLOR_TEXTO_DIM }}>
          Normativa: <strong style={{ color: COLOR_TEXTO }}>{informe.normativa.nombre}</strong>
          {informe.tipoInstalacion && (
            <>
              {" · "}Tipo de instalación: <strong style={{ color: COLOR_TEXTO }}>{informe.tipoInstalacion.label}</strong>
            </>
          )}
        </div>

        <div style={{ marginTop: 14, padding: 10, border: `1px solid ${COLOR_BORDE}`, borderRadius: 3, fontSize: 10.5, color: COLOR_TEXTO_DIM, lineHeight: 1.5 }}>
          Los resultados de este informe son <strong>orientativos</strong> y sirven como apoyo al cálculo. No sustituyen la
          consulta del texto oficial de cada normativa (NEC, CIEN, REBT / UNE-HD 60364) ni el criterio de un profesional
          habilitado. Antes de ejecutar cualquier instalación, un técnico o ingeniero competente debe verificar los
          cálculos y la selección de conductores, protecciones y canalizaciones, y tener en cuenta las condiciones
          reales de la obra y los requisitos de la autoridad local.
        </div>

        <Seccion titulo="Totales">
          <div style={{ display: "flex", gap: 24, fontSize: 12.5 }}>
            <div>
              Circuitos: <strong>{informe.totales.circuitosOk}</strong> de {informe.totales.circuitosTotal} calculados
            </div>
            <div>
              Demanda total: <strong>{formatoNumero(informe.totales.potenciaTotalW, 0)} W</strong>
            </div>
            <div>
              Corriente total: <strong>{formatoNumero(informe.totales.corrienteTotalA)} A</strong>
            </div>
          </div>
        </Seccion>

        <Seccion titulo="Circuitos">
          {informe.circuitos.length === 0 ? (
            <div style={{ fontSize: 12, color: COLOR_TEXTO_DIM }}>Sin circuitos cargados todavía.</div>
          ) : (
            // overflowX:auto (usuario, 2026-11-26, "layout mobile") — con
            // 9 columnas, esta tabla nunca entra en un celular angosto;
            // sin este envoltorio quedaba recortada en silencio por el
            // overflow:hidden de cada panel de TabsViewPager, sin ninguna
            // forma de ver las columnas de la derecha (Breaker/Caída).
            // width:100% se quita del <table> (forzaba columnas angostas
            // de más en vez de dejarlo crecer y scrollear horizontal).
            <div style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
            <table id="tabla-informe-circuitos" style={{ width: "100%", minWidth: 560, borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  <Th>Circuito</Th>
                  <Th>Tipo</Th>
                  <Th>Fases</Th>
                  <Th>Equipos</Th>
                  <Th alinearDerecha>Potencia</Th>
                  <Th alinearDerecha>Corriente</Th>
                  <Th>Calibre</Th>
                  <Th alinearDerecha>Breaker</Th>
                  <Th alinearDerecha>Caída</Th>
                </tr>
              </thead>
              <tbody>
                {informe.circuitos.map((c) => (
                  <tr key={c.id}>
                    {celda(c.nombre)}
                    {celda(c.tipo)}
                    {celda(c.fases)}
                    {celda(c.cantidadEquipos)}
                    {celda(c.ok ? `${formatoNumero(c.potenciaW, 0)} W` : "—", { textAlign: "right" })}
                    {celda(c.ok ? `${formatoNumero(c.corrienteA)} A` : "—", { textAlign: "right" })}
                    {celda(c.ok ? `${c.seccion} ${c.unidadSeccion}${c.seccionProteccion != null ? ` (PE ${c.seccionProteccion} ${c.unidadSeccion})` : ""}` : "—")}
                    {celda(c.ok ? `${c.breaker}A` : "—", { textAlign: "right" })}
                    {celda(c.ok ? `${formatoNumero(c.caidaPct)}%` : "—", { textAlign: "right" })}
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          )}
          {informe.circuitos
            .filter((c) => !c.ok || c.advertencias.length > 0)
            .map((c) => (
              <div key={c.id} style={{ fontSize: 10.5, color: !c.ok ? COLOR_ERROR : COLOR_ADVERTENCIA, marginTop: 4 }}>
                {!c.ok ? `⚠ ${c.nombre}: ${c.error}` : c.advertencias.map((a, i) => <div key={i}>⚠ {c.nombre}: {a}</div>)}
              </div>
            ))}
        </Seccion>

        <Seccion titulo="Tableros">
          {informe.tableros.length === 0 ? (
            <div style={{ fontSize: 12, color: COLOR_TEXTO_DIM }}>Sin tableros cargados todavía.</div>
          ) : (
            // Mismo envoltorio que la tabla de Circuitos arriba — mismo motivo.
            <div style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
            <table id="tabla-informe-tableros" style={{ width: "100%", minWidth: 500, borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  <Th>Tablero</Th>
                  <Th>Fuente</Th>
                  <Th>Tensión</Th>
                  <Th>Fases</Th>
                  <Th alinearDerecha>Potencia</Th>
                  <Th>Calibre</Th>
                  <Th alinearDerecha>{etiquetaBreakerPrincipal}</Th>
                  <Th alinearDerecha>Caída</Th>
                </tr>
              </thead>
              <tbody>
                {informe.tableros.map((t) => (
                  <tr key={t.id}>
                    {celda(t.nombre)}
                    {celda(t.origen)}
                    {celda(`${t.tensionAlimentacion}V`)}
                    {celda(t.fases)}
                    {celda(t.ok ? `${formatoNumero(t.potenciaW, 0)} W` : "—", { textAlign: "right" })}
                    {celda(t.ok ? `${t.seccion} ${t.unidadSeccion}` : "—")}
                    {celda(t.ok ? `${t.breaker}A` : "—", { textAlign: "right" })}
                    {celda(t.ok ? `${formatoNumero(t.caidaPct)}%` : "—", { textAlign: "right" })}
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          )}
          {informe.tableros
            .filter((t) => !t.ok)
            .map((t) => (
              <div key={t.id} style={{ fontSize: 10.5, color: COLOR_ADVERTENCIA, marginTop: 4 }}>
                ⚠ {t.nombre}: {t.motivo}
              </div>
            ))}
        </Seccion>

        <Seccion titulo="Materiales — metros de conductor por calibre">
          {informe.materiales.length === 0 ? (
            <div style={{ fontSize: 12, color: COLOR_TEXTO_DIM }}>
              Sin ningún circuito/tablero con calibre calculado Y distancia cargada todavía.
            </div>
          ) : (
            <>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    <Th>Calibre</Th>
                    <Th alinearDerecha>Metros</Th>
                  </tr>
                </thead>
                <tbody>
                  {informe.materiales.map((m) => (
                    <tr key={`${m.seccion}|${m.unidadSeccion}`}>
                      {celda(`${m.seccion} ${m.unidadSeccion}`)}
                      {celda(`${formatoNumero(m.metrosTotal)} m`, { textAlign: "right" })}
                    </tr>
                  ))}
                </tbody>
              </table>
              <div style={{ fontSize: 10.5, color: COLOR_TEXTO_DIM, marginTop: 6 }}>
                Suma la "Distancia (m)"/"Longitud alimentador" de cada circuito/tablero YA calculado — ya incluye el
                extra de cruce de pared para cualquier ruta sincronizada desde el Plano con "Usar esta longitud".
                Metros lineales de conductor real, sin redondear a presentaciones de compra (rollos/tubos).
              </div>
            </>
          )}
        </Seccion>

        <Seccion titulo="Materiales — conductores por color y calibre">
          {informe.materialesColor.length === 0 ? (
            <div style={{ fontSize: 12, color: COLOR_TEXTO_DIM }}>
              Sin ningún circuito con "Conductores físicos" cargado todavía — ese dato se sugiere al crear un circuito
              nuevo, en su formulario ("Conductores físicos (para la lista de materiales)").
            </div>
          ) : (
            <>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    <Th>Conductor</Th>
                    <Th>Color</Th>
                    <Th>Calibre</Th>
                    <Th alinearDerecha>Metros</Th>
                  </tr>
                </thead>
                <tbody>
                  {informe.materialesColor.map((m) => (
                    <tr key={`${m.rol}|${m.indiceFase ?? ""}|${m.seccion}|${m.unidadSeccion}`}>
                      {celda(m.rol === "fase" ? `Fase L${m.indiceFase}` : m.rol === "neutro" ? "Neutro" : "Tierra")}
                      {celda(
                        <>
                          {m.color}
                          {!m.exigidoPorNorma && <span style={{ color: COLOR_ADVERTENCIA }}> (convención, no es cita normativa)</span>}
                        </>
                      )}
                      {celda(`${m.seccion} ${m.unidadSeccion}`)}
                      {celda(`${formatoNumero(m.metrosTotal)} m`, { textAlign: "right" })}
                    </tr>
                  ))}
                </tbody>
              </table>
              {informe.coloresConductorNota && (
                <div style={{ fontSize: 10.5, color: COLOR_TEXTO_DIM, marginTop: 6 }}>{informe.coloresConductorNota}</div>
              )}
            </>
          )}
        </Seccion>

        <Seccion titulo="Materiales — tramos de tubo por ducto">
          {rutasConductorPlano.length === 0 ? (
            <div style={{ fontSize: 12, color: COLOR_TEXTO_DIM }}>Sin ningún ducto trazado en el Plano todavía.</div>
          ) : (
            <>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    <Th>Ducto</Th>
                    <Th alinearDerecha>Circuitos/tableros</Th>
                    <Th alinearDerecha>Longitud total</Th>
                    <Th alinearDerecha>Tramo comercial</Th>
                    <Th alinearDerecha>Tramos a comprar</Th>
                  </tr>
                </thead>
                <tbody>
                  {materialesDuctos.porRuta.map((m) => {
                    const ruta = rutasConductorPlano.find((r) => r.id === m.rutaId);
                    return (
                      <tr key={m.rutaId}>
                        {celda(
                          <>
                            {ruta?.nombre || "(sin nombre)"}
                            {etiquetasRutasConductor[m.rutaId] && (
                              <div style={{ fontSize: 10, color: COLOR_TEXTO_DIM }}>↪ {etiquetasRutasConductor[m.rutaId]}</div>
                            )}
                          </>
                        )}
                        {celda(String(ruta?.vinculos?.length ?? 0), { textAlign: "right" })}
                        {celda(`${formatoNumero(m.longitudTotalM)} m`, { textAlign: "right" })}
                        {celda(m.tramoComercialM != null ? `${formatoNumero(m.tramoComercialM)} m` : "sin ingresar", { textAlign: "right" })}
                        {celda(m.tramosNecesarios != null ? String(m.tramosNecesarios) : "—", { textAlign: "right" })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {materialesDuctos.totalesPorTramo.length > 0 && (
                <div style={{ fontSize: 12, marginTop: 8 }}>
                  <strong>Total a comprar:</strong>{" "}
                  {materialesDuctos.totalesPorTramo
                    .map((t) => `${t.tramos} tramo${t.tramos !== 1 ? "s" : ""} de ${formatoNumero(t.tramoComercialM)}m`)
                    .join(" · ")}
                </div>
              )}
              <div style={{ fontSize: 10.5, color: COLOR_TEXTO_DIM, marginTop: 6 }}>
                El tramo comercial (liviano/pesado/EMT/etc.) lo ingresa el instalador a mano en cada ducto del Plano —
                nunca se asume, varía según el mercado y el tipo de tubo. Un ducto sin ese dato aparece como
                "sin ingresar", sin inventar un valor.
              </div>
            </>
          )}
        </Seccion>

        <Seccion titulo="Diagrama unifilar">
          {nodosDiagrama.length === 0 ? (
            <div style={{ fontSize: 12, color: COLOR_TEXTO_DIM }}>Sin diagrama unifilar cargado todavía.</div>
          ) : (
            (() => {
              const { ancho, alto } = cajaEnvolvente(nodosDiagrama);
              return (
                <svg
                  width="100%"
                  viewBox={`0 0 ${ancho} ${alto}`}
                  style={{ background: "#fff", border: `1px solid ${COLOR_BORDE}`, borderRadius: 4, display: "block", maxHeight: 480 }}
                >
                  <ContenidoSvgDiagrama
                    nodosDiagrama={nodosDiagrama}
                    conexionesDiagrama={conexionesDiagrama}
                    entidadesPorRef={{ tableros, equipos, fuentesEnergia, transformadores, circuitos, diferenciales }}
                    paleta={PALETA_IMPRESION}
                    familiaNormativa={familiaActiva}
                  />
                </svg>
              );
            })()
          )}
        </Seccion>

        {/* informe.fuentesEnergia/transformadores son el mismo passthrough
            que las props originales (ver generarMemoriaTecnica — ese
            módulo puro los declara `unknown[]` a propósito, no los toca),
            así que se usan las props ya tipadas directo. */}
        {(fuentesEnergia.length > 0 || transformadores.length > 0) && (
          <Seccion titulo="Fuentes de energía y transformadores">
            {fuentesEnergia.map((f) => (
              <div key={f.id} style={{ fontSize: 12, marginBottom: 2 }}>
                {f.nombre} — {TIPOS_FUENTE_UI.find((t) => t.valor === f.tipo)?.label ?? f.tipo}
                {f.capacidadKW !== "" && f.capacidadKW != null ? ` (${f.capacidadKW} kW)` : ""}
              </div>
            ))}
            {transformadores.map((t) => (
              <div key={t.id} style={{ fontSize: 12, marginBottom: 2 }}>
                {t.nombre} — Transformador
                {t.tensionPrimariaV && t.tensionSecundariaV ? ` (${t.tensionPrimariaV}V → ${t.tensionSecundariaV}V)` : ""}
              </div>
            ))}
          </Seccion>
        )}

        <Seccion titulo="Advertencias de integridad del proyecto">
          {/* Interactivo en pantalla: tocar un conteo despliega la mini-lista
              de ESA categoría (incluida "OK", que antes nunca se nombraba,
              solo se contaba) — usuario, 2026-12-06. Oculto al imprimir
              (id referenciado en App.tsx @media print) porque ahí no hay
              click: la versión de impresión de abajo muestra las 3 listas
              siempre abiertas, sin perder lo que YA se imprimía antes. */}
          <div id="informe-integridad-interactivo">
            <div style={{ fontSize: 11.5, marginBottom: 8 }}>
              {(
                [
                  { estado: "ok" as const, color: COLOR_OK, label: "OK" },
                  { estado: "advertencia" as const, color: COLOR_ADVERTENCIA, label: "advertencia(s)" },
                  { estado: "error" as const, color: COLOR_ERROR, label: "error(es)" },
                ] as const
              ).map((b, i) => (
                <span key={b.estado}>
                  {i > 0 && " · "}
                  <span
                    onClick={() => setBucketAbierto(bucketAbierto === b.estado ? null : b.estado)}
                    style={{ color: b.color, cursor: "pointer", textDecoration: bucketAbierto === b.estado ? "underline" : "none", fontWeight: bucketAbierto === b.estado ? 700 : 400 }}
                    title="Tocar para ver el detalle"
                  >
                    {listaIntegridad.filter((e) => e.estado === b.estado).length} {b.label}
                  </span>
                </span>
              ))}
            </div>
            {bucketAbierto &&
              (listaIntegridad.filter((e) => e.estado === bucketAbierto).length === 0 ? (
                <div style={{ fontSize: 12, color: COLOR_TEXTO_DIM }}>Ninguna entrada en esta categoría.</div>
              ) : (
                listaIntegridad
                  .filter((e) => e.estado === bucketAbierto)
                  .map((e) => (
                    <div key={`${e.tipo}-${e.id}`} style={{ fontSize: 11, marginBottom: 3 }}>
                      <strong>
                        {e.tipo} "{e.nombre}"
                      </strong>
                      : {e.estado === "ok" ? e.resumen : e.problemas.join("; ")}
                    </div>
                  ))
              ))}
          </div>

          {/* Versión impresa: las 3 categorías siempre abiertas (sin click
              posible en papel) — display:none en pantalla, display:block
              solo bajo @media print, ver App.tsx. */}
          <div id="informe-integridad-impresion" style={{ display: "none" }}>
            {(
              [
                { estado: "ok" as const, label: "OK" },
                { estado: "advertencia" as const, label: "advertencia(s)" },
                { estado: "error" as const, label: "error(es)" },
              ] as const
            ).map((b) => {
              const entradas = listaIntegridad.filter((e) => e.estado === b.estado);
              return (
                <div key={b.estado} style={{ marginBottom: 8 }}>
                  <div style={{ fontSize: 11.5, fontWeight: 700, marginBottom: 4 }}>
                    {entradas.length} {b.label}
                  </div>
                  {entradas.length === 0 ? (
                    <div style={{ fontSize: 11, color: COLOR_TEXTO_DIM }}>Ninguna.</div>
                  ) : (
                    entradas.map((e) => (
                      <div key={`${e.tipo}-${e.id}`} style={{ fontSize: 11, marginBottom: 3 }}>
                        <strong>
                          {e.tipo} "{e.nombre}"
                        </strong>
                        : {e.estado === "ok" ? e.resumen : e.problemas.join("; ")}
                      </div>
                    ))
                  )}
                </div>
              );
            })}
          </div>
        </Seccion>

        {/* Firma del profesional responsable — SOLO si se completó el nombre
            (nunca se inventa/fuerza un firmante). Sin firma dibujada: línea
            en blanco para firmar a mano sobre el PDF ya impreso, decisión
            del usuario vía AskUserQuestion (2026-12-13). */}
        {proyecto.profesionalResponsable?.nombre?.trim() && (
          <div style={{ marginTop: 28, paddingTop: 14, borderTop: `1px solid ${COLOR_BORDE}` }}>
            <div style={{ fontSize: 12 }}>
              <strong>{proyecto.profesionalResponsable.nombre}</strong>
              {proyecto.profesionalResponsable.licencia?.trim() && ` — N° de licencia/colegiado: ${proyecto.profesionalResponsable.licencia}`}
            </div>
            <div style={{ marginTop: 32, width: 260, borderTop: `1px solid ${COLOR_TEXTO}`, fontSize: 10, color: COLOR_TEXTO_DIM, paddingTop: 4 }}>
              Firma del profesional responsable
            </div>
          </div>
        )}

        <div style={{ marginTop: 24, paddingTop: 10, borderTop: `1px solid ${COLOR_BORDE}`, fontSize: 10, color: COLOR_TEXTO_DIM }}>
          Generado con Dimensionamiento Eléctrico Completo — cálculos realizados localmente, sin enviar datos del
          proyecto a ningún servidor.
        </div>
      </div>
    </div>
  );
}
